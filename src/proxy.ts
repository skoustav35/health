import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const isDev = process.env.NODE_ENV === 'development';

const PAGE_CSP = [
  "default-src 'self'",
  `script-src 'self'${isDev ? " 'unsafe-eval'" : ''} 'unsafe-inline' https://js.stripe.com https://checkout.razorpay.com https://apis.google.com https://cdn.razorpay.com https://www.googletagmanager.com`,
  `style-src 'self' 'unsafe-inline'`,
  `connect-src 'self'${isDev ? " ws: wss:" : ''} https://*.googleapis.com https://apis.google.com https://*.firebaseio.com https://api.stripe.com wss://*.firebaseio.com https://raw.githack.com https://raw.githubusercontent.com https://www.googletagmanager.com https://analytics.google.com https://www.google-analytics.com https://www.google.com https://opencode.ai https://api.fda.gov https://clinicaltrials.gov https://lumberjack.razorpay.com`,
  "img-src 'self' data: https://*.googleapis.com https://www.googletagmanager.com",
  "font-src 'self' data: https://frontend-cdn.perplexity.ai",
  "frame-src 'self' https://js.stripe.com https://*.firebaseapp.com https://api.razorpay.com",
].join('; ');

const API_CSP = [
  "default-src 'none'",
  "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://opencode.ai https://api.stripe.com wss://*.firebaseio.com",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join('; ');

export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  const response = NextResponse.next();

  const isApi = pathname.startsWith('/api/');
  const isDashboard = pathname.startsWith('/dashboard');
  const isPage = !isApi && !pathname.includes('.');

  if (isApi) {
    // Strict CSP for API routes: no scripts, no frames, no forms
    response.headers.set('Content-Security-Policy', API_CSP);
  } else if (isPage) {
    // CSP for page routes (unsafe-inline needed for Next.js hydration/streaming scripts)
    response.headers.set('Content-Security-Policy', PAGE_CSP);
  }

  // Prevent browser caching of authenticated dashboard pages
  if (isDashboard) {
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    response.headers.set('Pragma', 'no-cache');
  }

  return response;
}
