import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy — MediScan AI',
  description: 'Privacy policy for MediScan AI clinical decision support platform.',
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#0a0e1a] text-white/80">
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <Link href="/" className="inline-flex items-center gap-2 text-sm text-cyan-400 hover:text-cyan-300 transition-colors mb-12">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          Back to Home
        </Link>

        <h1 className="text-4xl font-bold text-white mb-2">Privacy Policy</h1>
        <p className="text-sm text-white/40 mb-12">Last updated: June 2026</p>

        <div className="space-y-10 text-sm leading-relaxed">
          <section>
            <h2 className="text-xl font-bold text-white mb-4">1. Information We Collect</h2>
            <p className="mb-3">When you use MediScan AI, we collect the following information:</p>
            <ul className="list-disc pl-6 space-y-2 text-white/60">
              <li><strong className="text-white/80">Account Information:</strong> Email address and display name via Firebase Authentication (Google Sign-In).</li>
              <li><strong className="text-white/80">Clinical Data:</strong> Patient vitals, symptom descriptions, and medical imaging you voluntarily upload for AI analysis.</li>
              <li><strong className="text-white/80">Usage Data:</strong> Credit usage, report generation timestamps, and feature interaction logs.</li>
              <li><strong className="text-white/80">Payment Information:</strong> Processed securely by Stripe. We never store your credit or debit card details on our servers.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-4">2. How We Use Your Information</h2>
            <ul className="list-disc pl-6 space-y-2 text-white/60">
              <li>To provide AI-assisted clinical decision support through our diagnostic, clinic intake, and chat features.</li>
              <li>To manage your account, credit balance, and billing history.</li>
              <li>To improve our service quality and reliability.</li>
              <li>To communicate important service updates and security notices.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-4">3. Data Storage &amp; Security</h2>
            <p className="text-white/60">
              All data is stored on Google Cloud infrastructure via Firebase (Firestore, Authentication, and Cloud Storage). Data is encrypted both at rest and in transit using industry-standard AES-256 and TLS 1.3 encryption. Access to production databases is restricted to authenticated service accounts only.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-4">4. Payment Processing</h2>
            <p className="text-white/60">
              All payment processing is handled by Stripe, a PCI DSS Level 1 certified payment processor. MediScan AI does not store, process, or have access to your complete credit card numbers. Stripe&apos;s privacy policy governs the handling of your payment information.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-4">5. AI Processing</h2>
            <p className="text-white/60">
              Clinical data submitted for analysis is processed using Google&apos;s MedGemma model via Vertex AI. Your clinical data is not used to train or fine-tune any AI models. Processing occurs in secure Google Cloud environments and data is not retained by the AI service after generating results.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-4">6. Data Retention</h2>
            <p className="text-white/60">
              Your clinical reports and chat history are retained in your account until you request deletion. Upon account deletion, all associated data including reports, vitals, uploaded images, and chat transcripts are permanently removed within 30 days.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-4">7. Your Rights</h2>
            <ul className="list-disc pl-6 space-y-2 text-white/60">
              <li><strong className="text-white/80">Access:</strong> You may request a copy of all personal data we hold about you.</li>
              <li><strong className="text-white/80">Deletion:</strong> You may request permanent deletion of your account and all associated data.</li>
              <li><strong className="text-white/80">Export:</strong> You may export your clinical reports in PDF format at any time from the dashboard.</li>
              <li><strong className="text-white/80">Correction:</strong> You may update your account information through your profile settings.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-4">8. Contact</h2>
            <p className="text-white/60">
              For privacy-related inquiries, data access requests, or concerns, please contact us at{' '}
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
