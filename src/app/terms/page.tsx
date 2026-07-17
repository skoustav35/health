import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms of Service — MediScan AI',
  description: 'Terms of service for MediScan AI clinical decision support platform.',
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#0a0e1a] text-white/80">
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <Link href="/" className="inline-flex items-center gap-2 text-sm text-cyan-400 hover:text-cyan-300 transition-colors mb-12">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          Back to Home
        </Link>

        <h1 className="text-4xl font-bold text-white mb-2">Terms of Service</h1>
        <p className="text-sm text-white/40 mb-12">Last updated: June 2026</p>

        <div className="space-y-10 text-sm leading-relaxed">
          <section>
            <h2 className="text-xl font-bold text-white mb-4">1. Acceptance of Terms</h2>
            <p className="text-white/60">
              By accessing or using MediScan AI (&ldquo;the Service&rdquo;), you agree to be bound by these Terms of Service. If you do not agree to these terms, you may not use the Service. The Service is owned and operated by Koustav Sarkar.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-4">2. Medical Disclaimer</h2>
            <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 px-5 py-4 mb-4">
              <p className="text-amber-400/80 font-medium text-xs leading-relaxed">
                MediScan AI is a clinical decision support tool and is NOT a substitute for professional medical advice, diagnosis, or treatment. All AI-generated outputs including diagnostic suggestions, medication considerations, and treatment plans MUST be reviewed and authorized by a licensed medical practitioner before any clinical implementation.
              </p>
            </div>
            <p className="text-white/60">
              The Service provides AI-assisted analysis for informational and decision support purposes only. Users acknowledge that AI outputs may contain errors and should never be used as the sole basis for clinical decisions. The Service does not establish a doctor-patient relationship.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-4">3. Account Responsibilities</h2>
            <ul className="list-disc pl-6 space-y-2 text-white/60">
              <li>You are responsible for maintaining the confidentiality of your account credentials.</li>
              <li>You must provide accurate and complete information during registration.</li>
              <li>You are responsible for all activities that occur under your account.</li>
              <li>You must comply with all applicable medical data protection regulations in your jurisdiction.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-4">4. Credit System &amp; Payments</h2>
            <ul className="list-disc pl-6 space-y-2 text-white/60">
              <li>The Service operates on a prepaid credit system. Credits are consumed when AI analyses or consultations are performed.</li>
              <li>All purchases are processed through Stripe in Indian Rupees (INR).</li>
              <li>Credits are non-refundable once purchased, except where required by applicable law or in cases of confirmed service failure.</li>
              <li>If an AI analysis fails due to a service error, the consumed credit will be automatically refunded to your account.</li>
              <li>Prices are subject to change with 30 days&apos; notice to existing users.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-4">5. Acceptable Use</h2>
            <p className="mb-3 text-white/60">You agree NOT to:</p>
            <ul className="list-disc pl-6 space-y-2 text-white/60">
              <li>Use the Service for any unlawful purpose or in violation of medical regulations.</li>
              <li>Attempt to reverse-engineer, scrape, or automate access to the Service.</li>
              <li>Upload malicious files, harmful content, or intentionally corrupt data.</li>
              <li>Share your account credentials with unauthorized third parties.</li>
              <li>Use the Service to generate misleading medical claims or fraudulent documentation.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-4">6. Intellectual Property</h2>
            <p className="text-white/60">
              MediScan AI, including its design, code, branding, and AI integration architecture, is the intellectual property of Koustav Sarkar. You may not copy, modify, distribute, or create derivative works based on the Service without written permission. Clinical reports generated for your account are your data and you retain full rights to export and use them.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-4">7. Limitation of Liability</h2>
            <p className="text-white/60">
              To the maximum extent permitted by applicable law, MediScan AI and its owner shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising from your use of the Service. This includes, but is not limited to, damages arising from clinical decisions made based on AI-generated outputs. Our total liability shall not exceed the amount you paid for credits in the twelve months preceding the claim.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-4">8. Governing Law</h2>
            <p className="text-white/60">
              These Terms shall be governed by and construed in accordance with the laws of India. Any disputes arising from these Terms or your use of the Service shall be subject to the exclusive jurisdiction of the courts in Kolkata, West Bengal, India.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-4">9. Contact</h2>
            <p className="text-white/60">
              For questions about these Terms of Service, please contact us at{' '}
              <a href="mailto:skoustav35@gmail.com" className="text-cyan-400 hover:text-cyan-300 transition-colors">
                skoustav35@gmail.com
              </a>.
            </p>
          </section>
        </div>

        <div className="mt-16 border-t border-white/10 pt-8">
          <Link href="/" className="text-sm text-cyan-400 hover:text-cyan-300 transition-colors">
            ← Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
