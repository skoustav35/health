import { SceneWrapper } from '@/components/landing/scene/SceneWrapper';
import { Navbar } from '@/components/landing/navbar';
import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Features - MediScan AI | AI-Powered Clinical Tools',
  description: 'Explore MediScan AI features: AI diagnostics, clinic intake automation, chat assistant, SOAP notes, team management, and more.',
  openGraph: {
    title: 'Features - MediScan AI',
    description: 'Comprehensive AI-powered tools for modern clinical practice.',
  },
};

const featureGroups = [
  {
    title: 'AI Diagnostic Suite',
    icon: '🔬',
    features: [
      { name: 'Multi-Modal Analysis', desc: 'Upload lab reports, vitals, symptoms, and medical images for comprehensive AI analysis.' },
      { name: 'Structured Output', desc: 'Diagnoses with ICD-10 codes, confidence scores, medication suggestions, and specialist referrals.' },
      { name: 'Safety Intercept', desc: 'Built-in circuit breaker flags low-confidence outputs for mandatory physician review.' },
      { name: 'Drug Interaction Checker', desc: 'AI cross-references medications against potential contraindications in real time.' },
    ],
  },
  {
    title: 'Clinical Chat',
    icon: '💬',
    features: [
      { name: 'MediScan AI Assistant', desc: 'AI-powered clinical dialogue system that gathers patient history and suggests next steps.' },
      { name: 'SOAP Note Generation', desc: 'One-click export of structured SOAP notes from chat consultations.' },
      { name: 'Attachment Support', desc: 'Upload and analyze medical documents within chat sessions.' },
      { name: 'Permanent Save', desc: 'Save important consultations permanently with full chat history.' },
    ],
  },
  {
    title: 'Clinic Management',
    icon: '🏥',
    features: [
      { name: 'Team Roster', desc: 'Invite doctors and staff to your clinic with role-based access.' },
      { name: 'Credit Pooling', desc: 'Share credits across your entire team — no per-user billing.' },
      { name: 'Audit Ledger', desc: 'Full transparency into every AI action taken by your team.' },
      { name: 'Clinic Intake', desc: 'Streamlined patient intake with structured forms and AI-assisted triage.' },
    ],
  },
  {
    title: 'Reports & Analytics',
    icon: '📊',
    features: [
      { name: 'Unified Reports', desc: 'All diagnostics, chat transcripts, and clinic notes in one place.' },
      { name: 'PDF Export', desc: 'Download professional-grade PDF reports for patient records.' },
      { name: 'Multilingual Summary', desc: 'Auto-generated patient handouts in regional Indian languages.' },
      { name: 'Trend Analysis', desc: 'Track common diagnoses, medication patterns, and clinic workflow trends.' },
    ],
  },
  {
    title: 'Growth & Monetization',
    icon: '📈',
    features: [
      { name: '30-Day Schedule', desc: 'Generate personalized day-by-day patient care plans as a premium upsell.' },
      { name: 'Printable Summaries', desc: 'PDF-ready prescription summaries for patient handouts.' },
      { name: 'Referral System', desc: 'Earn credits by referring colleagues. Built-in sharing via WhatsApp and email.' },
      { name: 'Daily Streaks', desc: 'Reward consistent usage with bonus credits for daily engagement.' },
    ],
  },
  {
    title: 'Billing & Payments',
    icon: '💳',
    features: [
      { name: 'Dual Gateway', desc: 'Pay via Stripe (cards) or Razorpay (UPI/Netbanking) — both fully integrated.' },
      { name: 'Credit Packs', desc: 'Buy credits from ₹99. No subscription required. Credits never expire.' },
      { name: 'Micro-Plans', desc: 'Bite-sized sachet pricing for specific use cases like diet plans.' },
      { name: 'Team Pricing', desc: 'Bulk discounts at the Corporate (250cr) and Enterprise (1000cr) tiers.' },
    ],
  },
];

export default function FeaturesPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-transparent selection:bg-cyan-500/30">
      <SceneWrapper />
      <Navbar />

      <div className="relative z-10 mx-auto max-w-6xl px-4 py-32 sm:px-6">
        <div className="text-center mb-20">
          <h1 className="text-4xl font-bold md:text-6xl mb-4">
            Everything You <span className="bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">Need</span>
          </h1>
          <p className="text-xl text-white/50 max-w-2xl mx-auto">
            From AI diagnostics to team management — a complete clinical toolkit.
          </p>
          <div className="mt-8 flex justify-center gap-4">
            <Link
              href="/pricing"
              className="rounded-full bg-gradient-to-r from-cyan-500 to-violet-600 px-8 py-3 font-bold text-white shadow-lg hover:shadow-cyan-500/20 transition-all hover:scale-105"
            >
              See Pricing
            </Link>
            <Link
              href="/dashboard"
              className="rounded-full border border-white/20 px-8 py-3 font-bold text-white hover:bg-white/5 transition-all"
            >
              Try Dashboard
            </Link>
          </div>
        </div>

        <div className="space-y-16">
          {featureGroups.map((group) => (
            <section key={group.title} className="rounded-3xl border border-white/[0.06] bg-white/[0.02] p-8 md:p-12 backdrop-blur-xl">
              <div className="flex items-center gap-4 mb-8">
                <span className="text-3xl">{group.icon}</span>
                <h2 className="text-2xl font-bold text-white">{group.title}</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {group.features.map((feature) => (
                  <div key={feature.name} className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-5 hover:border-cyan-500/20 transition-colors">
                    <h3 className="font-bold text-white mb-2">{feature.name}</h3>
                    <p className="text-sm text-white/50 leading-relaxed">{feature.desc}</p>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>

      <footer className="relative z-10 border-t border-white/10 bg-[#0a0e1a]/80 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
            <p className="text-sm text-white/40">© 2026 MediScan AI. Made in India.</p>
            <div className="flex gap-6">
              <Link href="/" className="text-sm text-white/40 hover:text-cyan-400 transition-colors">Home</Link>
              <Link href="/pricing" className="text-sm text-white/40 hover:text-cyan-400 transition-colors">Pricing</Link>
              <Link href="/about" className="text-sm text-white/40 hover:text-cyan-400 transition-colors">About</Link>
              <Link href="/faq" className="text-sm text-white/40 hover:text-cyan-400 transition-colors">FAQ</Link>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
