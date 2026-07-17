import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getDatabase, Database } from 'firebase/database';
import { getStorage, FirebaseStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
};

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
