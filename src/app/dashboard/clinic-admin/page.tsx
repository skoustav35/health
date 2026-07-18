'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '@/store/auth-store';
import { useCreditStore } from '@/store/credit-store';
import { auth, db } from '@/lib/firebase';
import { collection, query, orderBy, onSnapshot, doc } from 'firebase/firestore';
import { AuditLogEntry } from '@/types';
import { formatTimestamp } from '@/lib/timestamps';
import { safeRedirect } from '@/lib/url-validation';

export default function ClinicAdminDashboard() {
  const { dbUser, loading } = useAuthStore();
  const { credits } = useCreditStore();
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [doctors, setDoctors] = useState<string[]>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [inviteStatus, setInviteStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!dbUser || dbUser.role !== 'owner' || !dbUser.clinicId) {
      return;
    }

    const clinicId = dbUser.clinicId;

    // Listen to Clinic doc for authorizedDoctors
    const clinicRef = doc(db, 'clinics', clinicId);
    const unsubClinic = onSnapshot(clinicRef, (snap) => {
      if (snap.exists()) {
        setDoctors(snap.data().authorizedDoctors || []);
      }
    });

    // Listen to Audit Logs
    const logsRef = collection(db, 'clinics', clinicId, 'audit_logs');
    const logsQuery = query(logsRef, orderBy('timestamp', 'desc'));
    
    const unsubLogs = onSnapshot(logsQuery, (snap) => {
      const logs: AuditLogEntry[] = [];
      snap.forEach(doc => {
        logs.push({ logId: doc.id, ...doc.data() } as AuditLogEntry);
      });
      setAuditLogs(logs);
      setIsLoading(false);
    });

    return () => {
      unsubClinic();
      unsubLogs();
    };
  }, [dbUser?.role, dbUser?.clinicId]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail || !dbUser?.clinicId) return;
    setInviteStatus(null);

    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Not authenticated');

      const response = await fetch('/api/clinic/manage', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: 'ADD_DOCTOR', doctorEmail: inviteEmail.trim() }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to invite doctor.');
      }

      const invitedAddress = inviteEmail.trim();
      setInviteEmail('');
      setInviteStatus({ type: 'success', text: `Doctor ${invitedAddress} has been linked to this clinic.` });
    } catch (err) {
      console.error(err);
      setInviteStatus({ type: 'error', text: err instanceof Error ? err.message : 'Failed to invite doctor.' });
    }
  };

  const handleStripeCheckout = async () => {
    if (!dbUser?.clinicId) return;
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Not authenticated');

      const response = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ packId: 'corporate' })
      });
      const data = await response.json();
      if (data.url) {
        safeRedirect(data.url);
      }
    } catch (err) {
      console.error('Checkout failed', err);
    }
  };

  if (loading) return <div className="p-8 text-center text-white/50">Loading...</div>;
  if (dbUser?.role !== 'owner') return <div className="p-8 text-center text-red-400">Unauthorized. Owner access only.</div>;

  return (
    <div className="text-white p-4 sm:p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
              B2B Clinic Workspace
            </h1>
            <p className="text-white/40 text-sm mt-1">Enterprise Management Dashboard</p>
          </div>
            <div className="flex items-center gap-4 glass px-6 py-3 rounded-2xl">
            <div className="text-right">
              <p className="text-[10px] text-white/40 uppercase tracking-widest">Your Credits</p>
              <p className="text-2xl font-bold tabular-nums text-cyan-400">{credits} <span className="text-sm font-normal text-white/50">CRD</span></p>
            </div>
            <button 
              onClick={handleStripeCheckout}
              className="ml-4 bg-gradient-to-r from-violet-600 to-cyan-500 hover:from-violet-500 hover:to-cyan-400 text-white font-semibold py-2 px-4 rounded-xl shadow-[0_0_15px_rgba(139,92,246,0.3)] transition-all"
            >
              Top Up
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Team Roster (Sidebar) */}
          <section className="lg:col-span-1 glass p-6 rounded-2xl flex flex-col h-[600px]">
            <h2 className="text-xl font-semibold mb-4 border-b border-white/10 pb-4">Team Roster</h2>

            {inviteStatus && (
              <div className={`mb-4 rounded-xl border px-4 py-3 text-sm ${
                inviteStatus.type === 'success'
                  ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300'
                  : 'border-red-500/20 bg-red-500/10 text-red-300'
              }`}>
                {inviteStatus.text}
              </div>
            )}
             
            <form onSubmit={handleInvite} className="flex gap-2 mb-6">
              <input 
                type="email" 
                placeholder="doctor@clinic.com" 
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm focus:border-cyan-400 outline-none transition-colors"
                required
              />
              <button type="submit" className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                Invite
              </button>
            </form>

            <div className="flex-1 overflow-y-auto pr-2 space-y-3 scrollbar-thin">
              {doctors.map(uid => (
                <div key={uid} className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.02] border border-white/[0.05]">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-gray-700 to-gray-900 flex items-center justify-center text-xs font-bold border border-white/10">
                    Dr
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{uid === dbUser.uid ? 'You (Owner)' : uid}</p>
                    <p className="text-xs text-white/40">Active Member</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Audit Ledger (Main Content) */}
          <section className="lg:col-span-2 glass p-6 rounded-2xl flex flex-col h-[600px]">
             <h2 className="text-xl font-semibold mb-4 border-b border-white/10 pb-4">Audit Ledger</h2>
             
             {isLoading ? (
               <div className="flex-1 flex items-center justify-center text-white/30">Syncing real-time ledger...</div>
             ) : (
               <div className="flex-1 overflow-y-auto pr-2 scrollbar-thin">
                 <table className="w-full text-left text-sm border-collapse">
                   <thead>
                     <tr className="border-b border-white/10 text-white/40">
                       <th className="py-3 font-medium px-2">Timestamp</th>
                       <th className="py-3 font-medium px-2">Doctor ID</th>
                       <th className="py-3 font-medium px-2">Operation</th>
                       <th className="py-3 font-medium text-right px-2">Cost</th>
                     </tr>
                   </thead>
                   <tbody>
                     <AnimatePresence>
                       {auditLogs.map((log) => (
                         <motion.tr 
                           key={log.logId}
                           initial={{ opacity: 0, y: 10 }}
                           animate={{ opacity: 1, y: 0 }}
                            className="border-b border-white/[0.02] hover:bg-white/[0.02] transition-colors"
                          >
                            <td className="py-3 px-2 text-white/60">
                              {formatTimestamp(log.timestamp)}
                            </td>
                           <td className="py-3 px-2 font-mono text-xs text-violet-300">{log.doctorId.substring(0, 8)}...</td>
                           <td className="py-3 px-2">
                             <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-white/5 border border-white/10">
                               {log.reportType}
                             </span>
                           </td>
                           <td className="py-3 px-2 text-right font-semibold text-cyan-400">-{log.creditCost}</td>
                         </motion.tr>
                       ))}
                     </AnimatePresence>
                     {auditLogs.length === 0 && (
                       <tr>
                         <td colSpan={4} className="py-12 text-center text-white/30">No audit logs found.</td>
                       </tr>
                     )}
                   </tbody>
                 </table>
               </div>
             )}
          </section>
        </div>
      </div>
    </div>
  );
}
