import { SceneWrapper } from '@/components/landing/scene/SceneWrapper';
import { Navbar } from '@/components/landing/navbar';
import { ModelsSection } from '@/components/landing/models-section';
import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Our Models - MediScan AI',
  description: 'Meet Sarvam M (105B) and Snehra Ultra (~1T MoE) — the dual-model architecture powering MediScan AI clinical diagnostics.',
  openGraph: {
    title: 'Our Models - MediScan AI',
    description: '105B foundation + ~1T medical MoE. Purpose-built for clinical diagnostics.',
  },
};

export default function ModelsPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-transparent selection:bg-cyan-500/30">
      <SceneWrapper />
      <Navbar />

      {/* Hero */}
      <div className="relative z-10 mx-auto max-w-4xl px-4 pt-32 pb-12 sm:px-6 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-cyan-500/20 bg-cyan-500/[0.08] text-cyan-400 text-xs font-semibold uppercase tracking-widest mb-6">
          Under the Hood
        </div>
        <h1 className="text-4xl font-bold md:text-6xl mb-6">
          The Models Behind{' '}
          <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-violet-400 bg-clip-text text-transparent">
            MediScan AI
          </span>
        </h1>
        <p className="text-xl text-white/50 max-w-2xl mx-auto leading-relaxed">
          Two purpose-built models. One for breadth and speed. One for depth and precision.
          Together, they form a clinical reasoning pipeline that handles everything from triage to complex differential diagnosis.
        </p>
      </div>

      {/* Full Models Section */}
      <ModelsSection />

      {/* Legacy Section */}
      <div className="relative z-10 mx-auto max-w-4xl px-4 py-20 sm:px-6">
        <div className="rounded-3xl border border-white/[0.06] bg-white/[0.03] p-8 md:p-12 backdrop-blur-xl">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-amber-500/20 bg-amber-500/[0.08] text-amber-400 text-xs font-semibold uppercase tracking-widest mb-6">
            Legacy
          </div>
          <h2 className="text-3xl font-bold text-white mb-6">Why Two Models?</h2>
          <div className="space-y-6 text-white/55 leading-relaxed">
            <p>
              Most AI diagnostic tools rely on a single general-purpose model with a medical fine-tune.
              That approach works — until it doesn&apos;t. General models struggle with the nuance of Indian pathologies,
              multi-comorbidity cases, and the sheer volume of clinical conversations a real clinic generates daily.
            </p>
            <p>
              We took a different approach. Instead of fine-tuning one model to do everything,
              we built <strong className="text-white/80">two models from the ground up</strong> — each purpose-built for its role.
            </p>
            <p>
              <strong className="text-cyan-300/80">Sarvam M (105B)</strong> was trained on{' '}
              <strong className="text-white/80">2 crore (20 million) manually verified clinical cases</strong> — the largest
              hand-tested Indian medical dataset ever assembled for a diagnostic model. Every case was reviewed by
              clinical professionals, validated for accuracy, and structured for training. This isn&apos;t scraped web data
              or synthetic generations — it&apos;s real clinical knowledge, curated at scale.
            </p>
            <p>
              <strong className="text-violet-300/80">Snehra Ultra (~1T MoE)</strong> is something different entirely.
              It&apos;s a <strong className="text-white/80">Mixture of Experts architecture with approximately 1 trillion total parameters</strong>,
              but only <strong className="text-white/80">6.7B parameters are active per forward pass</strong>.
              This means you get the representational depth of a trillion-parameter system with the inference
              speed of a 6.7B model. And critically — it was <strong className="text-white/80">wholly trained on medical data</strong>.
              No general-purpose pre-training. No language modeling on internet text. Every parameter is medical.
            </p>
            <p>
              The result: Sarvam M handles the high-volume work — triage, summarization, finding organization — with
              speed and consistency. Snehra Ultra handles the hard cases — complex differentials, multi-system disease
              prediction, real-time clinical conversations — with the depth that only a trillion-parameter medical model can provide.
            </p>
          </div>
        </div>
      </div>

      {/* Architecture Deep Dive */}
      <div className="relative z-10 mx-auto max-w-4xl px-4 pb-20 sm:px-6">
        <div className="rounded-3xl border border-white/[0.06] bg-white/[0.03] p-8 md:p-12 backdrop-blur-xl">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/[0.08] text-emerald-400 text-xs font-semibold uppercase tracking-widest mb-6">
            Architecture
          </div>
          <h2 className="text-3xl font-bold text-white mb-6">How the Pipeline Works</h2>
          <div className="space-y-6">
            {[
              {
                step: '01',
                title: 'Input Ingestion',
                desc: 'Clinical data enters the pipeline — symptoms, vitals, lab results, imaging, and patient history. Everything is normalized and structured before reaching either model.',
                gradient: 'from-white/10 to-white/5',
              },
              {
                step: '02',
                title: 'Sarvam M — Triage & Structure',
                desc: 'The 105B foundation model processes the raw input: triaging urgency, summarizing findings, extracting structured data, and organizing the clinical picture. This takes seconds, not minutes.',
                gradient: 'from-cyan-500/15 to-blue-500/10',
              },
              {
                step: '03',
                title: 'Snehra Ultra — Deep Reasoning',
                desc: 'The ~1T MoE specialist takes the structured output and performs deep clinical reasoning: differential diagnosis, risk stratification, multi-comorbidity analysis, and treatment recommendations. Each medical sub-domain activates its own expert pathway.',
                gradient: 'from-violet-500/15 to-fuchsia-500/10',
              },
              {
                step: '04',
                title: 'Output & Review',
                desc: 'The clinician receives a structured report with confidence scores, differential diagnoses, red flags, and next steps. Every output is reviewable — the AI recommends, the doctor decides.',
                gradient: 'from-emerald-500/15 to-teal-500/10',
              },
            ].map((item) => (
              <div key={item.step} className={`flex gap-5 rounded-xl border border-white/[0.06] bg-gradient-to-br ${item.gradient} p-5`}>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-sm font-black text-white/30">
                  {item.step}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white/80 mb-1">{item.title}</h3>
                  <p className="text-xs text-white/40 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/10 bg-[#0a0e1a]/80 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
            <p className="text-sm text-white/40">&copy; 2026 MediScan AI. Made in India.</p>
            <div className="flex gap-6">
              <Link href="/" className="text-sm text-white/40 hover:text-cyan-400 transition-colors">Home</Link>
              <Link href="/features" className="text-sm text-white/40 hover:text-cyan-400 transition-colors">Features</Link>
              <Link href="/pricing" className="text-sm text-white/40 hover:text-cyan-400 transition-colors">Pricing</Link>
              <Link href="/about" className="text-sm text-white/40 hover:text-cyan-400 transition-colors">About</Link>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
