import React, { useEffect, useRef, useState } from 'react';
import { Film, Image as ImageIcon, Pause, Play } from 'lucide-react';
import { MEDIA_BASE_URL, resolveMediaUrl } from '../utils/mediaUrl';

interface MediaStageProps {
  imagePath: string;
  videoPath?: string;
  alt: string;
  caption?: string;
  aspectClassName?: string;
  className?: string;
  isHero?: boolean;
  priority?: boolean;
}

type ManifestMap = Record<string, boolean>;

let manifestPromise: Promise<ManifestMap | null> | null = null;

function parseManifestPayload(data: unknown): ManifestMap {
  const result: ManifestMap = {};
  if (!data || typeof data !== 'object') return result;

  if (Array.isArray(data)) {
    for (const item of data) {
      if (typeof item === 'string') {
        result[item] = true;
      } else if (item && typeof item === 'object') {
        const rec = item as Record<string, unknown>;
        const name = String(rec.file ?? rec.filename ?? rec.name ?? '');
        const ok = Boolean(
          rec.ok ??
            rec.success ??
            rec.generated ??
            rec.available ??
            rec.status === 'ok' ??
            rec.status === 'success' ??
            rec.status === 'ready',
        );
        if (name) result[name] = ok;
      }
    }
    return result;
  }

  const record = data as Record<string, unknown>;
  const nested =
    record.videos && typeof record.videos === 'object'
      ? (record.videos as Record<string, unknown>)
      : record.clips && typeof record.clips === 'object'
        ? (record.clips as Record<string, unknown>)
        : record;

  for (const [key, value] of Object.entries(nested)) {
    if (typeof value === 'boolean') {
      result[key] = value;
    } else if (typeof value === 'string') {
      result[key] = ['ok', 'success', 'ready', 'generated', 'true'].includes(
        value.toLowerCase(),
      );
    } else if (value && typeof value === 'object') {
      const v = value as Record<string, unknown>;
      result[key] = Boolean(
        v.ok ??
          v.success ??
          v.generated ??
          v.available ??
          v.status === 'ok' ??
          v.status === 'success' ??
          v.status === 'ready',
      );
    }
  }
  return result;
}

async function fetchManifest(url: string): Promise<ManifestMap | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const json = await res.json();
    return json ? parseManifestPayload(json) : null;
  } catch {
    return null;
  }
}

function getVideoManifest(): Promise<ManifestMap | null> {
  if (!manifestPromise) {
    const manifestPath = '/assets/videos/manifest.json';
    const primaryUrl = resolveMediaUrl(manifestPath);
    manifestPromise = fetchManifest(primaryUrl).then((parsed) => {
      if (parsed) return parsed;
      // Fallback to local same-origin manifest if external media CDN lacks CORS or manifest.json
      if (MEDIA_BASE_URL && primaryUrl !== manifestPath) {
        return fetchManifest(manifestPath);
      }
      return null;
    });
  }
  return manifestPromise;
}

function getBasename(path: string): string {
  const parts = path.split('/');
  return parts[parts.length - 1] || path;
}

