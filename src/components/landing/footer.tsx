import Link from 'next/link';
import { TrustBadges } from './trust-badges';

const footerLinks = {
  product: [
    { label: 'Features', href: '/features' },
    { label: 'Models', href: '/models' },
    { label: 'Pricing', href: '/pricing' },
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'FAQ', href: '/faq' },
    { label: 'Dashboard', href: '/dashboard' },
  ],
  company: [
    { label: 'About', href: '/about' },
    { label: 'Contact', href: '/contact' },
    { label: 'Support', href: 'mailto:skoustav35@gmail.com' },
  ],
  legal: [
    { label: 'Privacy Policy', href: '/privacy' },
    { label: 'Terms of Service', href: '/terms' },
  ],
};

export function Footer() {
  return (
    <footer className="relative z-10 border-t border-white/[0.04] bg-gradient-to-b from-[#060a14] to-[#04070e]">
      {/* Top gradient line */}
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent" />

      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        {/* Footer Grid */}
        <div className="mb-12 grid grid-cols-1 gap-12 md:grid-cols-4">
          {/* Brand Column */}
          <div className="md:col-span-1">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600 shadow-lg shadow-cyan-500/15">
                <span className="text-lg font-bold text-white">M</span>
              </div>
              <div>
                <span className="block text-lg font-bold text-white">MediScan AI</span>
                <span className="text-xs text-white/30">by Koustav Sarkar</span>
              </div>
            </div>
            <p className="text-sm text-white/35 leading-relaxed mb-4">
              AI-assisted clinical decision support for modern medical practice.
            </p>
            <div className="flex items-center gap-2 text-xs text-white/25">
              <span>Made in India</span>
              <span className="text-base leading-none" role="img" aria-label="Indian flag">&#x1F1EE;&#x1F1F3;</span>
            </div>
          </div>

          {/* Link Columns */}
          {([
            { title: 'Product', links: footerLinks.product },
            { title: 'Company', links: footerLinks.company },
            { title: 'Legal', links: footerLinks.legal },
          ] as const).map((col) => (
            <div key={col.title}>
              <h4 className="mb-4 text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">{col.title}</h4>
              <ul className="space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-white/35 hover:text-cyan-400 transition-colors duration-300 inline-block hover:translate-x-0.5 transform"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Trust Badges */}
        <TrustBadges />

        {/* Bottom Bar */}
        <div className="flex flex-col items-center justify-between gap-4 border-t border-white/[0.04] pt-8 md:flex-row">
          <p className="text-[11px] text-white/25" suppressHydrationWarning>
            &copy; {new Date().getFullYear()} MediScan AI by Koustav Sarkar. All rights reserved.
          </p>
          <p className="max-w-md text-center text-[11px] text-white/20 md:text-right">
            Disclaimer: For informational and clinical decision support purposes only. Not a substitute for professional medical advice, diagnosis, or treatment.
          </p>
        </div>
      </div>
    </footer>
  );
}
