'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { getAuth } from 'firebase/auth';

interface ClinicBranding {
  clinicName: string;
  logoUrl?: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  footerText: string;
  tagline?: string;
  reportHeader?: string;
  reportFooter?: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  licenseNumber?: string;
}

export default function ClinicBrandingEditor() {
  const [branding, setBranding] = useState<ClinicBranding>({
    clinicName: '',
    primaryColor: '#06b6d4',
    secondaryColor: '#8b5cf6',
    accentColor: '#10b981',
    footerText: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [isCustom, setIsCustom] = useState(false);

  useEffect(() => {
    async function fetchBranding() {
      try {
        const auth = getAuth();
        const token = auth.currentUser ? await auth.currentUser.getIdToken() : '';
        const res = await fetch('/api/clinic-branding', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setBranding(data.branding);
          setIsCustom(data.isCustom);
        }
      } catch { /* silent */ }
      setLoading(false);
    }
    fetchBranding();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const auth = getAuth();
      const token = auth.currentUser ? await auth.currentUser.getIdToken() : '';
      const res = await fetch('/api/clinic-branding', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(branding),
      });
      if (res.ok) {
        setSaved(true);
        setIsCustom(true);
        setTimeout(() => setSaved(false), 3000);
      }
    } catch { /* silent */ }
    setSaving(false);
  };

  const update = (field: keyof ClinicBranding, value: string) => {
    setBranding(prev => ({ ...prev, [field]: value }));
    setSaved(false);
  };

  if (loading) {
    return (
      <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 backdrop-blur-sm animate-pulse">
        <div className="space-y-4">
          <div className="h-5 w-40 bg-white/5 rounded" />
          <div className="h-10 bg-white/5 rounded-lg" />
          <div className="grid grid-cols-3 gap-3">
            {[1, 2, 3].map(i => <div key={i} className="h-10 bg-white/5 rounded-lg" />)}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-white">Clinic Branding</h3>
          <p className="text-xs text-white/40">Customize reports and patient-facing materials</p>
        </div>
        {!isCustom && (
          <span className="px-2 py-1 rounded-full text-[10px] bg-gradient-to-r from-amber-500/30 to-orange-500/30 text-amber-300">
            PREMIUM
          </span>
        )}
      </div>

      <div className="space-y-5">
        {/* Clinic Identity */}
        <div className="space-y-3">
          <p className="text-xs font-medium text-white/50 uppercase tracking-wider">Identity</p>
          <input
            type="text"
            placeholder="Clinic Name"
            value={branding.clinicName}
            onChange={(e) => update('clinicName', e.target.value)}
            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-cyan-500/50"
          />
          <input
            type="text"
            placeholder="Tagline (optional)"
            value={branding.tagline || ''}
            onChange={(e) => update('tagline', e.target.value)}
            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-cyan-500/50"
          />
          <input
            type="url"
            placeholder="Logo URL (optional)"
            value={branding.logoUrl || ''}
            onChange={(e) => update('logoUrl', e.target.value)}
            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-cyan-500/50"
          />
        </div>

        {/* Colors */}
        <div className="space-y-3">
          <p className="text-xs font-medium text-white/50 uppercase tracking-wider">Colors</p>
          <div className="grid grid-cols-3 gap-3">
            {[
              { field: 'primaryColor' as const, label: 'Primary' },
              { field: 'secondaryColor' as const, label: 'Secondary' },
              { field: 'accentColor' as const, label: 'Accent' },
            ].map(({ field, label }) => (
              <div key={field}>
                <label className="text-[10px] text-white/40 mb-1 block">{label}</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={branding[field]}
                    onChange={(e) => update(field, e.target.value)}
                    className="w-8 h-8 rounded border border-white/10 cursor-pointer bg-transparent"
                  />
                  <input
                    type="text"
                    value={branding[field]}
                    onChange={(e) => update(field, e.target.value)}
                    className="flex-1 px-2 py-1.5 bg-white/5 border border-white/10 rounded text-xs text-white font-mono"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Report Text */}
        <div className="space-y-3">
          <p className="text-xs font-medium text-white/50 uppercase tracking-wider">Report Content</p>
          <textarea
            placeholder="Report header text (appears at top of PDF reports)"
            value={branding.reportHeader || ''}
            onChange={(e) => update('reportHeader', e.target.value)}
            rows={2}
            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-cyan-500/50 resize-none"
          />
          <textarea
            placeholder="Report footer / disclaimer"
            value={branding.footerText}
            onChange={(e) => update('footerText', e.target.value)}
            rows={3}
            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-cyan-500/50 resize-none"
          />
          <textarea
            placeholder="Additional report footer text (optional)"
            value={branding.reportFooter || ''}
            onChange={(e) => update('reportFooter', e.target.value)}
            rows={2}
            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-cyan-500/50 resize-none"
          />
        </div>

        {/* Contact Info */}
        <div className="space-y-3">
          <p className="text-xs font-medium text-white/50 uppercase tracking-wider">Contact</p>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="Address"
              value={branding.address || ''}
              onChange={(e) => update('address', e.target.value)}
              className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-cyan-500/50"
            />
            <input
              type="tel"
              placeholder="Phone"
              value={branding.phone || ''}
              onChange={(e) => update('phone', e.target.value)}
              className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-cyan-500/50"
            />
            <input
              type="email"
              placeholder="Email"
              value={branding.email || ''}
              onChange={(e) => update('email', e.target.value)}
              className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-cyan-500/50"
            />
            <input
              type="text"
              placeholder="License Number"
              value={branding.licenseNumber || ''}
              onChange={(e) => update('licenseNumber', e.target.value)}
              className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-cyan-500/50"
            />
          </div>
        </div>

        {/* Preview */}
        <div className="space-y-3">
          <p className="text-xs font-medium text-white/50 uppercase tracking-wider">Preview</p>
          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
            <div className="flex items-center gap-3 mb-3">
              {branding.logoUrl && (
                <img src={branding.logoUrl} alt="Logo" className="w-8 h-8 rounded object-contain" />
              )}
              <div>
                <p className="text-sm font-semibold" style={{ color: branding.primaryColor }}>
                  {branding.clinicName || 'Clinic Name'}
                </p>
                {branding.tagline && (
                  <p className="text-[10px] text-white/40">{branding.tagline}</p>
                )}
              </div>
            </div>
            <div className="h-1 w-full rounded-full mb-3" style={{
              background: `linear-gradient(to right, ${branding.primaryColor}, ${branding.secondaryColor}, ${branding.accentColor})`
            }} />
            <p className="text-[10px] text-white/30">{branding.footerText}</p>
          </div>
        </div>

        {/* Save */}
        <motion.button
          onClick={handleSave}
          disabled={saving || !branding.clinicName.trim()}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-500 text-white font-medium text-sm hover:opacity-90 transition-opacity disabled:opacity-50"
          whileTap={{ scale: 0.98 }}
        >
          {saving ? 'Saving...' : saved ? 'Saved!' : 'Save Branding'}
        </motion.button>
      </div>
    </div>
  );
}
