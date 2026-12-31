#!/usr/bin/env node
/**
 * Zero-dependency S3-compatible / Cloudflare R2 incremental media sync script.
 *
 * Uploads static assets under `books/<slug>/public/assets/` to an S3/R2 bucket
 * under prefix `<prefix>/assets/...` (default prefix = `<slug>`), skipping files
 * whose MD5 matches the remote ETag unless `--force` is passed.
 * Sets `Cache-Control: public, max-age=31536000, immutable` on media files
 * (and `public, max-age=300` on manifest.json unless overridden).
 *
 * Required environment variables (unless --dry-run without remote diff):
 *   R2_ENDPOINT          (or S3_ENDPOINT, or auto-derived from R2_ACCOUNT_ID)
 *   R2_BUCKET            (or S3_BUCKET)
 *   R2_ACCESS_KEY_ID     (or AWS_ACCESS_KEY_ID)
 *   R2_SECRET_ACCESS_KEY (or AWS_SECRET_ACCESS_KEY)
 *
 * Optional environment variables:
 *   R2_ACCOUNT_ID        (used to build https://<account_id>.r2.cloudflarestorage.com)
 *   R2_REGION            (default: "auto")
 *   R2_PREFIX            (default: <slug>; set to "" for bucket root)
 *
 * Usage:
 *   node scripts/sync-media-r2.mjs [slug] [--prefix=<slug>] [--dry-run] [--force] [--concurrency=4]
 */

import { createHash, createHmac } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const IMMUTABLE_CACHE_CONTROL = 'public, max-age=31536000, immutable';
const MANIFEST_CACHE_CONTROL = 'public, max-age=300';

const MIME_TYPES = {
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
};

function parseArgs(argv) {
  const opts = {
    slug: process.env.BOOK || 'xiangtu',
    prefix: process.env.R2_PREFIX ?? null,
    dryRun: false,
    force: false,
    concurrency: 4,
    cacheControl: IMMUTABLE_CACHE_CONTROL,
  };

  for (const arg of argv) {
    if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--force') opts.force = true;
    else if (arg.startsWith('--prefix=')) opts.prefix = arg.slice('--prefix='.length);
    else if (arg.startsWith('--concurrency=')) opts.concurrency = Math.max(1, Number(arg.split('=')[1]) || 4);
    else if (arg.startsWith('--cache-control=')) opts.cacheControl = arg.slice('--cache-control='.length);
    else if (!arg.startsWith('--')) opts.slug = arg;
  }

  if (opts.prefix === null) {
    opts.prefix = opts.slug;
  }
  opts.prefix = opts.prefix.replace(/^\/+|\/+$/g, '');
  return opts;
}

function sha256Hex(data) {
  return createHash('sha256').update(data).digest('hex');
}

function md5Hex(data) {
  return createHash('md5').update(data).digest('hex');
}

function hmacSha256(key, data) {
  return createHmac('sha256', key).update(data).digest();
}

