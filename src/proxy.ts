import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const PAGE_CSP = [
  "default-src 'self'",
  // @react-pdf/renderer relies on a small WebAssembly module for PDF layout.
  // Allow only WASM compilation instead of broad 'unsafe-eval' so PDF downloads
  // keep working under CSP without opening general string-based script execution.
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://js.stripe.com https://checkout.razorpay.com https://apis.google.com https://cdn.razorpay.com https://www.googletagmanager.com",
  "style-src 'self' 'unsafe-inline'",
  "connect-src 'self' data: blob: ws: wss: https://*.googleapis.com https://apis.google.com https://*.firebaseio.com https://api.stripe.com wss://*.firebaseio.com https://raw.githack.com https://raw.githubusercontent.com https://www.googletagmanager.com https://analytics.google.com https://www.google-analytics.com https://www.google.com https://opencode.ai https://api.fda.gov https://clinicaltrials.gov https://lumberjack.razorpay.com",
  "img-src 'self' data: blob: https://*.googleapis.com https://www.googletagmanager.com",
  "font-src 'self' data: blob: https://frontend-cdn.perplexity.ai",
  "frame-src 'self' https://js.stripe.com https://*.firebaseapp.com https://api.razorpay.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const API_CSP = [
  "default-src 'none'",
  "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://opencode.ai https://api.stripe.com wss://*.firebaseio.com",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join('; ');

/**
 * Headers that enable cache poisoning when reflected back by the origin.
 * Stripping them prevents attackers from injecting malicious responses into
 * Vercel's edge cache via X-Forwarded-Host, X-Original-URL, etc.
 */
const POISON_HEADERS = [
  'x-forwarded-host',
  'x-original-url',
  'x-rewrite-url',
  'x-forwarded-for',
  'x-host',
  'x-real-ip',
  'cluster-client-ip',
  'x-client-ip',
  'true-client-ip',
] as const;

const MOBILE_UA_RE = /Android|iPhone|iPad|iPod|Mobile|Opera Mini|IEMobile/i;

export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // ── Strip cache-poisoning headers before forwarding ──
  for (const h of POISON_HEADERS) {
    request.headers.delete(h);
  }

  const response = NextResponse.next();

  // ── Device detection (UA + sticky cookie) ──
  const ua = request.headers.get('user-agent') ?? '';
  const isMobileUA = MOBILE_UA_RE.test(ua);
  const cookieDevice = request.cookies.get('ms_device')?.value as 'mobile' | 'desktop' | undefined;
  const device: 'mobile' | 'desktop' = cookieDevice === 'mobile' || cookieDevice === 'desktop' ? cookieDevice : isMobileUA ? 'mobile' : 'desktop';
  response.headers.set('x-device-type', device);
  response.headers.append('Vary', 'User-Agent');
  response.headers.append('Vary', 'Cookie');
  if (!cookieDevice) {
    response.cookies.set('ms_device', device, { path: '/', maxAge: 60 * 60 * 24 * 30, sameSite: 'lax' });
  }

  const isApi = pathname.startsWith('/api/');
  const isDashboard = pathname.startsWith('/dashboard');
  const isPage = !isApi && !pathname.includes('.');

  // ── Global security headers on every response ──
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(self), geolocation=(), interest-cohort=()');
  response.headers.set('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  response.headers.set('Cross-Origin-Resource-Policy', 'same-origin');
  response.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');

  if (isApi) {
    response.headers.set('Content-Security-Policy', API_CSP);
  } else if (isPage) {
    response.headers.set('Content-Security-Policy', PAGE_CSP);
  }

  // Prevent browser caching of authenticated dashboard pages
  if (isDashboard) {
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    response.headers.set('Pragma', 'no-cache');
  }

  return response;
}
