// YouTube's script comes from its main site, its player from the privacy-enhanced one.
const YOUTUBE = { script: 'https://www.youtube.com', player: 'https://www.youtube-nocookie.com' };

// Album covers come from the shops, and from YouTube when they have none.
const COVERS = 'https://*.dzcdn.net https://*.mzstatic.com https://i.ytimg.com';

const PERMISSIONS = [
  'fullscreen=(self)',
  // A page can only pass on what it may do itself.
  `autoplay=(self "${YOUTUBE.player}")`,
  `encrypted-media=(self "${YOUTUBE.player}")`,
  'screen-wake-lock=(self)',
  'camera=()',
  'microphone=()',
  'geolocation=()',
  'payment=()',
  'usb=()',
  'serial=()',
  'display-capture=()',
].join(', ');

const COMMON = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': PERMISSIONS,
};

export const API_HEADERS = {
  ...COMMON,
  'Referrer-Policy': 'no-referrer',
  'Cache-Control': 'no-store',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
};

// Hash the inline scripts we ship, so any other inline script stays blocked.
async function inlineScriptHashes(html) {
  const hashes = [];
  for (const [, attrs, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (/\ssrc\s*=/i.test(attrs) || !body) continue;
    const bytes = new TextEncoder().encode(body.replace(/\r\n?/g, '\n'));
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    hashes.push(`'sha256-${btoa(String.fromCharCode(...digest))}'`);
  }
  return hashes;
}

export async function htmlHeaders(html) {
  const scripts = ["'self'", ...(await inlineScriptHashes(html)), 'https://static.cloudflareinsights.com', YOUTUBE.script];
  return {
    ...COMMON,
    'Content-Security-Policy': [
      "default-src 'self'",
      `script-src ${scripts.join(' ')}`,
      "style-src 'self' 'unsafe-inline'",
      `img-src 'self' data: blob: ${COVERS}`,
      "media-src 'none'",
      "font-src 'self' data:",
      "connect-src 'self' https://cloudflareinsights.com",
      "worker-src 'self' blob:",
      "object-src 'none'",
      `frame-src ${YOUTUBE.player}`,
      "base-uri 'none'",
      "form-action 'none'",
      "frame-ancestors 'none'",
    ].join('; '),
  };
}
