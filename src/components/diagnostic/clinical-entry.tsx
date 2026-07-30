'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Timestamp } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth-store';
import { useCreditStore } from '@/store/credit-store';
import { useReportStore } from '@/store/report-store';
import { NumericVitals, ImageUpload, UnifiedReportDocument } from '@/types';
import { ImageDropzone } from './image-dropzone';
import { TemplatePicker } from './template-picker';
import { staggerItem, overlayVariants } from '@/lib/animations';
import { auth } from '@/lib/firebase';

const optionalNumber = (min: number, max: number, name: string) =>
  z.union([
    z.number().min(min, `Min ${name} is ${min}`).max(max, `Max ${name} is ${max}`),
    z.nan()
  ]).transform(n => isNaN(n) ? null : n).nullable().optional();

const vitalSchema = z.object({
  age: optionalNumber(0, 150, 'Age'),
  fastingBloodSugar: optionalNumber(0, 600, 'FBS'),
  systolicBP: optionalNumber(50, 300, 'SBP'),
  diastolicBP: optionalNumber(30, 200, 'DBP'),
  heartRate: optionalNumber(20, 250, 'HR'),
  hba1c: optionalNumber(0, 20, 'HbA1c'),
  bodyTemperature: optionalNumber(80, 115, 'Temp'),
  respiratoryRate: optionalNumber(0, 60, 'Resp Rate'),
  spo2: optionalNumber(0, 100, 'SpO2'),
  weightKg: optionalNumber(0, 500, 'Weight'),
});

type VitalsFormValues = z.infer<typeof vitalSchema>;

interface VitalField {
  key: keyof NumericVitals;
  label: string;
  placeholder: string;
  unit: string;
  min: number;
  max: number;
  badge: string;
}

const vitalGroups = [
  {
    label: 'Cardiovascular',
    gradient: 'from-rose-500 to-pink-500',
    accent: 'rose',
    glow: 'rgba(244,63,94,0.08)',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
      </svg>
    ),
    fields: [
      { key: 'systolicBP', label: 'Systolic BP', placeholder: '120', unit: 'mmHg', min: 50, max: 300, badge: 'SBP' },
      { key: 'diastolicBP', label: 'Diastolic BP', placeholder: '80', unit: 'mmHg', min: 30, max: 200, badge: 'DBP' },
      { key: 'heartRate', label: 'Heart Rate', placeholder: '72', unit: 'bpm', min: 20, max: 250, badge: 'HR' },
    ] as VitalField[],
  },
  {
    label: 'Metabolic',
    gradient: 'from-amber-500 to-orange-500',
    accent: 'amber',
    glow: 'rgba(245,158,11,0.08)',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
      </svg>
    ),
    fields: [
      { key: 'fastingBloodSugar', label: 'Fasting Blood Sugar', placeholder: '95', unit: 'mg/dL', min: 0, max: 600, badge: 'GLU' },
      { key: 'hba1c', label: 'HbA1c', placeholder: '5.4', unit: '%', min: 0, max: 20, badge: 'A1C' },
    ] as VitalField[],
  },
  {
    label: 'Respiratory',
    gradient: 'from-cyan-500 to-blue-500',
    accent: 'cyan',
    glow: 'rgba(34,211,238,0.08)',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 12c-3-2.67-5-5-5-8a5 5 0 0 1 10 0c0 3-2 5.33-5 8z" />
        <path d="M12 21a8 8 0 0 0 8-8c0-3.37-2-6.37-5-8.67" />
      </svg>
    ),
    fields: [
      { key: 'respiratoryRate', label: 'Respiratory Rate', placeholder: '16', unit: 'br/min', min: 0, max: 60, badge: 'RR' },
      { key: 'spo2', label: 'SpO2', placeholder: '98', unit: '%', min: 0, max: 100, badge: 'O2' },
    ] as VitalField[],
  },
  {
    label: 'Body',
    gradient: 'from-emerald-500 to-teal-500',
    accent: 'emerald',
    glow: 'rgba(16,185,129,0.08)',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="5" r="3" />
        <path d="M6.5 8a2 2 0 0 0-1.905 1.46L2.1 18.23A2 2 0 0 0 4 21h16a2 2 0 0 0 1.9-2.77l-2.5-8.77A2 2 0 0 0 17.5 8z" />
      </svg>
    ),
    fields: [
      { key: 'age', label: 'Age', placeholder: '25', unit: 'years', min: 0, max: 150, badge: 'AGE' },
      { key: 'bodyTemperature', label: 'Body Temperature', placeholder: '98.6', unit: '°F', min: 80, max: 115, badge: 'TMP' },
      { key: 'weightKg', label: 'Weight', placeholder: '70', unit: 'kg', min: 0, max: 500, badge: 'WT' },
    ] as VitalField[],
  },
];

