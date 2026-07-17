import { SceneWrapper } from '@/components/landing/scene/SceneWrapper';
import { Navbar } from '@/components/landing/navbar';
import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About - MediScan AI',
  description: 'Built by Koustav Sarkar. MediScan AI brings AI-assisted clinical decision support to Indian doctors, clinics, and hospitals.',
  openGraph: {
    title: 'About MediScan AI',
    description: 'AI-assisted clinical diagnostics for modern Indian medical practice.',
  },
};

export default function AboutPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-transparent selection:bg-cyan-500/30">
      <SceneWrapper />
      <Navbar />

      <div className="relative z-10 mx-auto max-w-4xl px-4 py-32 sm:px-6">
        <div className="text-center mb-16">
          <h1 className="text-4xl font-bold md:text-6xl mb-4">
            About <span className="bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">MediScan AI</span>
          </h1>
          <p className="text-xl text-white/50 max-w-2xl mx-auto">
            AI-assisted clinical decision support, built for Indian doctors by a solo developer.
          </p>
        </div>

        <div className="space-y-12">
          <section className="rounded-3xl border border-white/[0.06] bg-white/[0.03] p-8 backdrop-blur-xl">
            <h2 className="text-2xl font-bold text-white mb-4">Our Mission</h2>
            <p className="text-white/60 leading-relaxed">
              MediScan AI aims to democratize clinical decision support for every doctor in India. We believe that AI should augment — not replace — clinical expertise, reducing diagnostic burden and helping practitioners deliver faster, more accurate care.
            </p>
          </section>

          <section className="rounded-3xl border border-white/[0.06] bg-white/[0.03] p-8 backdrop-blur-xl">
            <h2 className="text-2xl font-bold text-white mb-4">The Creator</h2>
            <div className="flex flex-col md:flex-row gap-6 items-start">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500/20 to-violet-500/20 text-4xl border border-white/10">
                👨‍💻
              </div>
              <div>
                <p className="text-xl font-bold text-white mb-1">Koustav Sarkar</p>
                <p className="text-sm text-white/40 mb-3">Solo Developer & Founder</p>
                <p className="text-white/60 leading-relaxed">
                  Building MediScan AI independently — from product design and AI engineering to billing and deployment. Every line of code, every diagnostic pipeline, and every pixel is crafted with the goal of making quality clinical AI accessible to every Indian clinic.
                </p>
                <p className="text-white/60 leading-relaxed mt-3">
                  Koustav maintains full ownership of the platform and is committed to transparency, privacy, and India-first pricing.
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-white/[0.06] bg-white/[0.03] p-8 backdrop-blur-xl">
            <h2 className="text-2xl font-bold text-white mb-4">Why MediScan AI?</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[
                { title: 'India-First', desc: 'Pricing, language, and dietary recommendations designed for Indian patients and practitioners.' },
                { title: 'Privacy-Focused', desc: 'End-to-end encrypted diagnostics. No patient data is used to train AI models.' },
                { title: 'Pay-As-You-Go', desc: 'No lock-in contracts. Buy credits when you need them. Credits never expire.' },
                { title: 'Clinician-Controlled', desc: 'AI augments your expertise — every output includes confidence scores and requires physician review.' },
              ].map((item) => (
                <div key={item.title} className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-5">
                  <h3 className="font-bold text-white mb-2">{item.title}</h3>
                  <p className="text-sm text-white/50">{item.desc}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-3xl border border-white/[0.06] bg-white/[0.03] p-8 backdrop-blur-xl">
            <h2 className="text-2xl font-bold text-white mb-4">Tech Stack</h2>
            <div className="flex flex-wrap gap-3">
              {['Next.js 16', 'Firebase', 'Z.AI GLM-5.2', 'Stripe', 'Razorpay', 'Tailwind CSS', 'Framer Motion', 'TypeScript', 'Zustand', 'React Three Fiber'].map((tech) => (
                <span key={tech} className="rounded-full bg-white/5 border border-white/10 px-4 py-1.5 text-sm text-white/60">
                  {tech}
                </span>
              ))}
            </div>
          </section>
        </div>
      </div>

      <footer className="relative z-10 border-t border-white/10 bg-[#0a0e1a]/80 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
            <p className="text-sm text-white/40">© 2026 MediScan AI. Made in India.</p>
            <div className="flex gap-6">
              <Link href="/" className="text-sm text-white/40 hover:text-cyan-400 transition-colors">Home</Link>
              <Link href="/pricing" className="text-sm text-white/40 hover:text-cyan-400 transition-colors">Pricing</Link>
              <Link href="/contact" className="text-sm text-white/40 hover:text-cyan-400 transition-colors">Contact</Link>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
