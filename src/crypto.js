const enc = new TextEncoder();
const dec = new TextDecoder();

export function toBase64Url(bytes) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text) {
  const s = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

export function randomToken(bytes = 32) {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(bytes)));
}

export async function sha256(text) {
  return toBase64Url(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(text))));
}

const keys = new Map();

function dataKey(secret) {
  let key = keys.get(secret);
  if (!key) {
    key = (async () => {
      const base = await crypto.subtle.importKey('raw', enc.encode(secret), 'HKDF', false, ['deriveKey']);
      return crypto.subtle.deriveKey(
        { name: 'HKDF', hash: 'SHA-256', salt: enc.encode('night-ride'), info: enc.encode('storage-v1') },
        base,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt']
      );
    })();
    keys.clear();
    keys.set(secret, key);
  }
  return key;
}

// `aad` ties the ciphertext to its row, so values cannot be swapped between rows.
export async function seal(secret, aad, value) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: enc.encode(aad) },
    await dataKey(secret),
    enc.encode(JSON.stringify(value))
  );
  return `${toBase64Url(iv)}.${toBase64Url(new Uint8Array(data))}`;
}

// Returns null for anything that does not decrypt.
export async function open(secret, aad, sealed) {
  if (!sealed) return null;
  try {
    const [iv, data] = sealed.split('.');
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: fromBase64Url(iv), additionalData: enc.encode(aad) },
      await dataKey(secret),
      fromBase64Url(data)
    );
    return JSON.parse(dec.decode(plain));
  } catch {
    return null;
  }
}
