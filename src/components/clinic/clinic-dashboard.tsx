'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '@/store/auth-store';
import { auth, db } from '@/lib/firebase';
import { doc, onSnapshot } from 'firebase/firestore';
import { staggerContainer, staggerItem } from '@/lib/animations';

export function ClinicDashboard() {
  const { dbUser, refreshDbUser } = useAuthStore();
  const [clinicName, setClinicName] = useState('');
  const [doctorEmail, setDoctorEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'error' | 'success' } | null>(null);
  const [teamUids, setTeamUids] = useState<string[]>([]);

  const hasClinic = !!dbUser?.clinicId;
  const isOwner = dbUser?.role === 'owner';

  // Live-subscribe to the clinic document so the team roster updates the
  // instant a doctor is added (or removed) — no manual refresh needed.
  useEffect(() => {
    const clinicId = dbUser?.clinicId;
    if (!clinicId) return;

    const unsub = onSnapshot(
      doc(db, 'clinics', clinicId),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setTeamUids(Array.isArray(data.authorizedDoctors) ? data.authorizedDoctors : []);
        }
      },
      (err) => console.error('Clinic snapshot error:', err)
    );
    return unsub;
  }, [dbUser?.clinicId]);

  const handleCreateClinic = async () => {
    if (!clinicName.trim() || isSubmitting) return;
    setIsSubmitting(true);
    setMessage(null);

    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Not authenticated');
      const res = await fetch('/api/clinic/manage', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ action: 'CREATE', clinicName })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to create clinic');

      // Re-read the authoritative user doc so the UI (and auth-guard gates)
      // reflect the new clinicId immediately. The live clinic subscription
      // above will populate the roster on its own.
      await refreshDbUser();

      setMessage({ text: 'Clinic created successfully!', type: 'success' });
      setClinicName('');
    } catch (err) {
      setMessage({ text: err instanceof Error ? err.message : 'Error', type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddDoctor = async () => {
    if (!doctorEmail.trim() || isSubmitting) return;
    setIsSubmitting(true);
    setMessage(null);

    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Not authenticated');
      const res = await fetch('/api/clinic/manage', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ action: 'ADD_DOCTOR', doctorEmail })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to add doctor');

      setMessage({ text: `Doctor ${doctorEmail.trim()} linked to this clinic.`, type: 'success' });
      setDoctorEmail('');
    } catch (err) {
      setMessage({ text: err instanceof Error ? err.message : 'Error', type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <motion.div
      className="space-y-8"
      variants={staggerContainer}
      initial="initial"
      animate="animate"
    >
      <motion.div variants={staggerItem}>
        <h2 className="text-2xl font-bold bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
          Clinic Administration
        </h2>
        <p className="text-sm text-white/40 mt-1">
          Manage your clinical practice, team members, and enterprise integrations
        </p>
      </motion.div>

      <AnimatePresence>
        {message && (
          <motion.div
            className={`rounded-xl border px-5 py-3 text-sm backdrop-blur-sm ${
              message.type === 'success' 
                ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400' 
                : 'border-red-500/20 bg-red-500/10 text-red-400'
            }`}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            {message.text}
          </motion.div>
        )}
      </AnimatePresence>

      {!hasClinic ? (
        <motion.div
          className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-6 backdrop-blur-sm max-w-lg"
          variants={staggerItem}
        >
          <div className="flex items-center gap-2 mb-4">
            <span className="text-xl">🏢</span>
            <h3 className="text-lg font-medium text-white/90">Create a Virtual Clinic</h3>
          </div>
          <p className="text-sm text-white/50 mb-6">
            Establishing a clinic unlocks AI clinical intakes, secure audit logs, and allows you to invite other practitioners to join your practice.
          </p>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-white/60 mb-1.5 uppercase tracking-wider">Clinic Name</label>
              <input
                type="text"
                value={clinicName}
                onChange={e => setClinicName(e.target.value)}
                placeholder="e.g. Apex Medical Partners"
                className="w-full rounded-lg border border-white/[0.08] bg-white/[0.05] px-4 py-3 text-sm text-white placeholder-white/20 outline-none focus:border-cyan-500/50 focus:bg-white/[0.08] transition-all"
              />
            </div>
            <button
              onClick={handleCreateClinic}
              disabled={isSubmitting || !clinicName.trim()}
              className="w-full rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 py-3 text-sm font-bold text-white transition-all hover:shadow-[0_0_20px_rgba(34,211,238,0.3)] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Initializing...' : 'Establish Clinic'}
            </button>
          </div>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <motion.div
            className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-6 backdrop-blur-sm"
            variants={staggerItem}
          >
            <div className="flex items-center gap-2 mb-4">
              <span className="text-xl">🛡️</span>
              <h3 className="text-lg font-medium text-white/90">Clinic Status</h3>
            </div>
            
            <div className="space-y-4">
              <div className="flex flex-col">
                <span className="text-xs text-white/40 uppercase tracking-wider mb-1">Clinic ID</span>
                <span className="text-sm font-mono text-cyan-400 bg-cyan-950/30 px-3 py-1.5 rounded-md border border-cyan-500/20 break-all">
                  {dbUser.clinicId}
                </span>
              </div>
              
              <div className="flex flex-col">
                <span className="text-xs text-white/40 uppercase tracking-wider mb-1">Your Role</span>
                <span className="text-sm text-white/80 capitalize flex items-center gap-2">
                  {isOwner ? '👑 Owner' : '🩺 Doctor'}
                </span>
              </div>

              <div className="flex flex-col">
                <span className="text-xs text-white/40 uppercase tracking-wider mb-2">
                  Team Roster ({teamUids.length} {teamUids.length === 1 ? 'member' : 'members'})
                </span>
                <div className="space-y-2">
                  {teamUids.map((memberUid) => (
                    <div
                      key={memberUid}
                      className="flex items-center gap-3 rounded-lg border border-white/[0.05] bg-white/[0.02] px-3 py-2"
                    >
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500/30 to-violet-500/30 text-[10px] font-bold text-white/80">
                        {memberUid === dbUser.uid ? '👑' : '🩺'}
                      </div>
                      <span className="text-xs text-white/70 truncate">
                        {memberUid === dbUser.uid ? 'You (Owner)' : `Doctor ${memberUid.slice(0, 8)}…`}
                      </span>
                    </div>
                  ))}
                  {teamUids.length === 0 && (
                    <p className="text-xs text-white/30">Loading team members…</p>
                  )}
                </div>
              </div>
            </div>
          </motion.div>

          {isOwner && (
            <motion.div
              className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-6 backdrop-blur-sm"
              variants={staggerItem}
            >
              <div className="flex items-center gap-2 mb-4">
                <span className="text-xl">👨‍⚕️</span>
                <h3 className="text-lg font-medium text-white/90">Invite Practitioners</h3>
              </div>
              <p className="text-sm text-white/50 mb-5">
                Invite registered doctors to join your clinic. They must sign up for an account before they can be added.
              </p>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-white/60 mb-1.5 uppercase tracking-wider">Doctor&apos;s Email</label>
                  <input
                    type="email"
                    value={doctorEmail}
                    onChange={e => setDoctorEmail(e.target.value)}
                    placeholder="doctor@example.com"
                    className="w-full rounded-lg border border-white/[0.08] bg-white/[0.05] px-4 py-3 text-sm text-white placeholder-white/20 outline-none focus:border-violet-500/50 focus:bg-white/[0.08] transition-all"
                  />
                </div>
                <button
                  onClick={handleAddDoctor}
                  disabled={isSubmitting || !doctorEmail.trim()}
                  className="w-full rounded-lg bg-gradient-to-r from-violet-600 to-fuchsia-600 py-3 text-sm font-bold text-white transition-all hover:shadow-[0_0_20px_rgba(139,92,246,0.3)] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? 'Processing...' : 'Authorize Doctor'}
                </button>
              </div>
            </motion.div>
          )}

          <motion.div
            className="col-span-1 md:col-span-2 rounded-xl border border-white/[0.08] bg-white/[0.03] p-6 backdrop-blur-sm"
            variants={staggerItem}
          >
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xl">🏥</span>
              <h3 className="text-lg font-medium text-white/90">ABHA Integration (ABDM)</h3>
              <span className="ml-auto inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                Roadmap
              </span>
            </div>
            <p className="text-sm text-white/50 mb-5 max-w-2xl">
              Link your clinic to the Ayushman Bharat Digital Mission (ABDM) to issue ABHA-compliant health records.
              Generating ABHA IDs for patients increases trust and enables seamless health data sharing.
              This integration is on the product roadmap and is not yet connected to the live ABDM sandbox.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10">
                <div>
                  <div className="text-sm font-medium text-white/80">Facility Registry (HFR)</div>
                  <div className="text-xs text-white/40 mt-1">Status: Not Linked</div>
                </div>
                <button
                  type="button"
                  disabled
                  className="cursor-not-allowed px-4 py-2 text-xs font-bold text-white/30 bg-white/[0.03] rounded-lg border border-white/10"
                >
                  Coming Soon
                </button>
              </div>
              <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10">
                <div>
                  <div className="text-sm font-medium text-white/80">Professional Registry (HPR)</div>
                  <div className="text-xs text-white/40 mt-1">Status: Not Linked</div>
                </div>
                <button
                  type="button"
                  disabled
                  className="cursor-not-allowed px-4 py-2 text-xs font-bold text-white/30 bg-white/[0.03] rounded-lg border border-white/10"
                >
                  Coming Soon
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
}
