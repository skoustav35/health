'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';

interface CommandItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  action: () => void;
  shortcut?: string[];
}

export function CommandPalette() {
  const [isOpen, setIsOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const router = useRouter();
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setQuery('');
        setIsOpen((open) => !open);
      }
      if (e.key === 'Escape' && isOpen) {
        setQuery('');
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  React.useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      document.body.style.overflow = '';
    }
  }, [isOpen]);

  const commands: CommandItem[] = [
    { id: 'jump-diagnostic', label: 'Go to Diagnostic Lab', action: () => router.push('/dashboard/diagnostic') },
    { id: 'jump-clinic', label: 'Go to Virtual Clinic', action: () => router.push('/dashboard/clinic') },
    { id: 'jump-chat', label: 'Go to Clinical Chat', action: () => router.push('/dashboard/chat') },
    { id: 'jump-history', label: 'Go to Case History', action: () => router.push('/dashboard/history') },
    { id: 'jump-billing', label: 'Go to Billing', action: () => router.push('/dashboard/billing') },
    { id: 'jump-patients', label: 'Go to Patients', action: () => router.push('/dashboard/patients') },
    { id: 'jump-followups', label: 'Go to Follow-ups', action: () => router.push('/dashboard/follow-ups') },
    { id: 'jump-settings', label: 'Go to Settings', action: () => router.push('/dashboard/settings') },
  ];

  const filteredCommands = query === '' 
    ? commands 
    : commands.filter(cmd => cmd.label.toLowerCase().includes(query.toLowerCase()));

  const handleSelect = (cmd: CommandItem) => {
    cmd.action();
    setQuery('');
    setIsOpen(false);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <React.Fragment>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-md"
          />
          <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] pointer-events-none p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -20 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="w-full max-w-xl overflow-hidden rounded-2xl border border-cyan-500/20 bg-gradient-to-b from-[#13192b] to-[#0a0e1a] shadow-[0_0_40px_rgba(6,182,212,0.15)] pointer-events-auto"
            >
              <div className="flex items-center border-b border-white/10 px-4">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white/50">
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Type a command or search..."
                  className="w-full bg-transparent p-4 text-white placeholder-white/40 outline-none"
                />
                <div className="rounded border border-white/20 bg-white/5 px-1.5 py-0.5 text-[10px] font-medium text-white/50">
                  ESC
                </div>
              </div>
              <div className="max-h-[60vh] overflow-y-auto p-2">
                {filteredCommands.length > 0 ? (
                  <ul className="space-y-1">
                    {filteredCommands.map((cmd) => (
                      <li key={cmd.id}>
                        <button
                          onClick={() => handleSelect(cmd)}
                          className="w-full flex items-center justify-between rounded-xl px-4 py-3 text-left text-sm text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                        >
                          {cmd.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="p-8 text-center text-sm text-white/50">
                    No results found.
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </React.Fragment>
      )}
    </AnimatePresence>
  );
}
