import { NextResponse } from 'next/server';
import { withSecurityHeaders } from '@/lib/security-headers';

export async function GET() {
  return withSecurityHeaders(NextResponse.json({ error: 'Use Firebase Auth client SDK for sign-in' }, { status: 405 }));
}

export async function HEAD() {
  return withSecurityHeaders(new NextResponse(null, { status: 200 }));
}

export async function POST() {
  return withSecurityHeaders(NextResponse.json({ error: 'Use Firebase Auth client SDK for sign-in' }, { status: 405 }));
}