function encodeS3Path(key) {
  return key
    .split('/')
    .map((seg) => encodeURIComponent(seg).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`))
    .join('/');
}

function encodeQueryParam(str) {
  return encodeURIComponent(str).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
}

function formatBytes(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

function walkFiles(dir, baseDir = dir) {
  const results = [];
  if (!existsSync(dir)) return results;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.DS_Store' || entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, baseDir));
    } else if (entry.isFile()) {
      const rel = path.relative(baseDir, full).split(path.sep).join('/');
      results.push({ fullPath: full, relPath: rel, size: statSync(full).size });
    }
  }
  return results.sort((a, b) => a.relPath.localeCompare(b.relPath));
}

function createS3Client(config) {
  const endpointUrl = new URL(config.endpoint.replace(/\/+$/, ''));
  const host = endpointUrl.host;
  const region = config.region || 'auto';
  const service = 's3';

  async function signedRequest({ method, objectKey = '', query = {}, headers = {}, body = Buffer.alloc(0) }) {
    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
    const dateStamp = amzDate.slice(0, 8);

    const payloadHash = sha256Hex(body);
    const bucketPath = `/${encodeS3Path(config.bucket)}`;
    const canonicalUri = objectKey ? `${bucketPath}/${encodeS3Path(objectKey)}` : bucketPath;

    const sortedQueryEntries = Object.entries(query)
      .filter(([, v]) => v !== undefined && v !== null)
      .sort(([a], [b]) => a.localeCompare(b));
    const canonicalQueryString = sortedQueryEntries
      .map(([k, v]) => `${encodeQueryParam(k)}=${encodeQueryParam(String(v))}`)
      .join('&');

    const lowerHeaders = {
      host,
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': amzDate,
    };
    for (const [k, v] of Object.entries(headers)) {
      if (v !== undefined && v !== null) {
        lowerHeaders[k.toLowerCase()] = String(v).trim();
      }
    }

    const sortedHeaderKeys = Object.keys(lowerHeaders).sort();
    const canonicalHeaders = sortedHeaderKeys.map((k) => `${k}:${lowerHeaders[k]}\n`).join('');
    const signedHeaders = sortedHeaderKeys.join(';');

    const canonicalRequest = [
      method,
      canonicalUri,
      canonicalQueryString,
      canonicalHeaders,
      signedHeaders,
      payloadHash,
    ].join('\n');

    const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
    const stringToSign = ['AWS4-HMAC-SHA256', amzDate, credentialScope, sha256Hex(canonicalRequest)].join('\n');

    const kDate = hmacSha256(`AWS4${config.secretAccessKey}`, dateStamp);
    const kRegion = hmacSha256(kDate, region);
    const kService = hmacSha256(kRegion, service);
    const kSigning = hmacSha256(kService, 'aws4_request');
    const signature = createHmac('sha256', kSigning).update(stringToSign).digest('hex');

    const authorization = `AWS4-HMAC-SHA256 Credential=${config.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

    const url = `${endpointUrl.origin}${canonicalUri}${canonicalQueryString ? `?${canonicalQueryString}` : ''}`;
    const fetchHeaders = { ...lowerHeaders, authorization };
    delete fetchHeaders.host;

    return fetch(url, {
      method,
      headers: fetchHeaders,
      body: method === 'GET' || method === 'HEAD' ? undefined : body,
    });
  }

  async function listObjects(prefix) {
    const etags = new Map();
    let continuationToken;
    while (true) {
      const res = await signedRequest({
        method: 'GET',
        query: {
          'list-type': '2',
          prefix,
          'continuation-token': continuationToken,
        },
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`ListObjectsV2 failed (${res.status}): ${text.slice(0, 400)}`);
      }
      const xml = await res.text();
      const contentsMatches = xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g);
      for (const match of contentsMatches) {
        const block = match[1];
        const keyMatch = block.match(/<Key>([\s\S]*?)<\/Key>/);
        const etagMatch = block.match(/<ETag>([\s\S]*?)<\/ETag>/);
        if (keyMatch && etagMatch) {
          const key = decodeXmlEntities(keyMatch[1]);
          const etag = decodeXmlEntities(etagMatch[1]).replace(/^"+|"+$/g, '').toLowerCase();
          etags.set(key, etag);
        }
      }
      const truncated = /<IsTruncated>true<\/IsTruncated>/.test(xml);
      const nextTokenMatch = xml.match(/<NextContinuationToken>([\s\S]*?)<\/NextContinuationToken>/);
      if (truncated && nextTokenMatch) {
        continuationToken = decodeXmlEntities(nextTokenMatch[1]);
      } else {
        break;
      }
    }
    return etags;
  }

  async function putObject({ key, body, contentType, cacheControl }) {
    const res = await signedRequest({
      method: 'PUT',
      objectKey: key,
      headers: {
        'content-type': contentType,
        'cache-control': cacheControl,
      },
      body,
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`PutObject failed for ${key} (${res.status}): ${text.slice(0, 400)}`);
    }
  }

  return { listObjects, putObject };
}

function decodeXmlEntities(str) {
  return str
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&apos;', "'");
}

function loadConfig() {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const endpoint =
    process.env.R2_ENDPOINT?.trim() ||
    process.env.S3_ENDPOINT?.trim() ||
    (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : '');
  const bucket = process.env.R2_BUCKET?.trim() || process.env.S3_BUCKET?.trim() || '';
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim() || process.env.AWS_ACCESS_KEY_ID?.trim() || '';
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim() || process.env.AWS_SECRET_ACCESS_KEY?.trim() || '';
  const region = process.env.R2_REGION?.trim() || process.env.AWS_REGION?.trim() || 'auto';

  return { endpoint, bucket, accessKeyId, secretAccessKey, region };
}

