'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuthStore } from '@/store/auth-store';
import { UnifiedReportDocument } from '@/types';
import { toPercent } from '@/lib/normalize-report';

type DashboardStats = {
  totalReports: number;
  topDx: string;
  avgConfidence: number;
  diagnosticReports: number;
  clinicVisits: number;
  urgentFollowUps: number;
  totalReferrals: number;
  reportsThisMonth: number;
  commonFindings: Array<{ label: string; count: number }>;
};

const initialStats: DashboardStats = {
  totalReports: 0,
  topDx: 'None',
  avgConfidence: 0,
  diagnosticReports: 0,
  clinicVisits: 0,
  urgentFollowUps: 0,
  totalReferrals: 0,
  reportsThisMonth: 0,
  commonFindings: [],
};

function getTimestampMillis(value: unknown) {
  if (!value || typeof value !== 'object') {
    return null;
  }

  if ('toMillis' in value && typeof value.toMillis === 'function') {
    return value.toMillis() as number;
  }

  if ('seconds' in value && typeof value.seconds === 'number') {
    return value.seconds * 1_000;
  }

  return null;
}

export default function AnalyticsDashboard() {
  const { user, dbUser } = useAuthStore();
  const [stats, setStats] = useState<DashboardStats>(initialStats);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchAnalytics() {
      if (!user?.uid || !dbUser?.clinicId) {
        setStats(initialStats);
        setIsLoading(false);
        return;
      }
      
      let reports: Partial<UnifiedReportDocument>[] = [];

      try {
        // Try Firestore client SDK first
        try {
          const q = query(
            collection(db, 'reports'),
            where('clinicId', '==', dbUser.clinicId)
          );
          const snapshot = await getDocs(q);
          snapshot.forEach(doc => {
            reports.push(doc.data() as Partial<UnifiedReportDocument>);
          });
        } catch (fsError) {
          // Fall back to Admin API if Firestore client SDK is blocked
          console.warn('Firestore client blocked, falling back to API:', fsError);
          const token = await user.getIdToken();
          const res = await fetch(`/api/reports?clinicId=${dbUser.clinicId}&limit=100`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) {
            const data = await res.json();
            reports = data.reports as Partial<UnifiedReportDocument>[];
          }
        }
        
        let total = 0;
        const dxCounts: Record<string, number> = {};
        let totalConf = 0;
        let confidenceSamples = 0;
        let diagnosticReports = 0;
        let clinicVisits = 0;
        let urgentFollowUps = 0;
        let totalReferrals = 0;
        let reportsThisMonth = 0;
        const monthAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
        
        for (const data of reports) {
          total++;
          const createdAt = getTimestampMillis(data.timestamp);
          if (createdAt && createdAt >= monthAgo) {
            reportsThisMonth++;
          }

          if (data.reportType === 'LAB_DIAGNOSTIC' && data.diagnosticData) {
            diagnosticReports++;
            const dx = data.diagnosticData.currentDiagnoses?.[0];
            if (dx) {
              dxCounts[dx.condition] = (dxCounts[dx.condition] || 0) + 1;
              totalConf += toPercent(dx.confidenceScore);
              confidenceSamples++;
            }

            urgentFollowUps += (data.diagnosticData.essentialNeededScans ?? []).filter(
              (scan) => scan.urgency === 'High',
            ).length;
          }

          if (data.reportType === 'CLINIC_VISIT' && data.clinicData) {
            clinicVisits++;
            const dx = data.clinicData.clinicalAssessment?.suspectedPrimaryEtiology;
            if (dx) {
              dxCounts[dx] = (dxCounts[dx] || 0) + 1;
              totalConf += toPercent(data.clinicData.clinicalAssessment?.globalConfidenceScore);
              confidenceSamples++;
            }

            urgentFollowUps += (data.clinicData.diagnosticRequirements ?? []).filter(
              (requirement) => requirement.urgency === 'Immediate' || requirement.urgency === 'High',
            ).length;
            totalReferrals += (data.clinicData.specialistReferrals ?? []).length;
          }
        }

        let topDx = 'None';
        let maxCount = 0;
        for (const [dx, count] of Object.entries(dxCounts)) {
          if (count > maxCount) {
            maxCount = count;
            topDx = dx;
          }
        }

        const commonFindings = Object.entries(dxCounts)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5)
          .map(([label, count]) => ({ label, count }));

        setStats({
          totalReports: total,
          topDx,
          avgConfidence: confidenceSamples > 0 ? Math.round(totalConf / confidenceSamples) : 0,
          diagnosticReports,
          clinicVisits,
          urgentFollowUps,
          totalReferrals,
          reportsThisMonth,
          commonFindings,
        });
      } catch (e) {
        console.error('Error fetching analytics', e);
      } finally {
        setIsLoading(false);
      }
    }
    
    fetchAnalytics();
  }, [user, dbUser]);

  const workflowMix = stats.totalReports > 0
    ? [
        {
          label: 'Diagnostic lab',
          value: Math.round((stats.diagnosticReports / stats.totalReports) * 100),
          accent: 'bg-cyan-400',
        },
        {
          label: 'Clinic intake',
          value: Math.round((stats.clinicVisits / stats.totalReports) * 100),
          accent: 'bg-violet-400',
        },
      ]
    : [];

  const adoptionMessage = stats.totalReports >= 75
    ? 'High adoption: your clinic is using MediScan consistently enough to benchmark doctor workflows.'
    : stats.totalReports >= 25
      ? 'Healthy adoption: enough cases are flowing in to start comparing findings and follow-up burden.'
      : 'Early adoption: keep routing more cases through the workflow to unlock stronger clinic-level patterns.';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-bold bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">Clinic Analytics</h2>
        <p className="text-white/60 text-sm">Operational insight from your clinic&apos;s diagnostic, intake, and follow-up workload.</p>
      </div>

      {isLoading ? (
        <div className="flex h-32 items-center justify-center rounded-2xl border border-white/5 bg-white/[0.02]">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-cyan-500/30 border-t-cyan-400" />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <motion.div 
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="p-6 rounded-2xl glass-card border border-cyan-500/20 bg-gradient-to-br from-cyan-500/10 to-transparent relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 rounded-full blur-3xl" />
            <h3 className="text-sm font-medium text-cyan-300/80 mb-2 uppercase tracking-wider">Total AI Reports</h3>
            <div className="text-4xl font-bold text-white">{stats.totalReports}</div>
            <p className="mt-3 text-xs text-white/45">{stats.reportsThisMonth} generated in the last 30 days</p>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="p-6 rounded-2xl glass-card border border-violet-500/20 bg-gradient-to-br from-violet-500/10 to-transparent relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-violet-500/10 rounded-full blur-3xl" />
            <h3 className="text-sm font-medium text-violet-300/80 mb-2 uppercase tracking-wider">Most Frequent Finding</h3>
            <div className="text-2xl font-bold text-white truncate" title={stats.topDx}>{stats.topDx || 'N/A'}</div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
            className="p-6 rounded-2xl glass-card border border-emerald-500/20 bg-gradient-to-br from-emerald-500/10 to-transparent relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl" />
            <h3 className="text-sm font-medium text-emerald-300/80 mb-2 uppercase tracking-wider">Avg AI Confidence</h3>
            <div className="text-4xl font-bold text-white">{stats.avgConfidence}%</div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
            className="p-6 rounded-2xl glass-card border border-amber-500/20 bg-gradient-to-br from-amber-500/10 to-transparent relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full blur-3xl" />
            <h3 className="text-sm font-medium text-amber-300/80 mb-2 uppercase tracking-wider">Urgent Follow-Ups</h3>
            <div className="text-4xl font-bold text-white">{stats.urgentFollowUps}</div>
            <p className="mt-3 text-xs text-white/45">{stats.totalReferrals} specialist referrals triggered</p>
          </motion.div>
        </div>
      )}
      
      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="p-6 rounded-2xl glass-card border border-white/10 bg-white/5">
          <h3 className="text-lg font-semibold text-white mb-5">Workflow Mix</h3>
          <div className="space-y-4">
            {workflowMix.length > 0 ? workflowMix.map((item) => (
              <div key={item.label} className="space-y-2">
                <div className="flex items-center justify-between text-sm text-white/65">
                  <span>{item.label}</span>
                  <span>{item.value}%</span>
                </div>
                <div className="h-3 rounded-full bg-white/5 overflow-hidden">
                  <div className={`h-full rounded-full ${item.accent}`} style={{ width: `${item.value}%` }} />
                </div>
              </div>
            )) : (
              <p className="text-sm text-white/45">No workflow mix yet. Generate a few reports to begin seeing usage patterns.</p>
            )}
          </div>

          <div className="mt-6 rounded-2xl border border-cyan-500/15 bg-cyan-500/[0.06] p-4">
            <div className="text-xs uppercase tracking-[0.22em] text-cyan-300/70">Adoption Signal</div>
            <p className="mt-2 text-sm leading-6 text-white/70">{adoptionMessage}</p>
          </div>
        </div>

        <div className="p-6 rounded-2xl glass-card border border-white/10 bg-white/5">
          <h3 className="text-lg font-semibold text-white mb-5">Most Common Findings</h3>
          <div className="space-y-3">
            {stats.commonFindings.length > 0 ? stats.commonFindings.map((finding, index) => (
              <div key={finding.label} className="flex items-center justify-between rounded-xl border border-white/8 bg-black/20 px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/5 text-xs font-bold text-cyan-300">
                    {index + 1}
                  </div>
                  <span className="text-sm text-white/80">{finding.label}</span>
                </div>
                <span className="text-sm font-semibold text-white/55">{finding.count} cases</span>
              </div>
            )) : (
              <p className="text-sm text-white/45">Common findings will appear here after the first completed reports.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
