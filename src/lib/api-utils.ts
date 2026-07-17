import { NextRequest, NextResponse } from 'next/server';
import { adminAuth } from '@/lib/firebase-admin';
import { checkRateLimit } from '@/lib/rate-limit';
import { withSecurityHeaders } from '@/lib/security-headers';

export interface AuthResult {
  uid: string;
  email: string;
}

export async function verifyAuth(request: NextRequest): Promise<AuthResult> {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    throw new AuthError('Missing or invalid authorization header', 401);
  }

  const token = authHeader.split('Bearer ')[1];
  if (!token) {
    throw new AuthError('Missing token', 401);
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    return { uid: decoded.uid, email: decoded.email || '' };
  } catch {
    throw new AuthError('Invalid or expired token', 401);
  }
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'AuthError';
    this.status = status;
  }
}

export async function rateLimitByUser(uid: string, endpoint: string, maxPerMinute: number = 20): Promise<NextResponse | null> {
  const result = await checkRateLimit({
    maxTokens: maxPerMinute,
    refillRate: maxPerMinute / 60,
    identifier: `${endpoint}:${uid}`,
  });

  if (!result.success) {
    return withSecurityHeaders(NextResponse.json(
      { error: 'RateLimitExceeded', message: 'Too many requests. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(Math.ceil((result.retryAfterMs || 1000) / 1000)) } }
    ));
  }
  return null;
}

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof AuthError) {
    return withSecurityHeaders(NextResponse.json({ error: error.message }, { status: error.status }));
  }
  // Never leak internal error details to clients
  console.error('[API Error]', error);
  return withSecurityHeaders(NextResponse.json(
    { error: 'InternalError', message: 'An unexpected error occurred.' },
    { status: 500 }
  ));
}

export function validateOrigin(request: NextRequest): boolean {
  const origin = request.headers.get('origin');
  const referer = request.headers.get('referer');
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const allowedOrigin = new URL(appUrl).origin;

  if (origin && origin !== allowedOrigin) return false;
  if (!origin && referer) {
    try {
      return new URL(referer).origin === allowedOrigin;
    } catch {
      return false;
    }
  }
  
  if (!origin && !referer) {
    const fetchSite = request.headers.get('sec-fetch-site');
    if (fetchSite === 'cross-site') return false;
  }
  return true; // Allow same-origin (no origin header) and server-side calls
}