async function runPool(items, concurrency, worker) {
  let idx = 0;
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (idx < items.length) {
      const current = items[idx++];
      await worker(current);
    }
  });
  await Promise.all(runners);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const assetsDir = path.join(ROOT_DIR, 'books', opts.slug, 'public', 'assets');

  if (!existsSync(assetsDir)) {
    console.error(`Assets directory not found: ${assetsDir}`);
    process.exit(1);
  }

  const files = walkFiles(assetsDir);
  if (files.length === 0) {
    console.log(`No files found under ${path.relative(ROOT_DIR, assetsDir)}. Nothing to sync.`);
    return;
  }

  const cfg = loadConfig();
  const hasCredentials = Boolean(cfg.endpoint && cfg.bucket && cfg.accessKeyId && cfg.secretAccessKey);

  if (!hasCredentials && !opts.dryRun) {
    console.error(
      'Missing R2/S3 configuration. Set R2_ENDPOINT (or R2_ACCOUNT_ID), R2_BUCKET, R2_ACCESS_KEY_ID, and R2_SECRET_ACCESS_KEY.',
    );
    console.error('Tip: Run with --dry-run to preview the upload plan locally without credentials.');
    process.exit(1);
  }

  const remotePrefix = opts.prefix ? `${opts.prefix}/assets/` : 'assets/';
  console.log(`=== R2 / S3 Media Sync ===`);
  console.log(`Book slug   : ${opts.slug}`);
  console.log(`Source dir  : ${path.relative(ROOT_DIR, assetsDir)} (${files.length} files)`);
  console.log(`Target      : ${hasCredentials ? `${cfg.bucket}/${remotePrefix}` : `(dry-run preview) <bucket>/${remotePrefix}`}`);
  console.log(`Mode        : ${opts.dryRun ? 'DRY RUN' : opts.force ? 'FORCE UPLOAD' : 'INCREMENTAL (ETag/MD5)'}`);
  console.log('');

  let remoteEtags = new Map();
  let client = null;
  if (hasCredentials) {
    client = createS3Client(cfg);
    if (!opts.force) {
      remoteEtags = await client.listObjects(remotePrefix);
    }
  }

  const toUpload = [];
  let skippedCount = 0;
  let skippedBytes = 0;

  for (const file of files) {
    const key = `${remotePrefix}${file.relPath}`;
    const ext = path.extname(file.relPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const isManifest = file.relPath === 'videos/manifest.json';
    const cacheControl = isManifest ? MANIFEST_CACHE_CONTROL : opts.cacheControl;
    const body = readFileSync(file.fullPath);
    const localMd5 = md5Hex(body);
    const remoteEtag = remoteEtags.get(key);

    if (!opts.force && remoteEtag && remoteEtag === localMd5) {
      skippedCount++;
      skippedBytes += file.size;
      continue;
    }

    toUpload.push({ key, body, size: file.size, contentType, cacheControl, relPath: file.relPath });
  }

  if (opts.dryRun) {
    for (const item of toUpload) {
      console.log(
        `  [dry-run upload] ${item.key} (${formatBytes(item.size)}, ${item.contentType}, Cache-Control: ${item.cacheControl})`,
      );
    }
    const uploadBytes = toUpload.reduce((acc, i) => acc + i.size, 0);
    console.log(
      `\nDry-run summary: ${toUpload.length} to upload (${formatBytes(uploadBytes)}), ${skippedCount} unchanged (${formatBytes(skippedBytes)}).`,
    );
    return;
  }

  let uploadedCount = 0;
  let uploadedBytes = 0;

  await runPool(toUpload, opts.concurrency, async (item) => {
    await client.putObject({
      key: item.key,
      body: item.body,
      contentType: item.contentType,
      cacheControl: item.cacheControl,
    });
    uploadedCount++;
    uploadedBytes += item.size;
    console.log(`  [uploaded] ${item.key} (${formatBytes(item.size)}) [${item.cacheControl}]`);
  });

  console.log(
    `\nSync complete: ${uploadedCount} uploaded (${formatBytes(uploadedBytes)}), ${skippedCount} skipped unchanged (${formatBytes(skippedBytes)}).`,
  );
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
