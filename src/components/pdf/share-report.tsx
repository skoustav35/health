'use client';

import React, { useState, useRef, useEffect } from 'react';
import { UnifiedReportDocument } from '@/types';
import { toPercent } from '@/lib/normalize-report';

interface Props {
  report: UnifiedReportDocument;
}

export const ShareReport = ({ report }: Props) => {
  const [copied, setCopied] = useState(false);

  const [showWaInput, setShowWaInput] = useState(false);
  const [waPhone, setWaPhone] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
    };
  }, []);
  
  // In a real app, this would be a shortened public URL
  const shareUrl = `https://mediscan.ai/report/${report.reportId}`;
  
  let summaryText = `MediScan AI Report [${report.reportId}]\n`;
  if (report.reportType === 'LAB_DIAGNOSTIC' && report.diagnosticData) {
    const topDx = report.diagnosticData.currentDiagnoses?.[0];
    if (topDx) {
      summaryText += `Primary Finding: ${topDx.condition} (${toPercent(topDx.probability)}% probability)\n`;
    }
  } else if (report.reportType === 'CLINIC_VISIT' && report.clinicData) {
    summaryText += `Assessment: ${report.clinicData?.clinicalAssessment?.suspectedPrimaryEtiology ?? 'N/A'}\n`;
  }
  summaryText += `View full report: ${shareUrl}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      copiedTimerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy', err);
    }
  };

  const handleWhatsAppToggle = () => {
    setShowWaInput(!showWaInput);
  };

  const handleWhatsAppSend = async () => {
    if (!waPhone) return;
    setIsSending(true);
    setStatus(null);
    try {
      // Get Firebase auth token from window (assuming it's available or we can just let API handle it if we have cookies, but we need Bearer token)
      // Since this component is client-side, we should import auth from firebase
      const { getAuth } = await import('firebase/auth');
      const auth = getAuth();
      const token = await auth.currentUser?.getIdToken();
      
      const res = await fetch('/api/whatsapp', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          patientPhone: waPhone,
          messageType: 'report',
          pdfUrl: shareUrl,
          reportId: report.reportId,
          messagePreview: summaryText,
        })
      });
      
      if (res.ok) {
        setStatus({ type: 'success', text: 'Report link queued to the WhatsApp workflow.' });
        setShowWaInput(false);
        setWaPhone('');
      } else {
        const data = await res.json();
        setStatus({ type: 'error', text: data.message || 'Failed to send message. Check your credits.' });
      }
    } catch {
      setStatus({ type: 'error', text: 'Error sending message.' });
    } finally {
      setIsSending(false);
    }
  };

  const handleEmail = () => {
    const subject = `MediScan AI Clinical Report - ${report.reportId}`;
    window.open(`mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(summaryText)}`, '_blank');
  };

  return (
    <div className="flex flex-col gap-3">
      {status && (
        <div className={`rounded-lg border px-3 py-2 text-xs ${
          status.type === 'success'
            ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300'
            : 'border-red-500/20 bg-red-500/10 text-red-300'
        }`}>
          {status.text}
        </div>
      )}
      <div className="flex items-center gap-2">
        <div className="text-xs text-white/50 mr-2 uppercase tracking-wider hidden sm:block">Share:</div>
        <button
          onClick={handleWhatsAppToggle}
          className={`w-9 h-9 flex items-center justify-center rounded-lg transition-colors ${showWaInput ? 'bg-[#25D366]/30 text-[#25D366]' : 'bg-[#25D366]/10 text-[#25D366] hover:bg-[#25D366]/20'}`}
          title="Share via WhatsApp API"
        >
          <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/>
          </svg>
        </button>
        
        <button
          onClick={handleEmail}
          className="w-9 h-9 flex items-center justify-center rounded-lg bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/20 transition-colors"
          title="Share via Email"
        >
          <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
          </svg>
        </button>

        <button
          onClick={handleCopy}
          className={`w-9 h-9 flex items-center justify-center rounded-lg transition-colors ${
            copied ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-white'
          }`}
          title="Copy Summary"
        >
          {copied ? (
            <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
            </svg>
          ) : (
            <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184" />
            </svg>
          )}
        </button>
      </div>
      {showWaInput && (
        <div className="flex items-center gap-2 mt-1 animate-in fade-in slide-in-from-top-2">
          <input 
            type="text" 
            placeholder="Patient phone (e.g., 9876543210)" 
            value={waPhone}
            onChange={e => setWaPhone(e.target.value)}
            className="bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white/90 focus:outline-none focus:border-[#25D366]/50 w-64"
          />
          <button 
            onClick={handleWhatsAppSend}
            disabled={isSending || !waPhone}
            className="bg-[#25D366] text-black px-4 py-1.5 rounded-lg text-sm font-semibold hover:bg-[#25D366]/90 disabled:opacity-50 transition-colors shadow-[0_0_15px_rgba(37,211,102,0.3)]"
          >
            {isSending ? '...' : 'Send'}
          </button>
        </div>
      )}
    </div>
  );
};
