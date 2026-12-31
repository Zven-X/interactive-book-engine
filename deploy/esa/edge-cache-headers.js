/**
 * Optional Alibaba Cloud ESA Pages Edge Routine header middleware.
 *
 * Attach via `"entry": "./deploy/esa/edge-cache-headers.js"` in `esa.jsonc`
 * if you prefer code-managed cache headers instead of ESA Console Cache Rules.
 */
export default {
  async fetch(request) {
    const response = await fetch(request);
    const url = new URL(request.url);
    const headers = new Headers(response.headers);

    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('X-Frame-Options', 'SAMEORIGIN');
    headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');

    if (url.pathname === '/assets/videos/manifest.json') {
      headers.set('Cache-Control', 'public, max-age=300');
    } else if (url.pathname.startsWith('/assets/')) {
      headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    } else if (url.pathname === '/' || url.pathname.endsWith('.html')) {
      headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
    }

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};
