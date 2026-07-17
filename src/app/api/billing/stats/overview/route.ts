import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { validateOrigin } from '@/lib/api-utils';
import { withSecurityHeaders } from '@/lib/security-headers';

export async function GET(request: NextRequest) {
  try {
    if (!validateOrigin(request)) {
      return withSecurityHeaders(
        NextResponse.json({ error: 'Forbidden', message: 'Invalid origin' }, { status: 403 })
      );
    }

    const authHeader = request.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return withSecurityHeaders(
        NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      );
    }
    const idToken = authHeader.split('Bearer ')[1];

    let uid: string;
    try {
      const decodedToken = await adminAuth.verifyIdToken(idToken);
      uid = decodedToken.uid;
    } catch {
      return withSecurityHeaders(
        NextResponse.json({ error: 'Invalid token' }, { status: 401 })
      );
    }

    const userDoc = await adminDb.collection('users').doc(uid).get();
    if (!userDoc.exists) {
      return withSecurityHeaders(
        NextResponse.json({
          totalAnalyses: 0,
          totalShares: 0,
          daysActive: 0,
          creditsEarned: 0,
          currentStreak: 0,
        })
      );
    }

    const userData = userDoc.data()!;
    const clinicId = userData.clinicId as string | undefined;
    const currentStreak = (userData.dailyStreak as number) || 0;
    const lastActiveDate = userData.lastActiveDate as string | undefined;

    let daysActive = 0;
    if (currentStreak > 0 && lastActiveDate) {
      const lastActive = new Date(lastActiveDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      lastActive.setHours(0, 0, 0, 0);
      const diffDays = Math.floor((today.getTime() - lastActive.getTime()) / (1000 * 60 * 60 * 24));
      daysActive = currentStreak + diffDays;
    } else if (lastActiveDate) {
      const lastActive = new Date(lastActiveDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      lastActive.setHours(0, 0, 0, 0);
      daysActive = Math.floor((today.getTime() - lastActive.getTime()) / (1000 * 60 * 60 * 24));
    }

    let totalAnalyses = 0;
    let auditCreditsEarned = 0;

    if (clinicId) {
      const auditCountSnapshot = await adminDb
        .collection('clinics')
        .doc(clinicId)
        .collection('audit_logs')
        .where('userId', '==', uid)
        .count()
        .get();
      totalAnalyses = auditCountSnapshot.data().count;

      const auditDocsSnapshot = await adminDb
        .collection('clinics')
        .doc(clinicId)
        .collection('audit_logs')
        .where('userId', '==', uid)
        .get();
      for (const doc of auditDocsSnapshot.docs) {
        auditCreditsEarned += (doc.data().creditCost as number) || 0;
      }
    }

    const shareCountSnapshot = await adminDb
      .collection('shares')
      .where('uid', '==', uid)
      .count()
      .get();
    const totalShares = shareCountSnapshot.data().count;

    let shareCreditsEarned = 0;
    const shareDocsSnapshot = await adminDb
      .collection('shares')
      .where('uid', '==', uid)
      .get();
    for (const doc of shareDocsSnapshot.docs) {
      shareCreditsEarned += (doc.data().creditsAwarded as number) || 0;
    }

    const creditsEarned = auditCreditsEarned + shareCreditsEarned;

    return withSecurityHeaders(
      NextResponse.json({
        totalAnalyses,
        totalShares,
        daysActive,
        creditsEarned,
        currentStreak,
      })
    );
  } catch (error) {
    console.error('Billing stats overview error:', error);
    return withSecurityHeaders(
      NextResponse.json({ error: 'InternalError' }, { status: 500 })
    );
  }
}
