import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { rateLimitByUser, validateOrigin } from '@/lib/api-utils';
import { withSecurityHeaders } from '@/lib/security-headers';
import { TransactionItem } from '@/types';

function toISO(ts: unknown): string {
  if (!ts) return new Date().toISOString();
  if (typeof ts === 'object' && ts !== null && typeof (ts as { toDate?: () => Date }).toDate === 'function') {
    return (ts as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof ts === 'string') return ts;
  if (typeof ts === 'number') return new Date(ts).toISOString();
  return new Date().toISOString();
}

export async function GET(request: NextRequest) {
  try {
    if (!validateOrigin(request)) {
      return withSecurityHeaders(NextResponse.json({ error: 'Forbidden', message: 'Invalid origin' }, { status: 403 }));
    }

    const authHeader = request.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return withSecurityHeaders(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }));
    }

    let uid: string;
    try {
      const decodedToken = await adminAuth.verifyIdToken(authHeader.split('Bearer ')[1]);
      uid = decodedToken.uid;
    } catch {
      return withSecurityHeaders(NextResponse.json({ error: 'Invalid token' }, { status: 401 }));
    }

    const rateLimitResponse = await rateLimitByUser(uid, 'billing-transactions', 30);
    if (rateLimitResponse) return rateLimitResponse;

    const userDoc = await adminDb.collection('users').doc(uid).get();
    const clinicId = userDoc.data()?.clinicId;
    const transactions: TransactionItem[] = [];

    // Fetch audit logs from clinic
    // NOTE: Requires Firestore composite index on audit_logs:
    //   Collection: clinics/{clinicId}/audit_logs  Fields: timestamp DESC
    // Create at: https://console.firebase.google.com → Firestore → Indexes
    if (clinicId) {
      const auditSnapshot = await adminDb
        .collection('clinics')
        .doc(clinicId)
        .collection('audit_logs')
        .orderBy('timestamp', 'desc')
        .limit(50)
        .get();

      for (const doc of auditSnapshot.docs) {
        const data = doc.data();
        transactions.push({
          id: doc.id,
          date: toISO(data.timestamp),
          desc: `AI ${data.reportType || 'Analysis'}`,
          amount: -(data.creditCost || 1),
          type: 'usage',
        });
      }
    }

    // Fetch share rewards
    // NOTE: Requires Firestore composite index on shares:
    //   Collection: shares  Fields: uid ASC, timestamp DESC
    const shareSnapshot = await adminDb
      .collection('shares')
      .where('uid', '==', uid)
      .orderBy('timestamp', 'desc')
      .limit(20)
      .get();

    for (const doc of shareSnapshot.docs) {
      const data = doc.data();
      if (data.rewarded && (data.creditsAwarded || 0) > 0) {
        transactions.push({
          id: doc.id,
          date: toISO(data.timestamp),
          desc: 'Share Reward',
          amount: data.creditsAwarded || 2,
          type: 'bonus',
        });
      }
    }

    // Sort by date descending, deduplicate by id
    const seen = new Set<string>();
    const unique = transactions
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .filter((t) => {
        if (seen.has(t.id)) return false;
        seen.add(t.id);
        return true;
      })
      .slice(0, 50);

    return withSecurityHeaders(NextResponse.json({ success: true, transactions: unique }));
  } catch (error) {
    console.error('Transactions API error:', error);
    return withSecurityHeaders(NextResponse.json({ error: 'InternalError' }, { status: 500 }));
  }
}
