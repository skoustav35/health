import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getDatabase, Database, forceWebSockets } from 'firebase/database';
import { getStorage, FirebaseStorage } from 'firebase/storage';

const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
const configuredDatabaseUrl = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL?.trim();

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  // Netlify/Vercel only exposes NEXT_PUBLIC_* values that were present at
  // build time. Derive the standard Firebase database URL when that one
  // variable was omitted so a deployed client can still connect to RTDB.
  databaseURL: configuredDatabaseUrl || (projectId ? `https://${projectId}-default-rtdb.firebaseio.com` : undefined),
};

declare global {
  interface Window {
    /** Guards the one-shot RTDB transport pin against HMR / re-entry. */
    __mediscanRtdbWsForced?: boolean;
  }
}

let app: FirebaseApp;
let auth: Auth;
let db: Firestore;
let rtdb: Database;
let storage: FirebaseStorage;

const isConfigured =
  firebaseConfig.apiKey &&
  firebaseConfig.apiKey !== 'YOUR_API_KEY_HERE' &&
  firebaseConfig.projectId;

try {
  app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
  auth = getAuth(app);
  db = getFirestore(app);

  /**
   * Pin the Realtime Database to WebSockets in the browser.
   *
   * By default the RTDB client opens with its `BrowserPollConnection`
   * (long-polling) transport and only *upgrades* to WebSockets afterwards.
   * That fallback is unusable here and actively harmful:
   *
   *  1. Long-polling injects `<script src="https://<db>.firebaseio.com/.lp?…">`
   *     tags. Our CSP intentionally does not allowlist `firebaseio.com` under
   *     `script-src`, so every poll is blocked — the client just retries
   *     forever (DevTools recorded 71 blocked requests, `cb=1…71`).
   *  2. To host those tags it builds a hidden iframe and writes
   *     `'<html><body>…</body></html>'` into it — with **no DOCTYPE**, which
   *     puts that document into **Quirks Mode** and trips the
   *     "Page layout may be unexpected" audit (the same 71 documents).
   *
   * `forceWebSockets()` removes the long-polling transport entirely. The
   * WebSocket endpoint (`wss://*.firebaseio.com`) is already allowlisted under
   * `connect-src`, so this is the transport that actually works in production.
   * It must run *before* the first `ref()`/listener, hence its placement here,
   * immediately before `getDatabase()`.
   *
   * Guarded to the browser: on the server there is no WebSocket transport to
   * force, and `firebase-admin` handles RTDB separately.
   */
  if (typeof window !== 'undefined' && !window.__mediscanRtdbWsForced) {
    try {
      forceWebSockets();
      window.__mediscanRtdbWsForced = true;
    } catch {
      // Transport selection is an optimisation, never a hard requirement:
      // if this ever fails we keep Firebase's default behaviour rather than
      // letting it escalate to the fatal production throw below.
    }
  }

  rtdb = getDatabase(app);
  storage = getStorage(app);
} catch (error) {
  if (process.env.NODE_ENV === 'production') {
    console.error('[FATAL] Firebase Client SDK failed to initialize in production.', error);
    throw error;
  }
  console.warn(
    '[MediScan] Firebase Client SDK failed to initialize. Running in degraded mode.',
    error
  );
  app = { name: '[DEFAULT]', options: {} } as FirebaseApp;
  auth = {} as Auth;
  db = {} as Firestore;
  rtdb = {} as Database;
  storage = {} as FirebaseStorage;
}

if (!isConfigured && process.env.NODE_ENV !== 'production') {
  console.warn(
    '[MediScan] Firebase is not configured. Set your credentials in .env.local.',
    '\n  Copy .env.example to .env.local and fill in your Firebase project values.'
  );
}

export { app, auth, db, rtdb, storage };