const badgeColors: Record<string, string> = {
  rose: 'border-rose-500/20 bg-rose-500/10 text-rose-300',
  amber: 'border-amber-500/20 bg-amber-500/10 text-amber-300',
  cyan: 'border-cyan-500/20 bg-cyan-500/10 text-cyan-300',
  emerald: 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300',
};

const groupFocusRing: Record<string, string> = {
  rose: 'focus:border-rose-500/40 focus:ring-1 focus:ring-rose-500/15 focus:shadow-[0_0_15px_rgba(244,63,94,0.06)]',
  amber: 'focus:border-amber-500/40 focus:ring-1 focus:ring-amber-500/15 focus:shadow-[0_0_15px_rgba(245,158,11,0.06)]',
  cyan: 'focus:border-cyan-500/40 focus:ring-1 focus:ring-cyan-500/15 focus:shadow-[0_0_15px_rgba(34,211,238,0.06)]',
  emerald: 'focus:border-emerald-500/40 focus:ring-1 focus:ring-emerald-500/15 focus:shadow-[0_0_15px_rgba(16,185,129,0.06)]',
};

const accentBarColors: Record<string, string> = {
  rose: 'from-rose-500 to-pink-500',
  amber: 'from-amber-500 to-orange-500',
  cyan: 'from-cyan-500 to-blue-500',
  emerald: 'from-emerald-500 to-teal-500',
};

