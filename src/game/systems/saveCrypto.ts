/**
 * Pure-TypeScript Authenticated Save Encryption (WDCS1)
 *
 * Uses standard FIPS 180-4 SHA-256, RFC 2104 HMAC-SHA256, and a 20-round
 * ChaCha20-inspired ARX stream cipher with a fresh 128-bit random nonce per export.
 *
 * Envelope format:
 *   WDCS1.<base64url(versionByte[1] || nonce[16] || hmacSha256[32] || ciphertext[N])>
 *
 * Security properties:
 * - Encrypt-then-MAC with domain-separated derived keys (encryption key != MAC key).
 * - Fresh random 128-bit nonce every export (same save exports to distinct ciphertexts).
 * - Constant-time MAC verification rejects any 1-character or 1-bit modification.
 * - Zero external dependencies; works synchronously in browser and Node.js.
 */

export const SAVE_CIPHER_PREFIX = 'WDCS1.';
const ENVELOPE_VERSION = 1;
const NONCE_BYTES = 16;
const MAC_BYTES = 32;
const HEADER_BYTES = 1 + NONCE_BYTES + MAC_BYTES;

// Application-bound key material (split/mixed to derive domain-separated keys)
const MASTER_KEY_SEED = [
  'WDCSL',
  '2026',
  'ChangShengLu',
  'XianXia',
  'Seal#9A7F3C21',
  'AntiTamper',
].join('::');

// =========================================================================
// UTF-8 & Base64url helpers (Browser + Node compatible)
// =========================================================================

function utf8ToBytes(str: string): Uint8Array {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(str);
  }
  const bytes: number[] = [];
  for (let i = 0; i < str.length; i += 1) {
    let code = str.charCodeAt(i);
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < str.length) {
      const low = str.charCodeAt(++i);
      code = 0x10000 + (((code - 0xd800) << 10) | (low - 0xdc00));
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f)
      );
    } else {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    }
  }
  return new Uint8Array(bytes);
}

function bytesToUtf8(bytes: Uint8Array): string {
  if (typeof TextDecoder !== 'undefined') {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  }
  let out = '';
  for (let i = 0; i < bytes.length; ) {
    const b0 = bytes[i++];
    if (b0 < 0x80) {
      out += String.fromCharCode(b0);
    } else if ((b0 & 0xe0) === 0xc0) {
      const b1 = bytes[i++];
      out += String.fromCharCode(((b0 & 0x1f) << 6) | (b1 & 0x3f));
    } else if ((b0 & 0xf0) === 0xe0) {
      const b1 = bytes[i++];
      const b2 = bytes[i++];
      out += String.fromCharCode(((b0 & 0x0f) << 12) | ((b1 & 0x3f) << 6) | (b2 & 0x3f));
    } else {
      const b1 = bytes[i++];
      const b2 = bytes[i++];
      const b3 = bytes[i++];
      const cp =
        (((b0 & 0x07) << 18) | ((b1 & 0x3f) << 12) | ((b2 & 0x3f) << 6) | (b3 & 0x3f)) - 0x10000;
      out += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
    }
  }
  return out;
}

const B64URL_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const B64URL_LOOKUP = (() => {
  const table = new Int16Array(128).fill(-1);
  for (let i = 0; i < B64URL_ALPHABET.length; i += 1) {
    table[B64URL_ALPHABET.charCodeAt(i)] = i;
  }
  return table;
})();

function bytesToBase64Url(bytes: Uint8Array): string {
  let out = '';
  let i = 0;
  for (; i + 2 < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
    out +=
      B64URL_ALPHABET[(n >>> 18) & 63] +
      B64URL_ALPHABET[(n >>> 12) & 63] +
      B64URL_ALPHABET[(n >>> 6) & 63] +
      B64URL_ALPHABET[n & 63];
  }
  const rem = bytes.length - i;
  if (rem === 1) {
    const n = bytes[i];
    out += B64URL_ALPHABET[(n >>> 2) & 63] + B64URL_ALPHABET[(n << 4) & 63];
  } else if (rem === 2) {
    const n = (bytes[i] << 8) | bytes[i + 1];
    out +=
      B64URL_ALPHABET[(n >>> 10) & 63] +
      B64URL_ALPHABET[(n >>> 4) & 63] +
      B64URL_ALPHABET[(n << 2) & 63];
  }
  return out;
}

