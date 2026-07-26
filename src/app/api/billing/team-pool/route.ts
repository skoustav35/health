import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import {
  getPoolBalance,
  transferCreditsFromPool,
  transferCreditsToPool,
} from '@/lib/credits';
import { rateLimitByUser, validateOrigin } from '@/lib/api-utils';
import { withSecurityHeaders } from '@/lib/security-headers';

type ClinicAccess = {
  clinicId: string;
  memberCount: number;
};

async function authenticate(request: NextRequest): Promise<string | null> {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) return null;

  try {
    return (await adminAuth.verifyIdToken(authHeader.slice(7))).uid;
  } catch {
    return null;
  }
}

async function getClinicAccess(uid: string): Promise<ClinicAccess | null> {
  const userDoc = await adminDb.collection('users').doc(uid).get();
  const clinicId = userDoc.data()?.clinicId;
  if (typeof clinicId !== 'string' || !clinicId) return null;

  const clinicDoc = await adminDb.collection('clinics').doc(clinicId).get();
  const doctors = clinicDoc.data()?.authorizedDoctors;
  if (!clinicDoc.exists || !Array.isArray(doctors) || !doctors.includes(uid)) return null;

  return { clinicId, memberCount: Math.max(doctors.length, 1) };
}

function isValidAmount(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= 10_000;
}

function isValidOperationId(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{16,128}$/.test(value);
}

export async function GET(request: NextRequest) {
  try {
    const uid = await authenticate(request);
    if (!uid) return withSecurityHeaders(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }));

    const rateLimitResponse = await rateLimitByUser(uid, 'team-pool', 20);
    if (rateLimitResponse) return rateLimitResponse;

    const access = await getClinicAccess(uid);
    if (!access) return withSecurityHeaders(NextResponse.json({ error: 'No authorized clinic assigned' }, { status: 403 }));

    const balance = await getPoolBalance(access.clinicId);
    return withSecurityHeaders(NextResponse.json({ success: true, clinicId: access.clinicId, balance, memberCount: access.memberCount }));
  } catch (error) {
    console.error('Team pool GET error:', error);
    return withSecurityHeaders(NextResponse.json({ error: 'InternalError' }, { status: 500 }));
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!validateOrigin(request)) {
      return withSecurityHeaders(NextResponse.json({ error: 'Forbidden', message: 'Invalid origin' }, { status: 403 }));
    }

    const uid = await authenticate(request);
    if (!uid) return withSecurityHeaders(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }));

    const rateLimitResponse = await rateLimitByUser(uid, 'team_pool_transfer', 20);
    if (rateLimitResponse) return rateLimitResponse;

    const access = await getClinicAccess(uid);
    if (!access) return withSecurityHeaders(NextResponse.json({ error: 'No authorized clinic assigned' }, { status: 403 }));

    const body = await request.json().catch(() => ({}));
    const { action, amount, operationId } = body as {
      action?: string;
      amount?: unknown;
      operationId?: unknown;
    };

    if ((action !== 'deposit' && action !== 'withdraw') || !isValidAmount(amount) || !isValidOperationId(operationId)) {
      return withSecurityHeaders(NextResponse.json({ error: 'Invalid transfer request' }, { status: 400 }));
    }

    const result = action === 'deposit'
      ? await transferCreditsToPool(uid, access.clinicId, amount, operationId)
      : await transferCreditsFromPool(uid, access.clinicId, amount, operationId);

    if (!result.success) {
      return withSecurityHeaders(NextResponse.json(
        {
          error: action === 'deposit' ? 'Insufficient personal credit balance' : 'Insufficient pool balance',
          operationId,
        },
        { status: 409 },
      ));
    }

    return withSecurityHeaders(NextResponse.json({ success: true, balance: result.balance, operationId }));
  } catch (error) {
    console.error('Team pool POST error:', error);
    return withSecurityHeaders(NextResponse.json({ error: 'InternalError' }, { status: 500 }));
  }
}