export function ClinicalEntry() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { credits } = useCreditStore();
  const { setActiveReport, setIsAnalyzing, isAnalyzing, setError, error } = useReportStore();
  const [images, setImages] = useState<ImageUpload[]>([]);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isValid },
  } = useForm<VitalsFormValues>({
    resolver: zodResolver(vitalSchema),
    mode: 'onChange',
  });

  const formValues = useWatch({ control });
  const hasAnyInput = Object.values(formValues).some((value) => value !== null && value !== undefined && !Number.isNaN(value)) || images.length > 0;
  const isLocked = credits < 1;

  const handleApplyTemplate = (template: any) => {
    Object.entries(template.vitals).forEach(([key, value]) => {
      setValue(key as any, value, { shouldValidate: true });
    });
    // In a real app we would also append template.symptoms to a notes field
  };

  const onSubmit = async (vitals: VitalsFormValues) => {
    if (!user || !hasAnyInput || isLocked) {
      return;
    }

    setIsAnalyzing(true);
    setError(null);

    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) {
        throw new Error('Not authenticated');
      }

      const formData = new FormData();
      formData.append('tab', 'A');
      formData.append('numericVitals', JSON.stringify(vitals));
      
      images.forEach((img) => {
        formData.append('images', img.file);
      });

      const response = await fetch('/api/predict', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errMsg = errorData.error || errorData.message || 'Analysis failed';
        if (response.status === 402) {
          setError(errMsg || 'Insufficient credits');
        } else if (response.status === 503) {
          setError(errMsg || 'AI service unavailable. Credit refunded.');
        } else {
          setError(errMsg || 'Analysis failed');
        }
        return;
      }

      const result = await response.json();
      const reportId: string = result.reportId;
      const reportType: UnifiedReportDocument['reportType'] = result.reportType || 'LAB_DIAGNOSTIC';
      const diagnosticData = result.data;

      // Diagnostic response received

      if (!reportId || !diagnosticData) {
        throw new Error('Diagnostic analysis returned an incomplete report.');
      }

      setActiveReport({
        reportId,
        userId: user.uid,
        timestamp: Timestamp.now(),
        reportType,
        diagnosticData,
        inputParameters: {
          numericVitals: {
            age: vitals.age ?? null,
            fastingBloodSugar: vitals.fastingBloodSugar ?? null,
            systolicBP: vitals.systolicBP ?? null,
            diastolicBP: vitals.diastolicBP ?? null,
            heartRate: vitals.heartRate ?? null,
            hba1c: vitals.hba1c ?? null,
            spo2: vitals.spo2 ?? null,
            bodyTemperature: vitals.bodyTemperature ?? null,
            respiratoryRate: vitals.respiratoryRate ?? null,
            weightKg: vitals.weightKg ?? null,
          },
          uploadedMedia: [],
        },
      });

    } catch (err) {
      console.error('[MediScan CLIENT] Error in diagnostic flow:', err);
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="relative">
      <AnimatePresence>
        {isLocked && (
          <motion.div
            className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-black/70 backdrop-blur-md"
            variants={overlayVariants}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            <motion.div
              className="max-w-sm rounded-2xl border border-white/[0.08] bg-white/[0.03] p-8 text-center backdrop-blur-xl"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            >
              <motion.div
                className="mb-4 text-4xl font-black text-amber-300"
                animate={{ scale: [1, 1.08, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                LOCK
              </motion.div>
              <h3 className="mb-2 text-lg font-bold text-white">0 Credits Available</h3>
              <p className="mb-5 text-sm text-white/50">Top up your credits to run a diagnostic analysis.</p>
              <motion.button
                type="button"
                onClick={() => router.push('/dashboard?tab=billing')}
                className="inline-block rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-2.5 text-sm font-bold text-black shadow-[0_0_20px_rgba(245,158,11,0.3)]"
                animate={{ scale: [1, 1.04, 1] }}
                transition={{ duration: 2.5, repeat: Infinity }}
              >
                Switch to Billing -&gt;
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-8">
        {/* Header with live completion */}
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h2 className="bg-gradient-to-r from-cyan-400 via-violet-400 to-rose-400 bg-clip-text text-2xl font-bold text-transparent">
              Clinical Entry Engine
            </h2>
            <motion.div
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-white/[0.06] bg-white/[0.03] text-[10px] font-bold tracking-wider text-white/40"
              animate={{ opacity: Object.values(formValues).filter(v => v !== null && v !== undefined && !Number.isNaN(v)).length > 0 ? 1 : 0.4 }}
            >
              <span className="text-cyan-400">{Object.values(formValues).filter(v => v !== null && v !== undefined && !Number.isNaN(v)).length}</span>
              <span>/</span>
              <span>{vitalGroups.reduce((acc, g) => acc + g.fields.length, 0)}</span>
              <span className="ml-0.5 text-white/25">FILLED</span>
            </motion.div>
          </div>
          <p className="mt-1 text-sm text-white/35">
            Enter patient vitals and upload medical imaging for AI-powered diagnostic analysis.
          </p>
          {/* Live progress bar */}
          <div className="mt-3 h-1 w-full rounded-full bg-white/[0.04] overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-cyan-500 via-violet-500 to-rose-500"
              initial={{ width: 0 }}
              animate={{
                width: `${(Object.values(formValues).filter(v => v !== null && v !== undefined && !Number.isNaN(v)).length / vitalGroups.reduce((acc, g) => acc + g.fields.length, 0)) * 100}%`
              }}
              transition={{ type: 'spring', stiffness: 100, damping: 20 }}
            />
          </div>
        </div>

        <div className="space-y-6">
          {vitalGroups.map((group, gi) => (
            <motion.div
              key={group.label}
              initial={{ opacity: 0, y: 30, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ delay: gi * 0.1, type: 'spring', stiffness: 260, damping: 24 }}
              className="relative rounded-2xl p-[1px] group/card"
            >
              {/* Gradient border */}
              <div className={`absolute inset-0 rounded-2xl bg-gradient-to-br ${group.gradient} opacity-[0.06] group-hover/card:opacity-[0.14] transition-opacity duration-500`} />

              {/* Hover glow */}
              <div
                className="absolute -inset-2 rounded-3xl opacity-0 group-hover/card:opacity-100 transition-opacity duration-700 blur-2xl -z-10"
                style={{ background: group.glow }}
              />

              <div className="relative rounded-2xl bg-gradient-to-br from-[#0c1120] to-[#0a0e1a] backdrop-blur-2xl overflow-hidden">
                {/* Left accent bar */}
                <div className={`absolute left-0 top-4 bottom-4 w-[2px] rounded-full bg-gradient-to-b ${accentBarColors[group.accent]} opacity-40 group-hover/card:opacity-80 transition-opacity duration-500`} />

                <div className="p-5 pl-6">
                  {/* Group header */}
                  <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/[0.05]">
                    <div className="flex items-center gap-3">
                      <div className={`flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br ${group.gradient} text-white/90 shadow-lg`}>
                        {group.icon}
                      </div>
                      <h3 className="text-sm font-bold text-white/70 tracking-wide">{group.label}</h3>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {group.fields.map((f) => {
                        const isFilled = formValues[f.key] !== null && formValues[f.key] !== undefined && !Number.isNaN(formValues[f.key]);
                        return (
                          <motion.div
                            key={f.key}
                            className={`h-1.5 w-1.5 rounded-full transition-colors duration-300 ${
                              isFilled ? `bg-gradient-to-r ${group.gradient}` : 'bg-white/10'
                            }`}
                            animate={isFilled ? { scale: [1, 1.4, 1] } : {}}
                            transition={{ duration: 0.3 }}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {/* Fields grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {group.fields.map((field) => {
                      const isFilled = formValues[field.key] !== null && formValues[field.key] !== undefined && !Number.isNaN(formValues[field.key]);
                      return (
                        <motion.div
                          key={field.key}
                          className={`relative rounded-xl border p-4 backdrop-blur-sm transition-all duration-300 ${
                            isFilled
                              ? `border-white/[0.12] bg-white/[0.04]`
                              : 'border-white/[0.06] bg-white/[0.02] hover:border-white/[0.10]'
                          }`}
                          variants={staggerItem}
                          layout
                        >
                          <div className="mb-2.5 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className={`inline-flex min-w-10 items-center justify-center rounded-md border px-2 py-1 text-[10px] font-bold tracking-wide ${badgeColors[group.accent]}`}>
                                {field.badge}
                              </span>
                              <label className="text-xs font-medium tracking-wide text-white/45">{field.label}</label>
                            </div>
                            {errors[field.key] && (
                              <span className="text-[10px] font-medium text-red-400 max-w-[100px] truncate" title={errors[field.key]?.message}>
                                {errors[field.key]?.message}
                              </span>
                            )}
                          </div>
                          <div className="relative">
                            <input
                              type="number"
                              step="any"
                              placeholder={field.placeholder}
                              {...register(field.key, { valueAsNumber: true })}
                              className={`w-full rounded-lg border bg-white/[0.03] px-3 py-2.5 text-sm text-white placeholder-white/15 outline-none transition-all duration-300 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${
                                errors[field.key]
                                  ? 'border-red-500/50 focus:border-red-500 focus:ring-1 focus:ring-red-500/20 shadow-[0_0_15px_rgba(239,68,68,0.06)]'
                                  : `border-white/[0.06] ${groupFocusRing[group.accent]}`
                              }`}
                            />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-medium text-white/20">
                              {field.unit}
                            </span>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <motion.div
          className="relative rounded-2xl p-[1px]"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, type: 'spring', stiffness: 260, damping: 24 }}
        >
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-violet-500/10 to-fuchsia-500/10" />
          <div className="relative rounded-2xl bg-gradient-to-br from-[#0c1120] to-[#0a0e1a] p-6 backdrop-blur-2xl overflow-hidden">
            <div className="absolute left-0 top-4 bottom-4 w-[2px] rounded-full bg-gradient-to-b from-violet-500 to-fuchsia-500 opacity-40" />
            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white/90 shadow-lg">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
                  <path d="M14 2v4a2 2 0 0 0 2 2h4" />
                  <circle cx="10" cy="13" r="2" />
                  <path d="m20 17-1.1-1.1a2 2 0 0 0-2.81 0L10 22" />
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-bold text-white/70">Medical Imaging</h3>
                <p className="text-[10px] text-white/30 uppercase tracking-wider">Upload scans, X-rays, reports</p>
              </div>
            </div>
            <ImageDropzone images={images} onImagesChange={setImages} />
          </div>
        </motion.div>

        <AnimatePresence>
          {error && (
            <motion.div
              className="rounded-xl border border-red-500/20 bg-red-500/10 px-5 py-3 text-sm text-red-400 backdrop-blur-sm"
              initial={{ opacity: 0, y: -10, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -10, filter: 'blur(4px)' }}
            >
              <div className="flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <span>{error}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Submit section */}
        <motion.div
          className="relative rounded-2xl p-[1px]"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, type: 'spring', stiffness: 260, damping: 24 }}
        >
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-cyan-500/15 via-blue-500/15 to-violet-500/15" />
          <div className="relative rounded-2xl bg-gradient-to-br from-[#0c1120] to-[#0a0e1a] p-6 backdrop-blur-2xl">
            {/* Mini summary of filled vitals */}
            {hasAnyInput && (
              <div className="flex flex-wrap gap-1.5 mb-4">
                {vitalGroups.map((group) =>
                  group.fields.map((f) => {
                    const val = formValues[f.key];
                    const isFilled = val !== null && val !== undefined && !Number.isNaN(val);
                    if (!isFilled) return null;
                    return (
                      <motion.span
                        key={f.key}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold ${badgeColors[group.accent]}`}
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0, opacity: 0 }}
                        layout
                      >
                        {f.badge}: {String(val)}
                      </motion.span>
                    );
                  })
                )}
              </div>
            )}

            <motion.button
              onClick={handleSubmit(onSubmit)}
              disabled={!hasAnyInput || !isValid || isAnalyzing || isLocked}
              className="group relative w-full overflow-hidden rounded-xl bg-gradient-to-r from-cyan-500 via-blue-500 to-violet-600 py-4 text-base font-bold text-white shadow-lg transition-all hover:shadow-xl hover:shadow-violet-500/20 disabled:cursor-not-allowed disabled:opacity-40"
              whileHover={{ scale: !hasAnyInput || isAnalyzing ? 1 : 1.01 }}
              whileTap={{ scale: !hasAnyInput || isAnalyzing ? 1 : 0.99 }}
            >
              <motion.div
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent"
                animate={{ x: ['-200%', '200%'] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
              />

              {isAnalyzing ? (
                <span className="relative flex items-center justify-center gap-3">
                  <motion.div
                    className="h-5 w-5 rounded-full border-2 border-white/30 border-t-white"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                  />
                  Analyzing patient data...
                </span>
              ) : (
                <span className="relative flex items-center justify-center gap-2">
                  <span className="rounded-md border border-white/20 bg-white/10 px-2 py-1 text-[10px] font-bold tracking-wide">LAB</span>
                  Execute Diagnostic Analysis
                  <span className="text-xs opacity-60">(1 Credit)</span>
                </span>
              )}
            </motion.button>
          </div>
        </motion.div>

        {/* Premium Entry Point */}
        <a
          href="/dashboard/premium?feature=health-score"
          className="flex items-center justify-center gap-2 py-3 rounded-xl border border-cyan-500/20 bg-gradient-to-r from-cyan-500/5 to-violet-500/5 text-sm text-cyan-400 hover:text-cyan-300 hover:border-cyan-500/40 transition-all"
        >
          <span>✦</span>
          <span>View AI Health Score Dashboard</span>
          <span className="text-[10px] text-white/30">→</span>
        </a>
      </div>
    </div>
  );
}