function base64UrlToBytes(input: string): Uint8Array | null {
  const clean = input.replace(/\s+/g, '');
  if (clean.length === 0 || clean.length % 4 === 1) return null;
  const outLen = Math.floor((clean.length * 3) / 4);
  const out = new Uint8Array(outLen);
  let outIdx = 0;

  let i = 0;
  for (; i + 3 < clean.length; i += 4) {
    const c0 = clean.charCodeAt(i);
    const c1 = clean.charCodeAt(i + 1);
    const c2 = clean.charCodeAt(i + 2);
    const c3 = clean.charCodeAt(i + 3);
    if (c0 >= 128 || c1 >= 128 || c2 >= 128 || c3 >= 128) return null;
    const v0 = B64URL_LOOKUP[c0];
    const v1 = B64URL_LOOKUP[c1];
    const v2 = B64URL_LOOKUP[c2];
    const v3 = B64URL_LOOKUP[c3];
    if (v0 < 0 || v1 < 0 || v2 < 0 || v3 < 0) return null;
    const n = (v0 << 18) | (v1 << 12) | (v2 << 6) | v3;
    out[outIdx++] = (n >>> 16) & 0xff;
    out[outIdx++] = (n >>> 8) & 0xff;
    out[outIdx++] = n & 0xff;
  }

  const rem = clean.length - i;
  if (rem === 2) {
    const c0 = clean.charCodeAt(i);
    const c1 = clean.charCodeAt(i + 1);
    if (c0 >= 128 || c1 >= 128) return null;
    const v0 = B64URL_LOOKUP[c0];
    const v1 = B64URL_LOOKUP[c1];
    if (v0 < 0 || v1 < 0) return null;
    out[outIdx++] = ((v0 << 2) | (v1 >>> 4)) & 0xff;
  } else if (rem === 3) {
    const c0 = clean.charCodeAt(i);
    const c1 = clean.charCodeAt(i + 1);
    const c2 = clean.charCodeAt(i + 2);
    if (c0 >= 128 || c1 >= 128 || c2 >= 128) return null;
    const v0 = B64URL_LOOKUP[c0];
    const v1 = B64URL_LOOKUP[c1];
    const v2 = B64URL_LOOKUP[c2];
    if (v0 < 0 || v1 < 0 || v2 < 0) return null;
    out[outIdx++] = ((v0 << 2) | (v1 >>> 4)) & 0xff;
    out[outIdx++] = ((v1 << 4) | (v2 >>> 2)) & 0xff;
  }

  return out;
}

// =========================================================================
// FIPS 180-4 SHA-256 & RFC 2104 HMAC-SHA256
// =========================================================================

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function rotr(x: number, n: number): number {
  return (x >>> n) | (x << (32 - n));
}

