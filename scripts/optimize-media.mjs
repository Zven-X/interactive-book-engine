#!/usr/bin/env node
/**
 * Reusable media optimization script for interactive-book-engine books.
 *
 * Features:
 * - Backs up original uncompressed PNG/MP4 files to books/<slug>/raw-assets/ (outside public/ and dist/)
 *   so originals are never lost and re-runs always encode from pristine sources (no double compression).
 * - Converts PNG illustrations in books/<slug>/public/assets/images/ to high-quality WebP (default q=82).
 *   Auto-detects encoder: cwebp -> ffmpeg (libwebp) -> python3 (Pillow) -> uv run --with pillow python3.
 * - Re-encodes MP4 videos in books/<slug>/public/assets/videos/ via ffmpeg: strips unused audio (-an),
 *   applies H.264 compression (-crf 24 -preset slow -pix_fmt yuv420p) and -movflags +faststart for
 *   instant progressive playback.
 * - Optionally updates .png -> .webp references in books/<slug>/data.ts and books/<slug>/media.json.
 *
 * Usage:
 *   node scripts/optimize-media.mjs [slug] [--quality=82] [--crf=24] [--preset=slow] [--backup-dir=PATH] [--no-update-refs] [--dry-run]
 */

import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function parseArgs(argv) {
  const opts = {
    slug: process.env.BOOK || 'xiangtu',
    quality: 82,
    crf: 24,
    preset: 'slow',
    backupDir: null,
    updateRefs: true,
    dryRun: false,
  };

  for (const arg of argv) {
    if (arg === '--dry-run') {
      opts.dryRun = true;
    } else if (arg === '--no-update-refs') {
      opts.updateRefs = false;
    } else if (arg === '--update-refs') {
      opts.updateRefs = true;
    } else if (arg.startsWith('--quality=')) {
      opts.quality = Number(arg.split('=')[1]);
    } else if (arg.startsWith('--crf=')) {
      opts.crf = Number(arg.split('=')[1]);
    } else if (arg.startsWith('--preset=')) {
      opts.preset = arg.split('=')[1];
    } else if (arg.startsWith('--backup-dir=')) {
      opts.backupDir = arg.slice('--backup-dir='.length);
    } else if (!arg.startsWith('--')) {
      opts.slug = arg;
    }
  }
  return opts;
}

function cmdExists(bin, args = ['--version']) {
  const res = spawnSync(bin, args, { encoding: 'utf-8' });
  return !res.error && res.status === 0;
}

function detectWebpEncoder() {
  if (cmdExists('cwebp', ['-version'])) {
    return 'cwebp';
  }
  const ffEnc = spawnSync('ffmpeg', ['-hide_banner', '-encoders'], { encoding: 'utf-8' });
  if (!ffEnc.error && ffEnc.status === 0 && /\blibwebp\b/.test(ffEnc.stdout)) {
    return 'ffmpeg-libwebp';
  }
  const pyPil = spawnSync(
    'python3',
    ['-c', 'from PIL import Image, features; assert features.check("webp")'],
    { encoding: 'utf-8' },
  );
  if (!pyPil.error && pyPil.status === 0) {
    return 'python3-pillow';
  }
  if (cmdExists('uv', ['--version'])) {
    const uvPil = spawnSync(
      'uv',
      ['run', '--with', 'pillow', 'python3', '-c', 'from PIL import Image, features; assert features.check("webp")'],
      { encoding: 'utf-8' },
    );
    if (!uvPil.error && uvPil.status === 0) {
      return 'uv-pillow';
    }
  }
  return null;
}

function detectFfmpeg() {
  return cmdExists('ffmpeg', ['-version']);
}

