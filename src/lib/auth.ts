import { auth, db } from './firebase';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
  updateProfile,
  UserCredential,
  User,
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { UserDocument } from '@/types';

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

const GOOGLE_REDIRECT_PENDING_KEY = 'mediscan_google_redirect_pending';
const GOOGLE_REDIRECT_FALLBACK_ERRORS = new Set([
  'auth/popup-blocked',
  'auth/popup-closed-by-user',
  'auth/cancelled-popup-request',
]);

function getAuthErrorCode(error: unknown): string | null {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === 'string' ? code : null;
  }
  return null;
}

function formatGoogleAuthError(error: unknown): Error {
  const code = getAuthErrorCode(error);

  if (code === 'auth/unauthorized-domain') {
    const host = typeof window !== 'undefined' ? window.location.host : 'this domain';
    return new Error(
      `Google sign-in is not enabled for ${host}. Add this domain in Firebase Authentication → Settings → Authorized domains.`
    );
  }

  if (code === 'auth/operation-not-supported-in-this-environment') {
    return new Error('Google sign-in is not supported in this browser context. Please open the app in a regular browser tab.');
  }

  if (code === 'auth/web-storage-unsupported') {
    return new Error('Google sign-in requires browser storage. Please enable cookies/local storage and try again.');
  }

  if (error instanceof Error && error.message) {
    return error;
  }

  return new Error('Google sign-in failed. Please try again.');
}

function markGoogleRedirectPending(): void {
  if (typeof window !== 'undefined') {
    sessionStorage.setItem(GOOGLE_REDIRECT_PENDING_KEY, '1');
  }
}

function clearGoogleRedirectPending(): void {
  if (typeof window !== 'undefined') {
    sessionStorage.removeItem(GOOGLE_REDIRECT_PENDING_KEY);
  }
}

export function isGoogleRedirectPending(): boolean {
  if (typeof window === 'undefined') return false;
  return sessionStorage.getItem(GOOGLE_REDIRECT_PENDING_KEY) === '1';
}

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
    body,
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

export async function completeGoogleRedirectSignIn(): Promise<UserCredential | null> {
  try {
    const credential = await getRedirectResult(auth);
    clearGoogleRedirectPending();

    if (credential?.user) {
      await ensureUserInitialized(credential.user);
    }

    return credential;
  } catch (error) {
    clearGoogleRedirectPending();
    throw formatGoogleAuthError(error);
  }
}

export async function signInWithGoogle(): Promise<UserCredential | null> {
  try {
    const credential = await signInWithPopup(auth, googleProvider);
    clearGoogleRedirectPending();
    await ensureUserInitialized(credential.user);
    return credential;
  } catch (error) {
    const code = getAuthErrorCode(error);

    if (code && GOOGLE_REDIRECT_FALLBACK_ERRORS.has(code)) {
      markGoogleRedirectPending();
      await signInWithRedirect(auth, googleProvider);
      return null;
    }

    throw formatGoogleAuthError(error);
  }
}

export async function signOut(): Promise<void> {
  await firebaseSignOut(auth);
}
