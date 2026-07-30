import { notFound } from 'next/navigation';
import { Suspense } from 'react';

export default async function PatientSharePage(props: { params: Promise<{ token: string }> }) {
  const params = await props.params;
  const token = params.token;
  
  if (!token) return notFound();

  return (
    <div className="min-h-screen bg-[#0a0e1a] text-white flex flex-col p-6 sm:p-10 font-sans">
      <div className="max-w-2xl mx-auto w-full flex-1 flex flex-col">
        <header className="text-center mb-10">
          <div className="w-16 h-16 bg-gradient-to-br from-cyan-500 to-violet-600 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl shadow-xl">
            M
          </div>
          <h1 className="text-2xl font-bold">Your Health Summary</h1>
          <p className="text-sm text-white/50 mt-1">Provided by your trusted clinician</p>
        </header>

        <main className="flex-1 space-y-6">
          <div className="bg-white/[0.03] border border-white/10 rounded-3xl p-6">
            <h2 className="text-sm uppercase tracking-widest text-cyan-400 font-bold mb-4">Diagnosis summary</h2>
            <p className="text-white/80 leading-relaxed text-sm">
              Your recent clinical assessment suggests symptoms consistent with general fatigue or common viral patterns. Please refer to your prescribed treatment plan for recovery instructions.
            </p>
          </div>

          <div className="bg-white/[0.03] border border-white/10 rounded-3xl p-6">
            <h2 className="text-sm uppercase tracking-widest text-violet-400 font-bold mb-4">Next Steps & Medications</h2>
            <ul className="space-y-3 text-sm text-white/80">
              <li className="flex gap-3">
                <span className="text-violet-400">💊</span>
                <span>Take prescribed medications exactly as directed by your doctor.</span>
              </li>
              <li className="flex gap-3">
                <span className="text-violet-400">💧</span>
                <span>Stay hydrated and ensure adequate rest.</span>
              </li>
              <li className="flex gap-3">
                <span className="text-violet-400">📅</span>
                <span>Schedule a follow-up appointment if symptoms do not improve within 3-5 days.</span>
              </li>
            </ul>
          </div>
        </main>

        <footer className="mt-12 text-center">
          <button className="w-full sm:w-auto px-8 py-3 bg-gradient-to-r from-cyan-500 to-violet-500 rounded-full text-white font-bold shadow-xl hover:scale-105 transition-transform">
            Book Follow-up Appointment
          </button>
          <div className="mt-6 flex flex-col items-center gap-2">
            <p className="text-xs text-white/40">Powered by MediScan AI — Supporting modern clinicians.</p>
            <div className="flex gap-4 text-xs text-white/30">
              <a href="/privacy" className="hover:text-white/60 transition-colors">Privacy</a>
              <a href="/terms" className="hover:text-white/60 transition-colors">Terms</a>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
