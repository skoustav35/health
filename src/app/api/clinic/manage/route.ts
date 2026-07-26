import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { rateLimitByUser, validateOrigin } from '@/lib/api-utils';
import { FieldValue } from 'firebase-admin/firestore';
import { withSecurityHeaders } from '@/lib/security-headers';
import crypto from 'crypto';

export async function POST(request: NextRequest) {
  try {
    if (!validateOrigin(request)) {
      return withSecurityHeaders(NextResponse.json({ error: 'Forbidden', message: 'Invalid origin' }, { status: 403 }));
    }
    const authHeader = request.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return withSecurityHeaders(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }));
    }
    const idToken = authHeader.split('Bearer ')[1];

    let uid: string;
    try {
      const decodedToken = await adminAuth.verifyIdToken(idToken);
      uid = decodedToken.uid;
    } catch {
      return withSecurityHeaders(NextResponse.json({ error: 'Invalid token' }, { status: 401 }));
    }

    const rateLimitResponse = await rateLimitByUser(uid, 'clinic_manage', 10);
    if (rateLimitResponse) return rateLimitResponse;

    let body: { action?: string; clinicName?: string; doctorEmail?: string };
    try {
      body = await request.json();
    } catch {
      return withSecurityHeaders(NextResponse.json({ error: 'ValidationError', message: 'Invalid JSON body' }, { status: 400 }));
    }
    const { action, clinicName, doctorEmail } = body;

    if (action === 'CREATE') {
      if (!clinicName || typeof clinicName !== 'string' || clinicName.trim().length === 0 || clinicName.trim().length > 120) {
        return withSecurityHeaders(NextResponse.json({ error: 'ValidationError', message: 'Valid clinicName is required' }, { status: 400 }));
      }
      const normalizedClinicName = clinicName.trim();

      const clinicId = crypto.randomUUID();
      
      try {
        await adminDb.runTransaction(async (t) => {
          const userRef = adminDb.collection('users').doc(uid);
          const userDoc = await t.get(userRef);
          
          if (userDoc.exists && userDoc.data()?.clinicId) {
            throw new Error('AlreadyAssigned');
          }
          
          const clinicRef = adminDb.collection('clinics').doc(clinicId);
          t.set(clinicRef, {
            clinicId,
            clinicName: normalizedClinicName,
            ownerUid: uid,
            authorizedDoctors: [uid],
            createdAt: FieldValue.serverTimestamp()
          });
          
          t.set(userRef, {
            clinicId,
            role: 'owner',
            updatedAt: FieldValue.serverTimestamp()
          }, { merge: true });
        });
      } catch (err: unknown) {
        if (err instanceof Error && err.message === 'AlreadyAssigned') {
          return withSecurityHeaders(NextResponse.json({ error: 'AlreadyAssigned', message: 'User already belongs to a clinic' }, { status: 400 }));
        }
        throw err;
      }

      return withSecurityHeaders(NextResponse.json({ success: true, clinicId, clinicName: normalizedClinicName }));
    }

    if (action === 'ADD_DOCTOR') {
      if (!doctorEmail || typeof doctorEmail !== 'string' || doctorEmail.trim().length === 0) {
        return withSecurityHeaders(NextResponse.json({ error: 'ValidationError', message: 'Valid doctorEmail is required' }, { status: 400 }));
      }
      const normalizedDoctorEmail = doctorEmail.trim().toLowerCase();

      const userDoc = await adminDb.collection('users').doc(uid).get();
      if (!userDoc.exists) {
        return withSecurityHeaders(NextResponse.json({ error: 'UserNotFound', message: 'User record not found.' }, { status: 404 }));
      }
      const clinicId = userDoc.data()?.clinicId;
      const role = userDoc.data()?.role;

      if (!clinicId || role !== 'owner') {
        return withSecurityHeaders(NextResponse.json({ error: 'PermissionDenied', message: 'Only clinic owners can add doctors' }, { status: 403 }));
      }

      // Find doctor by email
      let doctorRecord;
      try {
        doctorRecord = await adminAuth.getUserByEmail(normalizedDoctorEmail);
      } catch {
        return withSecurityHeaders(NextResponse.json({ error: 'UserNotFound', message: 'No user found with that email. They must sign up first.' }, { status: 404 }));
      }

      const doctorUid = doctorRecord.uid;

      try {
        await adminDb.runTransaction(async (t) => {
          const targetUserRef = adminDb.collection('users').doc(doctorUid);
          const targetDoc = await t.get(targetUserRef);
          
          if (targetDoc.exists && targetDoc.data()?.clinicId) {
            throw new Error('AlreadyAssigned');
          }
          
          const clinicRef = adminDb.collection('clinics').doc(clinicId);
          t.update(clinicRef, {
            authorizedDoctors: FieldValue.arrayUnion(doctorUid)
          });
          
          t.set(targetUserRef, {
            clinicId,
            role: 'doctor',
            updatedAt: FieldValue.serverTimestamp()
          }, { merge: true });
        });
      } catch (err: unknown) {
        if (err instanceof Error && err.message === 'AlreadyAssigned') {
          return withSecurityHeaders(NextResponse.json({ error: 'AlreadyAssigned', message: 'This doctor already belongs to a clinic' }, { status: 400 }));
        }
        throw err;
      }

      return withSecurityHeaders(NextResponse.json({ success: true, message: 'Doctor added successfully' }));
    }

    return withSecurityHeaders(NextResponse.json({ error: 'InvalidAction', message: 'Action not supported' }, { status: 400 }));
  } catch (err: unknown) {
    console.error('Clinic Manage API Error:', err);
    return withSecurityHeaders(NextResponse.json({ error: 'InternalError', message: 'An unexpected error occurred.' }, { status: 500 }));
  }
}

export async function OPTIONS() {
  const { handleCorsPreflight } = await import('@/lib/security-headers');
  return handleCorsPreflight();
}
