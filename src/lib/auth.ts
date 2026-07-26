import { auth, db } from './firebase';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
  updateProfile,
  UserCredential,
  User,
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { UserDocument } from '@/types';

const googleProvider = new GoogleAuthProvider();

async function createUserDocument(
  uid: string,
  email: string,
  displayName: string
): Promise<void> {
  const userRef = doc(db, 'users', uid);
  const userSnap = await getDoc(userRef);

  if (!userSnap.exists()) {
    const userData: Omit<UserDocument, 'createdAt' | 'updatedAt'> & {
      createdAt: ReturnType<typeof serverTimestamp>;
      updatedAt: ReturnType<typeof serverTimestamp>;
      referralCode?: string;
    } = {
      uid,
      email,
      displayName,
      referralCode: uid.substring(0, 8).toUpperCase(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(userRef, userData);
  }
}

async function initializeCredits(user: User, referralCode: string | null): Promise<void> {
  const idToken = await user.getIdToken();

  const body = referralCode ? JSON.stringify({ referralCode }) : '{}';

  const response = await fetch('/api/auth/init', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body
  });

  if (!response.ok) {
    let detail = '';
    try {
      const payload = await response.json() as { error?: string; message?: string };
      detail = payload.message || payload.error || '';
    } catch {
      // Ignore non-JSON error bodies and fall back to status code only.
    }

    throw new Error(
      detail
        ? `Credit initialization failed: ${detail}`
        : `Credit initialization failed with status ${response.status}`
    );
  }
}

export async function ensureUserInitialized(
  user: User,
  fallbackDisplayName = 'User'
): Promise<void> {
  await createUserDocument(
    user.uid,
    user.email || '',
    user.displayName || fallbackDisplayName
  );
  
  const referralCode = typeof window !== 'undefined' ? sessionStorage.getItem('mediscan_referral_code') : null;
  await initializeCredits(user, referralCode);
}

export async function signUpWithEmail(
  email: string,
  password: string,
  displayName: string
): Promise<UserCredential> {
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(credential.user, { displayName });
  await ensureUserInitialized(credential.user, displayName);
  return credential;
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<UserCredential> {
  const credential = await signInWithEmailAndPassword(auth, email, password);
  await ensureUserInitialized(credential.user, credential.user.displayName || 'User');
  return credential;
}

export async function signInWithGoogle(): Promise<UserCredential> {
  const credential = await signInWithPopup(auth, googleProvider);
  await ensureUserInitialized(credential.user);
  return credential;
}

export async function signOut(): Promise<void> {
  await firebaseSignOut(auth);
}