export const MediaStage: React.FC<MediaStageProps> = ({
  imagePath,
  videoPath,
  alt,
  caption,
  aspectClassName = 'aspect-[16/10]',
  className = '',
  isHero = false,
  priority = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [videoAllowed, setVideoAllowed] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [isVisible, setIsVisible] = useState(isHero);
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [imgLoaded, setImgLoaded] = useState(false);

  // Check video manifest once if videoPath is specified
  useEffect(() => {
    let active = true;
    setVideoFailed(false);
    setVideoReady(false);

    if (!videoPath) {
      setVideoAllowed(false);
      return;
    }

    const base = getBasename(videoPath);
    getVideoManifest().then((manifest) => {
      if (!active) return;
      if (!manifest) {
        // Manifest absent: do not attempt unverified video URL to avoid 404 console noise
        setVideoAllowed(false);
        return;
      }
      const allowed = Boolean(manifest[base] ?? manifest[videoPath]);
      setVideoAllowed(allowed);
    });

    return () => {
      active = false;
    };
  }, [videoPath]);

  // Observe visibility to play/pause video smoothly
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        setIsVisible(Boolean(entry?.isIntersecting));
      },
      { threshold: 0.15, rootMargin: '80px 0px 80px 0px' },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Control video playback based on visibility and user toggle
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !videoAllowed || videoFailed) return;

    if (isVisible && motionEnabled) {
      const playAttempt = video.play();
      if (playAttempt && typeof playAttempt.catch === 'function') {
        playAttempt.catch(() => {
          // Autoplay blocked by browser policy; keep poster/image visible
        });
      }
    } else {
      video.pause();
    }
  }, [isVisible, motionEnabled, videoAllowed, videoFailed, videoReady]);

  const resolvedImageUrl = resolveMediaUrl(imagePath);
  const resolvedVideoUrl = videoPath ? resolveMediaUrl(videoPath) : undefined;
  const showVideo = Boolean(resolvedVideoUrl && videoAllowed && !videoFailed);

  return (
    <figure
      ref={containerRef}
      className={`group relative overflow-hidden ${
        isHero
          ? 'h-full w-full'
          : 'rounded-2xl border border-[#DFD5C3] bg-[#EDE5D5] shadow-[0_14px_38px_-22px_rgba(31,29,26,0.28)]'
      } ${className}`}
    >
      <div
        className={`relative w-full overflow-hidden bg-[#EDE5D5] ${
          isHero ? 'h-full' : aspectClassName
        }`}
      >
        {/* High-res Nano Banana illustration keyframe (always present as base & seamless fallback) */}
        <img
          src={resolvedImageUrl}
          alt={alt}
          loading={priority || isHero ? 'eager' : 'lazy'}
          onLoad={() => setImgLoaded(true)}
          className={`h-full w-full object-cover transition-opacity duration-700 ${
            imgLoaded ? 'opacity-100' : 'opacity-90'
          } ${
            motionEnabled && (!showVideo || !videoReady)
              ? 'animate-ken-burns'
              : ''
          }`}
          style={
            !motionEnabled
              ? { animationPlayState: 'paused', transform: 'scale(1.01)' }
              : undefined
          }
        />

        {/* Optional Veo ambient micro-motion video */}
        {showVideo && resolvedVideoUrl && (
          <video
            ref={videoRef}
            src={resolvedVideoUrl}
            poster={resolvedImageUrl}
            muted
            loop
            playsInline
            preload="metadata"
            onCanPlay={() => setVideoReady(true)}
            onError={() => {
              setVideoFailed(true);
              setVideoReady(false);
            }}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
              videoReady && motionEnabled ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}

        {/* Subtle warm rice-paper edge vignette */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 ${
            isHero
              ? 'bg-gradient-to-b from-[#1F1D1A]/35 via-[#1F1D1A]/15 to-[#F6F1E7]'
              : 'bg-gradient-to-t from-[#1F1D1A]/35 via-transparent to-transparent opacity-80'
          }`}
        />

        {/* Subtle media mode badge & motion toggle */}
        <div
          className={`absolute ${
            isHero ? 'top-20 right-4 sm:top-24 sm:right-8' : 'top-3 right-3'
          } z-20 flex items-center gap-1.5`}
        >
          <button
            type="button"
            onClick={() => setMotionEnabled((prev) => !prev)}
            aria-label={motionEnabled ? '暂停画面动态' : '开启画面动态'}
            title={motionEnabled ? '暂停微动画面' : '开启微动画面'}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#FBF8F2]/30 bg-[#1F1D1A]/60 px-2.5 py-1 text-[11px] font-medium tracking-wide text-[#FBF8F2] backdrop-blur-md transition hover:bg-[#1F1D1A]/80 cursor-pointer"
          >
            {showVideo && videoReady ? (
              <Film className="h-3 w-3 text-[#E6B88A]" />
            ) : (
              <ImageIcon className="h-3 w-3 text-[#E6B88A]" />
            )}
            <span>{showVideo && videoReady ? 'Veo 微动画面' : '水彩绘本'}</span>
            <span className="mx-0.5 h-2.5 w-px bg-[#FBF8F2]/25" />
            {motionEnabled ? (
              <Pause className="h-2.5 w-2.5" />
            ) : (
              <Play className="h-2.5 w-2.5" />
            )}
          </button>
        </div>
      </div>

      {/* Editorial caption bar for non-hero frames */}
      {!isHero && caption && (
        <figcaption className="flex items-center justify-between gap-3 border-t border-[#DFD5C3]/80 bg-[#FBF8F2]/95 px-4 py-2.5 text-xs leading-relaxed text-[#57524A]">
          <span className="line-clamp-2 font-serif tracking-wide">{caption}</span>
        </figcaption>
      )}
    </figure>
  );
};
