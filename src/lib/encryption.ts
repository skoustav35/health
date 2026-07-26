/**
 * AES-256-GCM Encryption for Medical Data
 *
 * Uses Web Crypto API for client-side encryption before Firebase upload.
 * All medical data (vitals, diagnoses, symptoms, SOAP notes) is encrypted
 * at rest with per-user keys derived server-side from UID + server secret.
 */

const ALGORITHM = 'AES-GCM';
const KEY_LENGTH = 256;
const IV_LENGTH = 12;
const TAG_LENGTH = 128;

let cachedKey: CryptoKey | null = null;
let cachedUid: string | null = null;

async function fetchServerDerivedKey(uid: string): Promise<ArrayBuffer> {
  const { getAuth } = await import('firebase/auth');
  const auth = getAuth();
  const token = auth.currentUser ? await auth.currentUser.getIdToken() : '';

  const res = await fetch('/api/encryption/key', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  if (!res.ok) {
    throw new Error(`Encryption key derivation failed: ${res.status}`);
  }

  const { key } = await res.json() as { key: string };
  const binaryString = atob(key);
  const buffer = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    buffer[i] = binaryString.charCodeAt(i);
  }
  return buffer.buffer;
}

/**
 * Derives an AES-256-GCM key from server-derived secret
 * Key is fetched from /api/encryption/key which uses ENCRYPTION_SERVER_SECRET
 */
export async function deriveKey(uid: string): Promise<CryptoKey> {
  if (cachedKey && cachedUid === uid) return cachedKey;

  const rawKey = await fetchServerDerivedKey(uid);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    rawKey,
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  const salt = new TextEncoder().encode(`mediscan-${uid}`);

  const key = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: 1,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: ALGORITHM, length: KEY_LENGTH },
    false,
    ['encrypt', 'decrypt']
  );

  cachedKey = key;
  cachedUid = uid;
  return key;
}

/**
 * Encrypts any JSON-serializable data using AES-256-GCM
 */
export async function encrypt<T>(data: T, uid: string): Promise<string> {
  const key = await deriveKey(uid);
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
  const encoder = new TextEncoder();
  const encoded = encoder.encode(JSON.stringify(data));

  const encrypted = await crypto.subtle.encrypt(
    { name: ALGORITHM, iv, tagLength: TAG_LENGTH },
    key,
    encoded
  );

  // Combine IV + ciphertext for storage
  const combined = new Uint8Array(iv.length + encrypted.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(encrypted), iv.length);

  // Convert to base64 for Firebase storage (chunked to avoid stack overflow on large payloads)
  let binary = '';
  for (let i = 0; i < combined.length; i++) {
    binary += String.fromCharCode(combined[i]);
  }
  return btoa(binary);
}

/**
 * Decrypts AES-256-GCM encrypted data back to original structure
 */
export async function decrypt<T>(encryptedBase64: string, uid: string): Promise<T> {
  const key = await deriveKey(uid);
  const combined = new Uint8Array(
    atob(encryptedBase64).split('').map(c => c.charCodeAt(0))
  );

  const iv = combined.slice(0, IV_LENGTH);
  const ciphertext = combined.slice(IV_LENGTH);

  const decrypted = await crypto.subtle.decrypt(
    { name: ALGORITHM, iv, tagLength: TAG_LENGTH },
    key,
    ciphertext
  );

  const decoder = new TextDecoder();
  return JSON.parse(decoder.decode(decrypted)) as T;
}

/**
 * Encrypts medical vitals before upload
 */
export async function encryptVitals(vitals: Record<string, unknown>, uid: string) {
  return encrypt(vitals, uid);
}

/**
 * Encrypts diagnostic results before upload
 */
export async function encryptDiagnosticData(data: Record<string, unknown>, uid: string) {
  return encrypt(data, uid);
}

/**
 * Encrypts chat messages before upload
 */
export async function encryptChatMessages(messages: Record<string, unknown>[], uid: string) {
  return encrypt(messages, uid);
}

/**
 * Encrypts SOAP notes before upload
 */
export async function encryptSOAPNotes(notes: Record<string, string>, uid: string) {
  return encrypt(notes, uid);
}

/**
 * Decrypts any encrypted medical data
 */
export async function decryptMedicalData<T>(encryptedData: string, uid: string): Promise<T> {
  return decrypt<T>(encryptedData, uid);
}
