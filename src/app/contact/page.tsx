'use client';

import { useState } from 'react';
import { SceneWrapper } from '@/components/landing/scene/SceneWrapper';
import { Navbar } from '@/components/landing/navbar';
import { motion } from 'framer-motion';
import Link from 'next/link';

export default function ContactPage() {
  const [formState, setFormState] = useState({ name: '', email: '', message: '' });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const subject = encodeURIComponent(`MediScan AI Contact: ${formState.name}`);
    const body = encodeURIComponent(`Name: ${formState.name}\nEmail: ${formState.email}\n\nMessage:\n${formState.message}`);
    window.open(`mailto:skoustav35@gmail.com?subject=${subject}&body=${body}`, '_self');
    setSubmitted(true);
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-transparent selection:bg-cyan-500/30">
      <SceneWrapper />
      <Navbar />

      <div className="relative z-10 mx-auto max-w-3xl px-4 py-32 sm:px-6">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold md:text-6xl mb-4">
            Get in <span className="bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">Touch</span>
          </h1>
          <p className="text-lg text-white/50 max-w-xl mx-auto">
            Have a question, feedback, or want to set up a clinic pilot? Reach out directly.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
          {/* Contact Form */}
          <div className="md:col-span-3">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-3xl border border-white/[0.06] bg-white/[0.03] p-8 backdrop-blur-xl"
            >
              {submitted ? (
                <div className="text-center py-12">
                  <div className="text-5xl mb-4">📬</div>
                  <h2 className="text-2xl font-bold text-white mb-2">Message Sent!</h2>
                  <p className="text-white/60">Your email client should open. We&apos;ll respond within 24 hours.</p>
                  <button onClick={() => setSubmitted(false)} className="mt-6 text-sm text-cyan-400 hover:underline">
                    Send another message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <label className="block text-xs font-bold text-white/50 uppercase tracking-wider mb-2">Name</label>
                    <input
                      type="text"
                      required
                      value={formState.name}
                      onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                      className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-white placeholder-white/30 outline-none focus:border-cyan-400/50 transition-colors"
                      placeholder="Dr. Sharma"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-white/50 uppercase tracking-wider mb-2">Email</label>
                    <input
                      type="email"
                      required
                      value={formState.email}
                      onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                      className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-white placeholder-white/30 outline-none focus:border-cyan-400/50 transition-colors"
                      placeholder="dr.sharma@clinic.com"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-white/50 uppercase tracking-wider mb-2">Message</label>
                    <textarea
                      required
                      rows={5}
                      value={formState.message}
                      onChange={(e) => setFormState({ ...formState, message: e.target.value })}
                      className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-white placeholder-white/30 outline-none focus:border-cyan-400/50 transition-colors resize-none"
                      placeholder="Tell us how we can help..."
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 py-3 font-bold text-white shadow-lg hover:shadow-cyan-500/20 transition-all hover:scale-[1.02]"
                  >
                    Send Message
                  </button>
                </form>
              )}
            </motion.div>
          </div>

          {/* Contact Info */}
          <div className="md:col-span-2 space-y-4">
            <div className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-6 backdrop-blur-xl">
              <div className="text-2xl mb-2">📧</div>
              <h3 className="font-bold text-white mb-1">Email</h3>
              <a href="mailto:skoustav35@gmail.com" className="text-sm text-cyan-400 hover:underline">skoustav35@gmail.com</a>
            </div>
            <div className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-6 backdrop-blur-xl">
              <div className="text-2xl mb-2">🏥</div>
              <h3 className="font-bold text-white mb-1">Clinic Pilots</h3>
              <p className="text-sm text-white/50">Interested in a clinic-wide deployment? Email us for a personalized demo and onboarding.</p>
            </div>
            <div className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-6 backdrop-blur-xl">
              <div className="text-2xl mb-2">🐛</div>
              <h3 className="font-bold text-white mb-1">Report an Issue</h3>
              <p className="text-sm text-white/50">Found a bug? Open an issue on our GitHub repository.</p>
            </div>
          </div>
        </div>
      </div>

      <footer className="relative z-10 border-t border-white/10 bg-[#0a0e1a]/80 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
            <p className="text-sm text-white/40">© 2026 MediScan AI</p>
            <div className="flex gap-6">
              <Link href="/" className="text-sm text-white/40 hover:text-cyan-400 transition-colors">Home</Link>
              <Link href="/pricing" className="text-sm text-white/40 hover:text-cyan-400 transition-colors">Pricing</Link>
              <Link href="/about" className="text-sm text-white/40 hover:text-cyan-400 transition-colors">About</Link>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
