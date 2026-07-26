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

function toOrigin(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

function allowedOriginsForRequest(request: NextRequest): Set<string> {
  const origins = new Set<string>();

  const configuredOrigin = toOrigin(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000');
  const requestOrigin = toOrigin(request.nextUrl.origin);

  if (configuredOrigin) origins.add(configuredOrigin);
  if (requestOrigin) origins.add(requestOrigin);

  return origins;
}

export function validateOrigin(request: NextRequest): boolean {
  const origin = request.headers.get('origin');
  const referer = request.headers.get('referer');
  const allowedOrigins = allowedOriginsForRequest(request);

  if (origin) {
    return allowedOrigins.has(origin);
  }

  if (referer) {
    const refererOrigin = toOrigin(referer);
    return refererOrigin ? allowedOrigins.has(refererOrigin) : false;
  }

  const fetchSite = request.headers.get('sec-fetch-site');
  if (fetchSite === 'cross-site') return false;

  return true; // Allow same-origin/browser-internal requests with no origin header.
}
