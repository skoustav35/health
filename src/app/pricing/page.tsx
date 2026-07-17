import { SceneWrapper } from '@/components/landing/scene/SceneWrapper';
import { Navbar } from '@/components/landing/navbar';
import { PricingSection } from '@/components/landing/pricing-section';
import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Pricing - MediScan AI | India-First AI Diagnostics',
  description: 'Affordable AI-powered clinical diagnostics for Indian doctors and clinics. Credit packs from ₹99. Subscribe or pay-as-you-go.',
  openGraph: {
    title: 'MediScan AI Pricing - AI Diagnostics for Indian Clinics',
    description: 'Credit packs, subscriptions, and micro-plans designed for Indian healthcare providers.',
  },
};

export default function PricingPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-transparent selection:bg-cyan-500/30">
      <SceneWrapper />
      <Navbar />
      <div className="pt-20">
        <PricingSection />
      </div>

      <footer className="relative z-10 border-t border-white/10 bg-[#0a0e1a]/80 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
            <p className="text-sm text-white/40">
              All prices in INR (₹). GST may apply. Credits never expire.
            </p>
            <div className="flex gap-6">
              <Link href="/privacy" className="text-sm text-white/40 hover:text-cyan-400 transition-colors">Privacy</Link>
              <Link href="/terms" className="text-sm text-white/40 hover:text-cyan-400 transition-colors">Terms</Link>
              <Link href="/contact" className="text-sm text-white/40 hover:text-cyan-400 transition-colors">Contact</Link>
              <Link href="/" className="text-sm text-white/40 hover:text-cyan-400 transition-colors">Home</Link>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
