const PBKDF2_ITERATIONS = 100000;

export async function deriveUserCryptoKey(password, saltBytes) {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false, // non-extractable CryptoKey stored safely in IndexedDB
    ['encrypt', 'decrypt']
  );
}

export function generateSalt() {
  return crypto.getRandomValues(new Uint8Array(16));
}

export async function encryptBuffer(key, plainArrayBuffer) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipherBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    plainArrayBuffer
  );
  return { iv, cipherBuffer };
}

export async function decryptBuffer(key, iv, cipherArrayBuffer) {
  return crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    cipherArrayBuffer
  );
}
