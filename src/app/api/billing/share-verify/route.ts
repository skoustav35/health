import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb, adminRtdb } from '@/lib/firebase-admin';
import { addCredits } from '@/lib/credits';
import { validateOrigin } from '@/lib/api-utils';
import { withSecurityHeaders } from '@/lib/security-headers';

const MAX_SHARE_REWARDS_PER_DAY = 3;
const SHARE_REWARD_CREDITS = 1;

interface ShareRewardCounter {
  count?: number;
  rewardedReports?: Record<string, number>;
  lastRewardAt?: number;
}

function safeRtdbKey(value: string): string {
  return value.replace(/[\.\#\$\/\[\]]/g, '_');
}

export async function POST(request: NextRequest) {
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

    const body = await request.json().catch(() => ({}));
    const reportId = typeof body.reportId === 'string' ? body.reportId : '';
    const method = typeof body.method === 'string' ? body.method : 'unknown';

    if (!reportId || reportId.length > 128) {
      return withSecurityHeaders(NextResponse.json({ error: 'Missing reportId' }, { status: 400 }));
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const safeUid = safeRtdbKey(uid);
    const safeReportId = safeRtdbKey(reportId);
    const dailyShareRef = adminRtdb.ref(`share_rewards/${safeUid}/${todayStr}`);

    const capResult = await dailyShareRef.transaction((current: unknown) => {
      const currentData = (typeof current === 'object' && current !== null ? current : {}) as ShareRewardCounter;
      const count = typeof currentData.count === 'number' ? currentData.count : 0;
      const rewardedReports = typeof currentData.rewardedReports === 'object' && currentData.rewardedReports !== null
        ? currentData.rewardedReports
        : {};

      if (rewardedReports[safeReportId]) {
        return undefined;
      }

      if (count >= MAX_SHARE_REWARDS_PER_DAY) {
        return undefined;
      }

      return {
        ...currentData,
        count: count + 1,
        lastRewardAt: Date.now(),
        rewardedReports: {
          ...rewardedReports,
          [safeReportId]: Date.now(),
        },
      };
    });

    const value = (capResult.snapshot.val() || {}) as ShareRewardCounter;
    const sharesToday = typeof value.count === 'number' ? value.count : 0;
    const alreadyRewarded = Boolean(value.rewardedReports?.[safeReportId]);
    const rewarded = capResult.committed || alreadyRewarded;

    if (!capResult.committed) {
      await adminDb.collection('shares').add({
        reportId,
        uid,
        method,
        timestamp: new Date().toISOString(),
        rewarded: false,
        reason: alreadyRewarded ? 'report_already_rewarded_today' : 'daily_cap_reached',
      });

      return withSecurityHeaders(NextResponse.json({
        success: true,
        rewarded: false,
        message: alreadyRewarded
          ? 'Share recorded. This report already earned a share reward today.'
          : `Share recorded. You have reached the ${MAX_SHARE_REWARDS_PER_DAY} daily reward limit.`,
        sharesToday,
        maxShares: MAX_SHARE_REWARDS_PER_DAY,
      }));
    }

    const rewardTxId = `share_${uid}_${todayStr}_${reportId}`;
    const creditResult = await addCredits(uid, SHARE_REWARD_CREDITS, rewardTxId);

    await adminDb.collection('shares').add({
      reportId,
      uid,
      method,
      timestamp: new Date().toISOString(),
      rewarded,
      creditsAwarded: creditResult.success ? SHARE_REWARD_CREDITS : 0,
      rewardTxId,
    });

    if (!creditResult.success) {
      return withSecurityHeaders(NextResponse.json({
        success: true,
        rewarded: false,
        message: 'Share recorded but reward could not be credited. Please try again later.',
        sharesToday,
        maxShares: MAX_SHARE_REWARDS_PER_DAY,
      }));
    }

    return withSecurityHeaders(NextResponse.json({
      success: true,
      rewarded: true,
      creditsAwarded: SHARE_REWARD_CREDITS,
      newBalance: creditResult.balance,
      sharesToday,
      maxShares: MAX_SHARE_REWARDS_PER_DAY,
      message: `+${SHARE_REWARD_CREDITS} credit earned. ${Math.max(MAX_SHARE_REWARDS_PER_DAY - sharesToday, 0)} rewards left today.`,
    }));
  } catch (error) {
    console.error('Share verify error:', error);
    return withSecurityHeaders(NextResponse.json({ error: 'Internal error' }, { status: 500 }));
  }
}
