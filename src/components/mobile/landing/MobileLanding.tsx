'use client';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Drawer } from 'vaul';
import { hapticLight } from '@/hooks/use-haptics';
import { AppleCard } from '@/components/mobile/ui/AppleCard';
import { appleGentle, mobileCardStagger } from '@/lib/animations.mobile';

const navLinks = [
  { label: 'Features', href: '/features' },
  { label: 'Models', href: '/models' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'FAQ', href: '/faq' },
];

export function MobileLanding() {
  return (
    <main id="main-content" className="min-h-screen bg-transparent selection:bg-cyan-500/30">
      {/* Floating pill header */}
      <header className="sticky top-0 z-40 px-3 pt-3" style={{ paddingTop: 'max(12px, env(safe-area-inset-top))' }}>
        <div className="flex h-14 items-center justify-between rounded-[22px] border border-white/10 bg-[rgba(10,14,26,0.85)] px-4 backdrop-blur-2xl shadow-[0_12px_36px_rgba(0,0,0,0.5)]">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600 text-xs font-black text-white">M</span>
            <span className="text-sm font-bold tracking-tight">MediScan <span className="text-cyan-400">AI</span></span>
          </Link>
          <Drawer.Root>
            <Drawer.Trigger asChild>
              <button aria-label="Menu" className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 border border-white/10" onClick={() => hapticLight()}>
                <span className="space-y-1">
                  <span className="block h-0.5 w-4 bg-white/80 rounded-full" />
                  <span className="block h-0.5 w-4 bg-white/80 rounded-full" />
                  <span className="block h-0.5 w-4 bg-white/80 rounded-full" />
                </span>
              </button>
            </Drawer.Trigger>
            <Drawer.Portal>
              <Drawer.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" />
              <Drawer.Content className="fixed inset-x-3 bottom-3 z-50 apple-sheet rounded-[28px] p-4">
                <div className="mx-auto h-1.5 w-10 rounded-full bg-white/20 mb-4" />
                <div className="space-y-2">
                  {navLinks.map((l) => (
                    <Drawer.Close key={l.href} asChild>
                      <Link href={l.href} className="flex items-center justify-between rounded-2xl bg-white/5 border border-white/10 px-4 py-4 text-base font-semibold">
                        {l.label} <span className="text-white/30">›</span>
                      </Link>
                    </Drawer.Close>
                  ))}
                  <Drawer.Close asChild>
                    <Link href="/dashboard" className="mt-2 flex items-center justify-center rounded-2xl bg-gradient-to-r from-cyan-500 to-violet-600 py-4 text-base font-bold text-white shadow-lg">
                      Open Dashboard
                    </Link>
                  </Drawer.Close>
                </div>
              </Drawer.Content>
            </Drawer.Portal>
          </Drawer.Root>
        </div>
      </header>

      {/* Hero */}
      <section className="px-4 pt-8 pb-6">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={appleGentle} className="apple-card p-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" /> AI Online
          </span>
          <h1 className="mt-4 text-3xl font-black leading-tight tracking-tight">
            Clinical decision <br />
            <span className="bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">support</span> workspace
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-white/60">
            Structured review of vitals, imaging, lab reports and SOAP notes — built for Indian clinics.
          </p>
          <div className="mt-6 grid gap-3">
            <Link href="/dashboard" onClick={() => hapticLight()} className="flex h-14 items-center justify-center rounded-full bg-gradient-to-r from-cyan-500 to-violet-600 text-base font-bold text-white shadow-[0_10px_30px_rgba(34,211,238,0.3)]">
              Open Dashboard
            </Link>
            <Link href="/pricing" className="flex h-12 items-center justify-center rounded-full border border-white/10 bg-white/5 text-sm font-bold">
              View Pricing
            </Link>
          </div>
          <div className="mt-4 flex items-center gap-2 text-xs text-white/40">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> 5 free credits on signup
          </div>
        </motion.div>
      </section>

      {/* Features — stacked cards */}
      <section className="px-4 pb-6">
        <h2 className="mb-3 px-1 text-sm font-bold uppercase tracking-widest text-white/50">Features</h2>
        <motion.div variants={mobileCardStagger} initial="initial" whileInView="animate" viewport={{ once: true }} className="grid gap-3">
          {[
            { title: 'Diagnostic Lab', desc: 'Upload vitals & images, get ranked differentials with confidence rings.', icon: 'LAB' },
            { title: 'Virtual Clinic', desc: 'Voice-dictated intake, treatment cards, prescription builder.', icon: 'CLN' },
            { title: 'Clinical Chat', desc: 'Streaming assistant with evidence drawer & SOAP export.', icon: 'AI' },
            { title: 'AI Suite', desc: 'Health score, risk stratification, drug interactions, batch analysis.', icon: '✦' },
          ].map((f) => (
            <motion.div key={f.title} variants={{ initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0, transition: appleGentle } }}>
              <AppleCard>
                <div className="flex gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-xs font-black">{f.icon}</span>
                  <div>
                    <h3 className="text-base font-bold">{f.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-white/60">{f.desc}</p>
                  </div>
                </div>
              </AppleCard>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* Pricing — stacked */}
      <section className="px-4 pb-6">
        <h2 className="mb-3 px-1 text-sm font-bold uppercase tracking-widest text-white/50">Pricing</h2>
        <div className="grid gap-3">
          {[
            { name: 'Starter', price: '₹0', cta: 'Get Started', highlight: false },
            { name: 'Pro', price: '₹999', cta: 'Go Pro', highlight: true },
            { name: 'Clinic', price: '₹2499', cta: 'For Clinics', highlight: false },
          ].map((p) => (
            <AppleCard key={p.name} className={p.highlight ? 'ring-1 ring-cyan-400/30' : ''}>
              <div className="flex items-end justify-between">
                <h3 className="text-lg font-bold">{p.name}</h3>
                <span className="text-lg font-black bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">{p.price}</span>
              </div>
              <Link href="/pricing" className={`mt-4 flex h-12 items-center justify-center rounded-full text-sm font-bold ${p.highlight ? 'bg-gradient-to-r from-cyan-500 to-violet-600 text-white' : 'bg-white/5 border border-white/10 text-white'}`}>{p.cta}</Link>
            </AppleCard>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="px-4 pb-8">
        <div className="apple-card p-6">
          <h2 className="text-lg font-bold">How it works</h2>
          <ol className="mt-4 space-y-3">
            {['Create clinic workspace', 'Upload vitals / reports / images', 'Review AI differentials & evidence', 'Export SOAP & share'].map((step, i) => (
              <li key={step} className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 border border-white/10 text-xs font-bold">{i + 1}</span>
                <span className="text-sm leading-relaxed text-white/80 pt-1">{step}</span>
              </li>
            ))}
          </ol>
          <Link href="/dashboard" className="mt-6 flex h-12 items-center justify-center rounded-full bg-white text-sm font-bold text-black">Start now</Link>
        </div>
      </section>

      <footer className="px-4 pb-10">
        <div className="rounded-[28px] border border-white/5 bg-white/[0.02] p-6 text-center">
          <p className="text-sm font-bold">MediScan AI</p>
          <p className="mt-1 text-xs text-white/40">© 2026 Koustav Sarkar · Not a medical device. For decision support only.</p>
          <div className="mt-3 flex justify-center gap-4 text-xs text-white/50">
            <Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/contact">Contact</Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
