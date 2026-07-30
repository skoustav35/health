'use client';

import { useState } from 'react';
import { useAuthStore } from '@/store/auth-store';
import { toast } from '@/components/ui/use-toast';

export default function SettingsPage() {
  const { dbUser } = useAuthStore();
  const [theme, setTheme] = useState('system');
  const [density, setDensity] = useState('comfortable');

  const handleExport = () => {
    toast.info('Export Started', 'Your data export is being prepared. We will email you when it is ready.');
  };

  const handleSave = () => {
    toast.success('Settings Saved', 'Your preferences have been updated successfully.');
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-8 pb-10">
      <div>
        <h1 className="text-3xl font-bold text-white tracking-tight">Settings Hub</h1>
        <p className="text-sm text-white/60 mt-1">Manage your account, preferences, and security.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Navigation Sidebar */}
        <div className="flex flex-col gap-2">
          {['Profile & Specialty', 'Appearance', 'Notifications', 'Clinic Ops', 'Security', 'Data & Export'].map((item, i) => (
            <button
              key={item}
              className={`w-full text-left px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
                i === 0 ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30' : 'text-white/60 hover:bg-white/5 hover:text-white border border-transparent'
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        {/* Content Area */}
        <div className="md:col-span-2 space-y-6">
          <div className="rounded-3xl border border-white/10 bg-[#13192b] p-6 shadow-xl">
            <h2 className="text-lg font-bold text-white mb-4">Profile & Specialty</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-white/60 mb-1 uppercase tracking-widest">Full Name</label>
                <input
                  type="text"
                  defaultValue={dbUser?.name || dbUser?.displayName || ''}
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-white focus:border-cyan-500/50 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-white/60 mb-1 uppercase tracking-widest">Specialty</label>
                <input
                  type="text"
                  defaultValue={dbUser?.specialty || ''}
                  placeholder="e.g. General Practice, Cardiology"
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-white focus:border-cyan-500/50 focus:outline-none"
                />
              </div>
              <button onClick={handleSave} className="rounded-xl bg-cyan-500 px-6 py-2 text-sm font-bold text-white transition-colors hover:bg-cyan-400">
                Save Changes
              </button>
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-[#13192b] p-6 shadow-xl">
            <h2 className="text-lg font-bold text-white mb-4">Appearance</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-white/60 mb-2 uppercase tracking-widest">Theme</label>
                <div className="flex gap-3">
                  {['light', 'dark', 'system'].map(t => (
                    <button
                      key={t}
                      onClick={() => setTheme(t)}
                      className={`px-4 py-2 rounded-xl text-sm font-semibold capitalize border ${
                        theme === t ? 'border-cyan-500 bg-cyan-500/20 text-cyan-300' : 'border-white/10 bg-white/5 text-white/60 hover:text-white'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-white/60 mb-2 uppercase tracking-widest">Density</label>
                <div className="flex gap-3">
                  {['compact', 'comfortable'].map(d => (
                    <button
                      key={d}
                      onClick={() => setDensity(d)}
                      className={`px-4 py-2 rounded-xl text-sm font-semibold capitalize border ${
                        density === d ? 'border-violet-500 bg-violet-500/20 text-violet-300' : 'border-white/10 bg-white/5 text-white/60 hover:text-white'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-[#13192b] p-6 shadow-xl">
            <h2 className="text-lg font-bold text-white mb-4">Data & Export</h2>
            <p className="text-sm text-white/60 mb-4">Download a complete copy of your case histories, patient data, and clinical notes.</p>
            <button onClick={handleExport} className="rounded-xl border border-white/20 bg-white/5 px-6 py-2 text-sm font-bold text-white transition-colors hover:bg-white/10 flex items-center gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
              </svg>
              Export as CSV / JSON
            </button>
          </div>
          
          <div className="rounded-3xl border border-white/10 bg-[#13192b] p-6 shadow-xl">
            <h2 className="text-lg font-bold text-white mb-4">Keyboard Shortcuts</h2>
            <div className="grid grid-cols-2 gap-4 text-sm text-white/80">
              <div className="flex justify-between border-b border-white/5 pb-2">
                <span>Command Palette</span>
                <kbd className="rounded border border-white/20 bg-white/5 px-1.5 py-0.5 text-xs">⌘K</kbd>
              </div>
              <div className="flex justify-between border-b border-white/5 pb-2">
                <span>Focus Mode (Chat)</span>
                <kbd className="rounded border border-white/20 bg-white/5 px-1.5 py-0.5 text-xs">Esc</kbd>
              </div>
              <div className="flex justify-between border-b border-white/5 pb-2">
                <span>New Patient</span>
                <kbd className="rounded border border-white/20 bg-white/5 px-1.5 py-0.5 text-xs">⌘N</kbd>
              </div>
              <div className="flex justify-between border-b border-white/5 pb-2">
                <span>Save Note</span>
                <kbd className="rounded border border-white/20 bg-white/5 px-1.5 py-0.5 text-xs">⌘S</kbd>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
