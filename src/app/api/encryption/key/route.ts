import { NextRequest, NextResponse } from 'next/server';
import { adminAuth } from '@/lib/firebase-admin';
import { validateOrigin } from '@/lib/api-utils';
import { withSecurityHeaders, handleCorsPreflight } from '@/lib/security-headers';
import crypto from 'crypto';

const KEY_LENGTH = 32;
const PBKDF2_ITERATIONS = 310_000;

export async function POST(request: NextRequest) {
  try {
    if (!validateOrigin(request)) {
      return withSecurityHeaders(NextResponse.json({ error: 'Forbidden' }, { status: 403 }));
    }

    const authHeader = request.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return withSecurityHeaders(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }));
    }

    let uid: string;
    try {
      const decoded = await adminAuth.verifyIdToken(authHeader.split('Bearer ')[1]);
      uid = decoded.uid;
    } catch {
      return withSecurityHeaders(NextResponse.json({ error: 'Invalid token' }, { status: 401 }));
    }

    const serverSecret = process.env.ENCRYPTION_SERVER_SECRET;
    if (!serverSecret) {
      if (process.env.NODE_ENV === 'production') {
        console.error('[Encryption] ENCRYPTION_SERVER_SECRET not set in production');
        return withSecurityHeaders(NextResponse.json({ error: 'Encryption not configured' }, { status: 500 }));
      }
      console.warn('[Encryption] Using dev fallback key — set ENCRYPTION_SERVER_SECRET for production');
    }

    const salt = serverSecret
      ? Buffer.from(serverSecret, 'utf-8')
      : Buffer.from('mediscan-dev-only-fallback-salt', 'utf-8');

    const derivedKey = crypto.pbkdf2Sync(uid, salt, PBKDF2_ITERATIONS, KEY_LENGTH, 'sha256');
    const keyBase64 = derivedKey.toString('base64');

    return withSecurityHeaders(NextResponse.json({ key: keyBase64 }));
  } catch (error) {
    console.error('[Encryption] Key derivation error:', error);
    return withSecurityHeaders(NextResponse.json({ error: 'Key derivation failed' }, { status: 500 }));
  }
}

export async function OPTIONS() {
  return handleCorsPreflight();
}
