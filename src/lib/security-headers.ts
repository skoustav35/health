import { NextResponse } from 'next/server';

/**
 * Security headers middleware for API routes
 * Adds comprehensive security headers to prevent common web vulnerabilities
 */
export function withSecurityHeaders(response: NextResponse): NextResponse {
    // Prevent MIME type sniffing
    response.headers.set('X-Content-Type-Options', 'nosniff');

    // Prevent clickjacking attacks
    response.headers.set('X-Frame-Options', 'DENY');

    // Enable XSS protection
    response.headers.set('X-XSS-Protection', '1; mode=block');

    // Control referrer information
    response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');

    // Restrict browser features
    response.headers.set('Permissions-Policy', 'camera=(), microphone=(self), geolocation=(), interest-cohort=()');

    // Allow OAuth/payment popups to communicate back to the opener while
    // retaining the rest of our cross-origin hardening.
    response.headers.set('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    response.headers.set('Cross-Origin-Resource-Policy', 'same-origin');

    // HSTS
    response.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');

    // Remove server information
    response.headers.delete('X-Powered-By');

    return response;
}

/**
 * CORS configuration for API routes
 */
export function getCorsHeaders(): Record<string, string> {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const allowedOrigin = new URL(appUrl).origin;

    return {
        'Access-Control-Allow-Origin': allowedOrigin,
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Credentials': 'true',
        'Access-Control-Max-Age': '86400', // 24 hours
    };
}

/**
 * Handles CORS preflight requests
 */
export function handleCorsPreflight(): NextResponse {
    const response = new NextResponse(null, { status: 204 });
    const corsHeaders = getCorsHeaders();

    Object.entries(corsHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
    });

    return withSecurityHeaders(response);
}