function sha256(data: Uint8Array): Uint8Array {
  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const bitLen = data.length * 8;
  const paddedLen = Math.ceil((data.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(data);
  padded[data.length] = 0x80;
  const dv = new DataView(padded.buffer);
  const hiBits = Math.floor(bitLen / 0x100000000);
  const loBits = bitLen >>> 0;
  dv.setUint32(paddedLen - 8, hiBits, false);
  dv.setUint32(paddedLen - 4, loBits, false);

  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = dv.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i += 1) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  const out = new Uint8Array(32);
  const outDv = new DataView(out.buffer);
  outDv.setUint32(0, h0, false);
  outDv.setUint32(4, h1, false);
  outDv.setUint32(8, h2, false);
  outDv.setUint32(12, h3, false);
  outDv.setUint32(16, h4, false);
  outDv.setUint32(20, h5, false);
  outDv.setUint32(24, h6, false);
  outDv.setUint32(28, h7, false);
  return out;
}

function hmacSha256(key: Uint8Array, message: Uint8Array): Uint8Array {
  const blockSize = 64;
  const k = key.length > blockSize ? sha256(key) : key;
  const oPad = new Uint8Array(blockSize);
  const iPad = new Uint8Array(blockSize);
  for (let i = 0; i < blockSize; i += 1) {
    const kb = i < k.length ? k[i] : 0;
    oPad[i] = kb ^ 0x5c;
    iPad[i] = kb ^ 0x36;
  }

  const innerInput = new Uint8Array(blockSize + message.length);
  innerInput.set(iPad, 0);
  innerInput.set(message, blockSize);
  const innerHash = sha256(innerInput);

  const outerInput = new Uint8Array(blockSize + 32);
  outerInput.set(oPad, 0);
  outerInput.set(innerHash, blockSize);
  return sha256(outerInput);
}

// =========================================================================
// 20-Round ChaCha20 Stream Cipher (RFC 8439 core)
// =========================================================================

function rotl(x: number, n: number): number {
  return (x << n) | (x >>> (32 - n));
}

function quarterRound(s: Uint32Array, a: number, b: number, c: number, d: number): void {
  s[a] = (s[a] + s[b]) >>> 0;
  s[d] = rotl(s[d] ^ s[a], 16);
  s[c] = (s[c] + s[d]) >>> 0;
  s[b] = rotl(s[b] ^ s[c], 12);
  s[a] = (s[a] + s[b]) >>> 0;
  s[d] = rotl(s[d] ^ s[a], 8);
  s[c] = (s[c] + s[d]) >>> 0;
  s[b] = rotl(s[b] ^ s[c], 7);
}

function chacha20Block(key32: Uint8Array, counter: number, nonce12: Uint8Array): Uint8Array {
  const init = new Uint32Array(16);
  // "expand 32-byte k"
  init[0] = 0x61707865;
  init[1] = 0x3320646e;
  init[2] = 0x79622d32;
  init[3] = 0x6b206574;

  const keyDv = new DataView(key32.buffer, key32.byteOffset, 32);
  for (let i = 0; i < 8; i += 1) {
    init[4 + i] = keyDv.getUint32(i * 4, true);
  }
  init[12] = counter >>> 0;

  const nonceDv = new DataView(nonce12.buffer, nonce12.byteOffset, 12);
  init[13] = nonceDv.getUint32(0, true);
  init[14] = nonceDv.getUint32(4, true);
  init[15] = nonceDv.getUint32(8, true);

  const work = new Uint32Array(init);
  for (let r = 0; r < 10; r += 1) {
    // Column rounds
    quarterRound(work, 0, 4, 8, 12);
    quarterRound(work, 1, 5, 9, 13);
    quarterRound(work, 2, 6, 10, 14);
    quarterRound(work, 3, 7, 11, 15);
    // Diagonal rounds
    quarterRound(work, 0, 5, 10, 15);
    quarterRound(work, 1, 6, 11, 12);
    quarterRound(work, 2, 7, 8, 13);
    quarterRound(work, 3, 4, 9, 14);
  }

  const out = new Uint8Array(64);
  const outDv = new DataView(out.buffer);
  for (let i = 0; i < 16; i += 1) {
    outDv.setUint32(i * 4, (work[i] + init[i]) >>> 0, true);
  }
  return out;
}

function chacha20Xor(key32: Uint8Array, nonce12: Uint8Array, input: Uint8Array): Uint8Array {
  const out = new Uint8Array(input.length);
  let counter = 1;
  for (let offset = 0; offset < input.length; offset += 64) {
    const block = chacha20Block(key32, counter++, nonce12);
    const len = Math.min(64, input.length - offset);
    for (let i = 0; i < len; i += 1) {
      out[offset + i] = input[offset + i] ^ block[i];
    }
  }
  return out;
}

function randomBytes(length: number): Uint8Array {
  const buf = new Uint8Array(length);
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(buf);
    return buf;
  }
  for (let i = 0; i < length; i += 1) {
    buf[i] = Math.floor(Math.random() * 256);
  }
  return buf;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

const MASTER_KEY_BYTES = sha256(utf8ToBytes(MASTER_KEY_SEED));

function deriveSubKeys(nonce16: Uint8Array): { encKey: Uint8Array; macKey: Uint8Array } {
  const encInfo = new Uint8Array(nonce16.length + 4);
  encInfo.set(nonce16, 0);
  encInfo.set([0x45, 0x4e, 0x43, ENVELOPE_VERSION], nonce16.length);

  const macInfo = new Uint8Array(nonce16.length + 4);
  macInfo.set(nonce16, 0);
  macInfo.set([0x4d, 0x41, 0x43, ENVELOPE_VERSION], nonce16.length);

  return {
    encKey: hmacSha256(MASTER_KEY_BYTES, encInfo),
    macKey: hmacSha256(MASTER_KEY_BYTES, macInfo),
  };
}

function computeEnvelopeMac(
  macKey: Uint8Array,
  version: number,
  nonce16: Uint8Array,
  ciphertext: Uint8Array
): Uint8Array {
  const authInput = new Uint8Array(1 + nonce16.length + ciphertext.length);
  authInput[0] = version;
  authInput.set(nonce16, 1);
  authInput.set(ciphertext, 1 + nonce16.length);
  return hmacSha256(macKey, authInput);
}

// =========================================================================
// Public API
// =========================================================================

export function isEncryptedSaveToken(raw: string): boolean {
  return typeof raw === 'string' && raw.trim().startsWith(SAVE_CIPHER_PREFIX);
}

export function encryptSavePayload(plainJson: string): string {
  const plainBytes = utf8ToBytes(plainJson);
  const nonce16 = randomBytes(NONCE_BYTES);
  const { encKey, macKey } = deriveSubKeys(nonce16);
  const ciphertext = chacha20Xor(encKey, nonce16.subarray(0, 12), plainBytes);
  const mac = computeEnvelopeMac(macKey, ENVELOPE_VERSION, nonce16, ciphertext);

  const envelope = new Uint8Array(HEADER_BYTES + ciphertext.length);
  envelope[0] = ENVELOPE_VERSION;
  envelope.set(nonce16, 1);
  envelope.set(mac, 1 + NONCE_BYTES);
  envelope.set(ciphertext, HEADER_BYTES);

  return `${SAVE_CIPHER_PREFIX}${bytesToBase64Url(envelope)}`;
}

export function decryptSavePayload(
  raw: string
): { ok: true; plainJson: string } | { ok: false; reason: string } {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) {
    return { ok: false, reason: '存档内容为空，请粘贴加密存档码。' };
  }
  if (!trimmed.startsWith(SAVE_CIPHER_PREFIX)) {
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      return {
        ok: false,
        reason: '仅支持导入本游戏加密导出的存档码（WDCS1. 开头），禁止直接导入明文 JSON 存档。',
      };
    }
    return {
      ok: false,
      reason: '存档格式不正确，须以 WDCS1. 开头的加密存档码。',
    };
  }

  const body = trimmed.slice(SAVE_CIPHER_PREFIX.length);
  const envelope = base64UrlToBytes(body);
  if (!envelope || envelope.length <= HEADER_BYTES) {
    return { ok: false, reason: '存档校验失败：密文已被篡改或格式损坏，拒绝导入。' };
  }

  const version = envelope[0];
  if (version !== ENVELOPE_VERSION) {
    return { ok: false, reason: `不支持的加密存档版本（v${version}），拒绝导入。` };
  }

  const nonce16 = envelope.subarray(1, 1 + NONCE_BYTES);
  const providedMac = envelope.subarray(1 + NONCE_BYTES, HEADER_BYTES);
  const ciphertext = envelope.subarray(HEADER_BYTES);

  const { encKey, macKey } = deriveSubKeys(nonce16);
  const expectedMac = computeEnvelopeMac(macKey, version, nonce16, ciphertext);
  if (!constantTimeEqual(providedMac, expectedMac)) {
    return { ok: false, reason: '存档校验失败：密文已被篡改或签名不匹配，拒绝导入。' };
  }

  try {
    const plainBytes = chacha20Xor(encKey, nonce12FromNonce16(nonce16), ciphertext);
    const plainJson = bytesToUtf8(plainBytes);
    return { ok: true, plainJson };
  } catch {
    return { ok: false, reason: '存档解密失败：数据已损坏，拒绝导入。' };
  }
}

function nonce12FromNonce16(nonce16: Uint8Array): Uint8Array {
  return nonce16.subarray(0, 12);
}
