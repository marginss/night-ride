// The players for pasted playlists. YouTube's script comes from its main site, its player from the one without cookies.
const YOUTUBE = { script: 'https://www.youtube.com', player: 'https://www.youtube-nocookie.com' };
const SPOTIFY = { script: 'https://open.spotify.com https://embed-cdn.spotifycdn.com', player: 'https://open.spotify.com' };
const PLAYERS = [YOUTUBE.player, SPOTIFY.player];
// A page can only pass on what it may do itself.
const forPlayers = ['self', ...PLAYERS.map((site) => `"${site}"`)].join(' ');

const PERMISSIONS = [
  'fullscreen=(self)',
  `autoplay=(${forPlayers})`,
  `encrypted-media=(${forPlayers})`,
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
      "img-src 'self' data: blob: https://i.scdn.co",
      "media-src 'none'",
      "font-src 'self' data:",
      "connect-src 'self' https://cloudflareinsights.com https://api.listenbrainz.org",
      "worker-src 'self' blob:",
      "object-src 'none'",
      `frame-src 'self' ${YOUTUBE.player}`,
      "base-uri 'none'",
      "form-action 'none'",
      "frame-ancestors 'none'",
    ].join('; '),
  };
}

// The small page around Spotify's player. The script Spotify ships needs eval(), so it stays out of the page of the ride.
export const PLAYER_HEADERS = {
  ...COMMON,
  'X-Frame-Options': 'SAMEORIGIN',
  'Content-Security-Policy': [
    "default-src 'none'",
    `script-src 'unsafe-eval' ${SPOTIFY.script}`,
    "style-src 'unsafe-inline'",
    `connect-src ${SPOTIFY.player}`,
    `frame-src ${SPOTIFY.player}`,
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'self'",
  ].join('; '),
};
