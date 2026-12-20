import type { EncryptedCouplePayload } from '../types/booth';

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function toBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function fromBase64(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function generateShortCode(length = 10): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  let result = '';
  for (let i = 0; i < length; i += 1) {
    result += alphabet[bytes[i] % alphabet.length];
  }
  return result;
}

export function generateSecretKey(): string {
  const raw = crypto.getRandomValues(new Uint8Array(32));
  return toBase64Url(raw);
}

export function generateDeleteToken(): string {
  const raw = crypto.getRandomValues(new Uint8Array(18));
  return toBase64Url(raw);
}

export async function sha256Hex(value: string): Promise<string> {
  const encoded = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function importAesKey(keyBase64Url: string, usage: KeyUsage[]): Promise<CryptoKey> {
  const keyBytes = fromBase64Url(keyBase64Url);
  if (keyBytes.byteLength !== 32) {
    throw new Error('Kunci dekripsi tidak valid.');
  }
  const buffer = new Uint8Array(keyBytes).buffer;
  return crypto.subtle.importKey('raw', buffer, { name: 'AES-GCM' }, false, usage);
}

export async function encryptPayload(
  payload: EncryptedCouplePayload,
  keyBase64Url: string
): Promise<string> {
  const key = await importAesKey(keyBase64Url, ['encrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = new TextEncoder().encode(JSON.stringify(payload));
  const cipherBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    plaintext
  );
  const cipherBytes = new Uint8Array(cipherBuffer);
  const packed = new Uint8Array(iv.length + cipherBytes.length);
  packed.set(iv, 0);
  packed.set(cipherBytes, iv.length);
  return toBase64(packed);
}

export async function decryptPayload(
  packedBase64: string,
  keyBase64Url: string
): Promise<EncryptedCouplePayload> {
  const key = await importAesKey(keyBase64Url, ['decrypt']);
  const packed = fromBase64(packedBase64);
  if (packed.length <= 12) {
    throw new Error('Data sesi rusak atau tidak lengkap.');
  }
  const iv = packed.subarray(0, 12);
  const cipherBytes = packed.subarray(12);
  const plainBuffer = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: new Uint8Array(iv) },
    key,
    new Uint8Array(cipherBytes)
  );
  const jsonText = new TextDecoder().decode(plainBuffer);
  return JSON.parse(jsonText) as EncryptedCouplePayload;
}
