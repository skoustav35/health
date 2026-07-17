import { SceneWrapper } from '@/components/landing/scene/SceneWrapper';
import { Navbar } from '@/components/landing/navbar';
import { FaqAccordion } from '@/components/landing/faq-accordion';
import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'FAQ - MediScan AI | Frequently Asked Questions',
  description: 'Common questions about MediScan AI: pricing, credits, privacy, AI accuracy, clinic setup, and more.',
  openGraph: {
    title: 'FAQ - MediScan AI',
    description: 'Answers to common questions about AI diagnostics, pricing, and clinic onboarding.',
  },
};

const faqItems = [
  {
    question: 'How does the credit system work?',
    answer: 'Each AI analysis (diagnostic, chat message, SOAP note export) costs 1 credit. You start with 5 free credits. Buy more in packs from ₹99. Credits never expire.',
  },
  {
    question: 'Is my patient data private?',
    answer: 'Yes. All data is encrypted in transit and at rest. Patient data is never used to train AI models. Reports are stored in your private Firebase Firestore instance.',
  },
  {
    question: 'Can I use MediScan AI without a clinic?',
    answer: 'Yes, solo practitioners can use the diagnostic and chat features immediately. A clinic is only needed for team management and shared reporting.',
  },
  {
    question: 'Which payment methods are accepted?',
    answer: 'We support credit/debit cards via Stripe (global) and UPI/Netbanking/Wallet via Razorpay (India). All prices are in INR.',
  },
  {
    question: 'How accurate is the AI?',
    answer: 'The AI provides clinical decision support only — it is not a replacement for physician judgment. Every output includes a confidence score. Low-confidence results trigger a safety circuit breaker that advises manual review.',
  },
  {
    question: 'Can I get a refund?',
    answer: 'Credit purchases are non-refundable as they represent digital services consumed immediately. Please see our Terms of Service for details.',
  },
  {
    question: 'How do I set up a clinic for my team?',
    answer: 'From the dashboard, navigate to the Clinic Management tab. Create a new clinic, then invite team members via email. Team members can share a credit pool once joined.',
  },
  {
    question: 'What happens if I run out of credits mid-analysis?',
    answer: 'The system checks credits before processing. If you have insufficient credits, you will be prompted to purchase more. Existing results are never deleted.',
  },
  {
    question: 'Do you offer clinic-wide subscriptions?',
    answer: 'Yes, clinic subscriptions are available as assisted pilots. Contact us to set up a custom plan for your practice.',
  },
  {
    question: 'Is there a mobile app?',
    answer: 'MediScan AI is a progressive web app (PWA). You can install it on your phone\'s home screen for a native-like experience. A dedicated mobile app is in development.',
  },
];

export default function FaqPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-transparent selection:bg-cyan-500/30">
      <SceneWrapper />
      <Navbar />

      <div className="relative z-10 mx-auto max-w-3xl px-4 py-32 sm:px-6">
        <div className="text-center mb-16">
          <h1 className="text-4xl font-bold md:text-6xl mb-4">
            Frequently Asked <span className="bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">Questions</span>
          </h1>
          <p className="text-lg text-white/50 max-w-xl mx-auto">
            Everything you need to know about MediScan AI.
          </p>
        </div>

        <FaqAccordion items={faqItems} />
      </div>

      <footer className="relative z-10 border-t border-white/10 bg-[#0a0e1a]/80 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
            <p className="text-sm text-white/40">Still have questions? <Link href="/contact" className="text-cyan-400 hover:underline">Contact us</Link></p>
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
