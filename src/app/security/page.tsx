'use client';

import React from 'react';
import { motion } from 'framer-motion';

export default function SecurityPage() {
  return (
    <div className="min-h-screen bg-[#0a0e1a] text-white">
      <header className="py-12 text-center border-b border-white/10 bg-gradient-to-b from-[#13192b] to-[#0a0e1a]">
        <div className="max-w-4xl mx-auto px-6">
          <h1 className="text-4xl md:text-5xl font-extrabold bg-gradient-to-r from-cyan-400 via-violet-400 to-rose-400 bg-clip-text text-transparent mb-4">
            Trust & Security Center
          </h1>
          <p className="text-lg text-white/60">
            Enterprise-grade security, data residency, and privacy controls for modern clinics.
          </p>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-16 space-y-16">
        <section>
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
            <span className="text-cyan-400">🛡️</span> Data Residency & Compliance
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="p-6 rounded-3xl border border-white/10 bg-white/[0.02]">
              <h3 className="font-bold mb-2">HIPAA Ready</h3>
              <p className="text-sm text-white/60">All protected health information (PHI) is encrypted at rest and in transit using industry-standard protocols.</p>
            </div>
            <div className="p-6 rounded-3xl border border-white/10 bg-white/[0.02]">
              <h3 className="font-bold mb-2">Data Localization</h3>
              <p className="text-sm text-white/60">Data is hosted on secure regional servers to ensure compliance with local medical data regulations.</p>
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
            <span className="text-violet-400">🔒</span> End-to-End Security
          </h2>
          <div className="space-y-4 text-white/70 text-sm leading-relaxed">
            <div className="p-6 rounded-2xl border border-white/5 bg-white/5 flex gap-4 items-start">
              <div className="p-2 rounded-lg bg-violet-500/20 text-violet-400">1</div>
              <div>
                <h4 className="font-bold text-white mb-1">In-Transit Encryption</h4>
                <p>TLS 1.3 is enforced on all connections between your browser and our API servers.</p>
              </div>
            </div>
            <div className="p-6 rounded-2xl border border-white/5 bg-white/5 flex gap-4 items-start">
              <div className="p-2 rounded-lg bg-violet-500/20 text-violet-400">2</div>
              <div>
                <h4 className="font-bold text-white mb-1">At-Rest Encryption</h4>
                <p>Database instances utilize AES-256 block-level encryption for all stored clinical reports and models.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="p-8 rounded-3xl border border-cyan-500/20 bg-cyan-500/5 text-center">
          <h2 className="text-xl font-bold mb-3 text-cyan-300">Need a DPA for your clinic?</h2>
          <p className="text-sm text-white/60 mb-6 max-w-xl mx-auto">
            We offer Data Processing Agreements (DPA) and BAA options for enterprise and clinic accounts. Reach out to our legal team to execute a contract.
          </p>
          <button className="px-6 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-cyan-950 font-bold transition-colors">
            Contact Security Team
          </button>
        </section>
      </main>
    </div>
  );
}
