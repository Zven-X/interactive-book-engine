const RAW_MEDIA_BASE_URL = (import.meta.env.VITE_MEDIA_BASE_URL ?? '').trim();

/**
 * Normalized external media CDN base URL without trailing slash, or empty string for local assets.
 * Example: "https://media.example.com/xiangtu/" -> "https://media.example.com/xiangtu"
 */
export const MEDIA_BASE_URL = RAW_MEDIA_BASE_URL.replace(/\/+$/, '');

/**
 * Resolves a book static media path (e.g. "/assets/images/01.webp") against
 * VITE_MEDIA_BASE_URL when configured.
 *
 * - Leaves absolute URLs (http://, https://, //, data:, blob:) untouched.
 * - Keeps original local paths when VITE_MEDIA_BASE_URL is not set.
 * - Handles leading/trailing slashes safely to avoid double slashes.
 */
export function resolveMediaUrl(assetPath: string): string {
  if (!assetPath) return assetPath;
  if (/^(?:https?:)?\/\/|^(?:data|blob):/i.test(assetPath)) {
    return assetPath;
  }
  if (!MEDIA_BASE_URL) {
    return assetPath;
  }
  const normalizedPath = assetPath.startsWith('/') ? assetPath : `/${assetPath}`;
  return `${MEDIA_BASE_URL}${normalizedPath}`;
}
