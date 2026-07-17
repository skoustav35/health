import { NextResponse } from 'next/server';
import { withSecurityHeaders } from '@/lib/security-headers';

export async function GET() {
  return withSecurityHeaders(NextResponse.json({ status: 'ok', timestamp: Date.now() }));
}

export async function HEAD() {
  return withSecurityHeaders(new NextResponse(null, { status: 200 }));
}
