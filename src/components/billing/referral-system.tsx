'use client';

import React, { useMemo, useState } from 'react';
import { useAuthStore } from '@/store/auth-store';
import {
  buildReferralEmailSubject,
  buildReferralPitch,
  CLINIC_PROFILE_OPTIONS,
  GROWTH_CITY_OPTIONS,
  type ClinicProfile,
  type GrowthCity,
} from '@/lib/growth-utils';

export const ReferralSystem = () => {
  const { user } = useAuthStore();
  const [copied, setCopied] = useState(false);
  const [copiedPitch, setCopiedPitch] = useState(false);
  const [city, setCity] = useState<GrowthCity>('Mumbai');
  const [clinicProfile, setClinicProfile] = useState<ClinicProfile>('multi-doctor clinic');

  const referralCode = user?.uid ? user.uid.substring(0, 8).toUpperCase() : 'LOGIN-REQ';
  const referralLink = `${typeof window !== 'undefined' ? window.location.origin : 'https://mediscan-pink.vercel.app'}/join?ref=${referralCode}`;
  const outreachPitch = useMemo(() => {
    return buildReferralPitch({
      city,
      clinicProfile,
      referralLink,
      senderName: user?.displayName || user?.email || null,
    });
  }, [city, clinicProfile, referralLink, user?.displayName, user?.email]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text:', err);
    }
  };

  const handleCopyPitch = async () => {
    try {
      await navigator.clipboard.writeText(outreachPitch);
      setCopiedPitch(true);
      setTimeout(() => setCopiedPitch(false), 2000);
    } catch (err) {
      console.error('Failed to copy pitch:', err);
    }
  };

  const handleWhatsApp = () => {
    const text = encodeURIComponent(outreachPitch);
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  const handleEmail = () => {
    const subject = encodeURIComponent(buildReferralEmailSubject({ city, clinicProfile }));
    window.open(`mailto:?subject=${subject}&body=${encodeURIComponent(outreachPitch)}`, '_blank');
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 p-4 md:p-6">
      <div className="overflow-hidden rounded-2xl border border-cyan-500/20 bg-[#0b1324] shadow-[0_0_50px_rgba(34,211,238,0.08)]">
        <div className="relative overflow-hidden border-b border-white/5 bg-gradient-to-r from-cyan-900/40 to-violet-900/40 p-8 text-center">
          <div className="absolute right-0 top-0 h-64 w-64 translate-x-1/3 -translate-y-1/2 rounded-full bg-cyan-500/10 blur-3xl" />

          <h2 className="relative z-10 mb-2 text-3xl font-bold text-white">Referral Program</h2>
          <p className="relative z-10 mx-auto mb-6 max-w-md text-cyan-200/80">
            Share your invite link now. For every doctor that signs up with your link, you&apos;ll automatically earn 5 bonus credits! They&apos;ll get an extra 2 credits as well.
          </p>

          <div className="relative z-10 mx-auto flex max-w-md items-center rounded-xl border border-white/10 bg-black/40 p-2 backdrop-blur-md">
            <div className="flex-1 truncate px-4 py-2 font-mono text-sm text-white sm:text-base">
              {referralLink}
            </div>
            <button
              onClick={handleCopy}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition-all ${copied ? 'bg-emerald-500 text-white' : 'bg-white/10 text-white hover:bg-white/20'}`}
            >
              {copied ? 'Copied' : 'Copy Link'}
            </button>
          </div>

          <div className="relative z-10 mt-4 flex justify-center gap-3">
            <button
              onClick={handleWhatsApp}
              className="flex items-center gap-2 rounded-lg border border-[#25D366]/30 bg-[#25D366]/20 px-4 py-2 text-sm font-medium text-[#25D366] transition-colors hover:bg-[#25D366]/30"
            >
              Share on WhatsApp
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 p-8 md:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <div className="text-xs uppercase tracking-[0.2em] text-white/35">Step 1</div>
            <h3 className="mt-2 text-lg font-semibold text-white">Share your link</h3>
            <p className="mt-2 text-sm leading-relaxed text-white/55">Send it to doctors or clinic owners evaluating AI-assisted workflows.</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <div className="text-xs uppercase tracking-[0.2em] text-white/35">Step 2</div>
            <h3 className="mt-2 text-lg font-semibold text-white">They activate a clinic</h3>
            <p className="mt-2 text-sm leading-relaxed text-white/55">Referrals are most valuable when they create a clinic and complete their first live workflow.</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <div className="text-xs uppercase tracking-[0.2em] text-white/35">Step 3</div>
            <h3 className="mt-2 text-lg font-semibold text-white">Earn automatic rewards</h3>
            <p className="mt-2 text-sm leading-relaxed text-white/55">You automatically earn 5 bonus credits the moment they create their account.</p>
          </div>
        </div>

        <div className="border-t border-white/5 p-8">
          <div className="mb-5">
            <h3 className="text-xl font-semibold text-white">Outreach Kit</h3>
            <p className="mt-2 text-sm leading-relaxed text-white/55">
              Personalize a city-specific referral pitch for clinic owners. Use this kit to craft the perfect message to invite peers to the platform.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <span className="text-xs uppercase tracking-[0.2em] text-white/35">Target city</span>
              <select
                value={city}
                onChange={(event) => setCity(event.target.value as GrowthCity)}
                className="mt-3 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white outline-none transition-all focus:border-cyan-500/50"
              >
                {GROWTH_CITY_OPTIONS.map((option) => (
                  <option key={option} value={option} className="bg-[#0a0e1a]">
                    {option}
                  </option>
                ))}
              </select>
            </label>

            <label className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <span className="text-xs uppercase tracking-[0.2em] text-white/35">Clinic profile</span>
              <select
                value={clinicProfile}
                onChange={(event) => setClinicProfile(event.target.value as ClinicProfile)}
                className="mt-3 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm capitalize text-white outline-none transition-all focus:border-cyan-500/50"
              >
                {CLINIC_PROFILE_OPTIONS.map((option) => (
                  <option key={option} value={option} className="bg-[#0a0e1a] capitalize">
                    {option}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-5 rounded-2xl border border-white/10 bg-black/20 p-5">
            <p className="text-xs uppercase tracking-[0.2em] text-white/35">Preview</p>
            <pre className="mt-3 whitespace-pre-wrap font-sans text-sm leading-6 text-white/75">{outreachPitch}</pre>

            <div className="mt-4 flex flex-wrap gap-3">
              <button
                onClick={handleCopyPitch}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition-all ${copiedPitch ? 'bg-emerald-500 text-white' : 'bg-white/10 text-white hover:bg-white/20'}`}
              >
                {copiedPitch ? 'Pitch copied' : 'Copy pitch'}
              </button>
              <button
                onClick={handleWhatsApp}
                className="rounded-lg border border-[#25D366]/30 bg-[#25D366]/20 px-4 py-2 text-sm font-medium text-[#25D366] transition-colors hover:bg-[#25D366]/30"
              >
                Send via WhatsApp
              </button>
              <button
                onClick={handleEmail}
                className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-4 py-2 text-sm font-medium text-cyan-300 transition-colors hover:bg-cyan-500/20"
              >
                Draft email
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