function formatBytes(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

function pctSaved(before, after) {
  if (before <= 0) return '0.0%';
  return `${(((before - after) / before) * 100).toFixed(1)}%`;
}

function convertPngToWebp(encoder, srcPath, dstPath, quality) {
  const tmpPath = `${dstPath}.tmp.webp`;
  if (existsSync(tmpPath)) unlinkSync(tmpPath);

  let res;
  if (encoder === 'cwebp') {
    res = spawnSync('cwebp', ['-q', String(quality), '-m', '6', '-quiet', srcPath, '-o', tmpPath], {
      encoding: 'utf-8',
    });
  } else if (encoder === 'ffmpeg-libwebp') {
    res = spawnSync(
      'ffmpeg',
      ['-y', '-hide_banner', '-loglevel', 'error', '-i', srcPath, '-c:v', 'libwebp', '-quality', String(quality), '-compression_level', '6', tmpPath],
      { encoding: 'utf-8' },
    );
  } else if (encoder === 'python3-pillow') {
    const script = 'import sys; from PIL import Image; Image.open(sys.argv[1]).save(sys.argv[2], "WEBP", quality=int(sys.argv[3]), method=6)';
    res = spawnSync('python3', ['-c', script, srcPath, tmpPath, String(quality)], {
      encoding: 'utf-8',
    });
  } else if (encoder === 'uv-pillow') {
    const script = 'import sys; from PIL import Image; Image.open(sys.argv[1]).save(sys.argv[2], "WEBP", quality=int(sys.argv[3]), method=6)';
    res = spawnSync('uv', ['run', '--with', 'pillow', 'python3', '-c', script, srcPath, tmpPath, String(quality)], {
      encoding: 'utf-8',
    });
  } else {
    throw new Error('No WebP encoder available.');
  }

  if (res.error || res.status !== 0) {
    if (existsSync(tmpPath)) unlinkSync(tmpPath);
    throw new Error(`WebP encode failed (${encoder}) for ${path.basename(srcPath)}: ${res.stderr || res.error?.message}`);
  }

  const outStat = statSync(tmpPath);
  if (outStat.size <= 0) {
    unlinkSync(tmpPath);
    throw new Error(`Encoded WebP is empty: ${tmpPath}`);
  }

  renameSync(tmpPath, dstPath);
}

function optimizeMp4(srcPath, dstPath, crf, preset) {
  const tmpPath = `${dstPath}.tmp.mp4`;
  if (existsSync(tmpPath)) unlinkSync(tmpPath);

  const res = spawnSync(
    'ffmpeg',
    [
      '-y',
      '-hide_banner',
      '-loglevel',
      'error',
      '-i',
      srcPath,
      '-an',
      '-c:v',
      'libx264',
      '-crf',
      String(crf),
      '-preset',
      preset,
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      tmpPath,
    ],
    { encoding: 'utf-8' },
  );

  if (res.error || res.status !== 0) {
    if (existsSync(tmpPath)) unlinkSync(tmpPath);
    throw new Error(`MP4 encode failed for ${path.basename(srcPath)}: ${res.stderr || res.error?.message}`);
  }

  const outStat = statSync(tmpPath);
  if (outStat.size <= 0) {
    unlinkSync(tmpPath);
    throw new Error(`Encoded MP4 is empty: ${tmpPath}`);
  }

  renameSync(tmpPath, dstPath);
}

function updateBookReferences(bookDir, convertedBases, dryRun) {
  const targetFiles = [
    path.join(bookDir, 'data.ts'),
    path.join(bookDir, 'media.json'),
  ].filter((p) => existsSync(p));

  const updatedFiles = [];
  for (const filePath of targetFiles) {
    const original = readFileSync(filePath, 'utf-8');
    let next = original;
    for (const base of convertedBases) {
      const pngRef = `assets/images/${base}.png`;
      const webpRef = `assets/images/${base}.webp`;
      next = next.replaceAll(pngRef, webpRef);
    }
    if (next !== original) {
      if (!dryRun) {
        writeFileSync(filePath, next, 'utf-8');
      }
      updatedFiles.push(path.relative(ROOT_DIR, filePath));
    }
  }
  return updatedFiles;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const bookDir = path.join(ROOT_DIR, 'books', opts.slug);
  const publicImagesDir = path.join(bookDir, 'public', 'assets', 'images');
  const publicVideosDir = path.join(bookDir, 'public', 'assets', 'videos');
  const backupRoot = opts.backupDir
    ? path.resolve(ROOT_DIR, opts.backupDir)
    : path.join(bookDir, 'raw-assets');
  const backupImagesDir = path.join(backupRoot, 'images');
  const backupVideosDir = path.join(backupRoot, 'videos');

  if (!existsSync(bookDir)) {
    console.error(`Book directory not found: ${bookDir}`);
    process.exit(1);
  }

  const webpEncoder = detectWebpEncoder();
  const hasFfmpeg = detectFfmpeg();

  console.log(`=== Media Optimization for book: ${opts.slug} ===`);
  console.log(`Backup dir   : ${path.relative(ROOT_DIR, backupRoot)}`);
  console.log(`WebP encoder : ${webpEncoder || 'NONE (install cwebp, ffmpeg+libwebp, or pillow)'}`);
  console.log(`Video encoder: ${hasFfmpeg ? `ffmpeg libx264 (crf=${opts.crf}, preset=${opts.preset}, -an, +faststart)` : 'NONE (install ffmpeg)'}`);
  console.log(`Mode         : ${opts.dryRun ? 'DRY RUN' : 'APPLY'}`);
  console.log('');

  // 1. Images: PNG -> WebP
  const convertedBases = [];
  let imgBeforeTotal = 0;
  let imgAfterTotal = 0;

  if (existsSync(publicImagesDir)) {
    const publicPngs = readdirSync(publicImagesDir).filter((f) => f.toLowerCase().endsWith('.png'));
    const backupPngs = existsSync(backupImagesDir)
      ? readdirSync(backupImagesDir).filter((f) => f.toLowerCase().endsWith('.png'))
      : [];
    const allPngNames = Array.from(new Set([...publicPngs, ...backupPngs])).sort();

    if (allPngNames.length > 0 && !webpEncoder) {
      console.warn('Warning: Skipping PNG -> WebP conversion because no WebP encoder was found.');
    } else if (allPngNames.length > 0) {
      if (!opts.dryRun) mkdirSync(backupImagesDir, { recursive: true });
      console.log(`--- Images (${allPngNames.length} PNG -> WebP q=${opts.quality}) ---`);

      for (const fileName of allPngNames) {
        const base = fileName.replace(/\.png$/i, '');
        const publicPng = path.join(publicImagesDir, fileName);
        const backupPng = path.join(backupImagesDir, fileName);
        const dstWebp = path.join(publicImagesDir, `${base}.webp`);

        // Ensure pristine backup exists before modifying public/
        const srcPng = existsSync(backupPng) ? backupPng : publicPng;
        const beforeSize = statSync(srcPng).size;
        imgBeforeTotal += beforeSize;

        if (opts.dryRun) {
          console.log(`  [dry-run] ${fileName} (${formatBytes(beforeSize)}) -> ${base}.webp`);
          convertedBases.push(base);
          continue;
        }

        if (!existsSync(backupPng)) {
          copyFileSync(publicPng, backupPng);
        }

        convertPngToWebp(webpEncoder, backupPng, dstWebp, opts.quality);
        const afterSize = statSync(dstWebp).size;
        imgAfterTotal += afterSize;

        // Remove original PNG from public/ only after backup & webp are verified
        if (existsSync(publicPng) && existsSync(backupPng) && statSync(backupPng).size === beforeSize) {
          unlinkSync(publicPng);
        }

        convertedBases.push(base);
        console.log(
          `  ${fileName.padEnd(14)} ${formatBytes(beforeSize).padStart(9)} -> ${(`${base}.webp`).padEnd(15)} ${formatBytes(afterSize).padStart(9)}  (-${pctSaved(beforeSize, afterSize)})`,
        );
      }
      if (!opts.dryRun) {
        console.log(
          `  TOTAL IMAGES   ${formatBytes(imgBeforeTotal).padStart(9)} -> ${formatBytes(imgAfterTotal).padStart(9)}  (-${pctSaved(imgBeforeTotal, imgAfterTotal)})\n`,
        );
      }
    }
  }

  // 2. Videos: MP4 strip audio + libx264 + faststart
  let vidBeforeTotal = 0;
  let vidAfterTotal = 0;

  if (existsSync(publicVideosDir)) {
    const publicMp4s = readdirSync(publicVideosDir).filter((f) => f.toLowerCase().endsWith('.mp4'));
    const backupMp4s = existsSync(backupVideosDir)
      ? readdirSync(backupVideosDir).filter((f) => f.toLowerCase().endsWith('.mp4'))
      : [];
    const allMp4Names = Array.from(new Set([...publicMp4s, ...backupMp4s])).sort();

    if (allMp4Names.length > 0 && !hasFfmpeg) {
      console.warn('Warning: Skipping MP4 optimization because ffmpeg was not found.');
    } else if (allMp4Names.length > 0) {
      if (!opts.dryRun) mkdirSync(backupVideosDir, { recursive: true });
      console.log(`--- Videos (${allMp4Names.length} MP4: -an, libx264 crf=${opts.crf}, +faststart) ---`);

      for (const fileName of allMp4Names) {
        const publicMp4 = path.join(publicVideosDir, fileName);
        const backupMp4 = path.join(backupVideosDir, fileName);

        const srcMp4 = existsSync(backupMp4) ? backupMp4 : publicMp4;
        const beforeSize = statSync(srcMp4).size;
        vidBeforeTotal += beforeSize;

        if (opts.dryRun) {
          console.log(`  [dry-run] ${fileName} (${formatBytes(beforeSize)}) -> optimized MP4`);
          continue;
        }

        if (!existsSync(backupMp4)) {
          copyFileSync(publicMp4, backupMp4);
        }

        optimizeMp4(backupMp4, publicMp4, opts.crf, opts.preset);
        const afterSize = statSync(publicMp4).size;
        vidAfterTotal += afterSize;

        console.log(
          `  ${fileName.padEnd(18)} ${formatBytes(beforeSize).padStart(9)} -> ${formatBytes(afterSize).padStart(9)}  (-${pctSaved(beforeSize, afterSize)})`,
        );
      }
      if (!opts.dryRun) {
        console.log(
          `  TOTAL VIDEOS       ${formatBytes(vidBeforeTotal).padStart(9)} -> ${formatBytes(vidAfterTotal).padStart(9)}  (-${pctSaved(vidBeforeTotal, vidAfterTotal)})\n`,
        );
      }
    }
  }

  // 3. Update book references (.png -> .webp)
  if (opts.updateRefs && convertedBases.length > 0) {
    const updated = updateBookReferences(bookDir, convertedBases, opts.dryRun);
    if (updated.length > 0) {
      console.log(`${opts.dryRun ? '[dry-run] Would update' : 'Updated'} image references in: ${updated.join(', ')}`);
    } else {
      console.log('Image references already up to date.');
    }
  }

  console.log(`\nDone. Original uncompressed assets preserved at: ${path.relative(ROOT_DIR, backupRoot)}`);
}

main();
