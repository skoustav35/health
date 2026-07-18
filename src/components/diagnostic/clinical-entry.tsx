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
import { staggerContainer, staggerItem, overlayVariants } from '@/lib/animations';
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

const vitalFields: Array<{
  key: keyof NumericVitals;
  label: string;
  placeholder: string;
  unit: string;
  min: number;
  max: number;
  badge: string;
}> = [
  { key: 'age', label: 'Age', placeholder: '25', unit: 'years', min: 0, max: 150, badge: 'AGE' },
  { key: 'fastingBloodSugar', label: 'Fasting Blood Sugar', placeholder: '95', unit: 'mg/dL', min: 0, max: 600, badge: 'GLU' },
  { key: 'systolicBP', label: 'Systolic BP', placeholder: '120', unit: 'mmHg', min: 50, max: 300, badge: 'SBP' },
  { key: 'diastolicBP', label: 'Diastolic BP', placeholder: '80', unit: 'mmHg', min: 30, max: 200, badge: 'DBP' },
  { key: 'heartRate', label: 'Heart Rate', placeholder: '72', unit: 'bpm', min: 20, max: 250, badge: 'HR' },
  { key: 'hba1c', label: 'HbA1c', placeholder: '5.4', unit: '%', min: 0, max: 20, badge: 'A1C' },
  { key: 'bodyTemperature', label: 'Body Temperature', placeholder: '98.6', unit: 'deg F', min: 80, max: 115, badge: 'TMP' },
  { key: 'respiratoryRate', label: 'Respiratory Rate', placeholder: '16', unit: 'br/min', min: 0, max: 60, badge: 'RR' },
  { key: 'spo2', label: 'SpO2', placeholder: '98', unit: '%', min: 0, max: 100, badge: 'O2' },
  { key: 'weightKg', label: 'Weight', placeholder: '70', unit: 'kg', min: 0, max: 500, badge: 'WT' },
];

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
    formState: { errors, isValid },
  } = useForm<VitalsFormValues>({
    resolver: zodResolver(vitalSchema),
    mode: 'onChange',
  });

  const formValues = useWatch({ control });
  const hasAnyInput = Object.values(formValues).some((value) => value !== null && value !== undefined && !Number.isNaN(value)) || images.length > 0;
  const isLocked = credits < 1;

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
        if (response.status === 402) {
          setError(errorData.message || 'Insufficient credits');
        } else if (response.status === 503) {
          setError(errorData.message || 'AI service unavailable. Credit refunded.');
        } else {
          setError(errorData.message || 'Analysis failed');
        }
        return;
      }

      const reportId = response.headers.get('x-report-id');
      const reportType = response.headers.get('x-report-type') as UnifiedReportDocument['reportType'];

      console.log(`[MediScan CLIENT] Response received | status=${response.status} | reportId=${reportId} | reportType=${reportType}`);

      if (!reportId) {
        throw new Error('Diagnostic analysis returned an incomplete report.');
      }

      // Start rendering the report immediately
      const initialReport: UnifiedReportDocument = {
        reportId: reportId,
        userId: user.uid,
        timestamp: Timestamp.now(),
        reportType: reportType || 'LAB_DIAGNOSTIC',
        diagnosticData: { currentDiagnoses: [], futureComplications: [], essentialNeededScans: [] },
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
      };

      const { consumeStructuredStream } = await import('@/lib/stream-utils');

      const finalDiagnosticData = await consumeStructuredStream<UnifiedReportDocument['diagnosticData']>(
        response,
        () => {} // No-op: we only set the report after stream completes to avoid premature tab switch
      );

      console.log(`[MediScan CLIENT] Stream consumed | type=${typeof finalDiagnosticData} | keys=`, finalDiagnosticData ? Object.keys(finalDiagnosticData) : 'null');
      console.log(`[MediScan CLIENT] currentDiagnoses count:`, (finalDiagnosticData as any)?.currentDiagnoses?.length ?? 'N/A');
      console.log(`[MediScan CLIENT] futureComplications count:`, (finalDiagnosticData as any)?.futureComplications?.length ?? 'N/A');
      console.log(`[MediScan CLIENT] essentialNeededScans count:`, (finalDiagnosticData as any)?.essentialNeededScans?.length ?? 'N/A');
      console.log(`[MediScan CLIENT] full data preview:`, JSON.stringify(finalDiagnosticData)?.substring(0, 500));

      setActiveReport({
        ...initialReport,
        diagnosticData: finalDiagnosticData,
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
        <div>
          <h2 className="bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-2xl font-bold text-transparent">
            Clinical Entry Engine
          </h2>
          <p className="mt-1 text-sm text-white/40">
            Enter patient vitals and upload medical imaging for AI-powered diagnostic analysis.
          </p>
        </div>

        <motion.div
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
          variants={staggerContainer}
          initial="initial"
          animate="animate"
          style={{ willChange: 'transform, opacity' }}
        >
          {vitalFields.map((field) => (
            <motion.div
              key={field.key}
              className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4 backdrop-blur-sm transition-all duration-300 hover:border-white/[0.15] focus-within:border-cyan-500/40 focus-within:shadow-[0_0_20px_rgba(34,211,238,0.08)]"
              variants={staggerItem}
            >
              <div className="mb-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="inline-flex min-w-10 items-center justify-center rounded-md border border-white/10 bg-white/5 px-2 py-1 text-[10px] font-bold tracking-wide text-cyan-300">
                    {field.badge}
                  </span>
                  <label className="text-xs font-medium tracking-wide text-white/50">{field.label}</label>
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
                  className={`w-full rounded-lg border bg-white/[0.03] px-3 py-2.5 text-sm text-white placeholder-white/20 outline-none transition-all duration-300 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${
                    errors[field.key] 
                      ? 'border-red-500/50 focus:border-red-500 focus:ring-1 focus:ring-red-500/20 shadow-[0_0_15px_rgba(239,68,68,0.06)]' 
                      : 'border-white/[0.08] focus:border-cyan-500/50 focus:bg-white/[0.06] focus:ring-1 focus:ring-cyan-500/20 focus:shadow-[0_0_15px_rgba(34,211,238,0.06)]'
                  }`}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-white/25">
                  {field.unit}
                </span>
              </div>
            </motion.div>
          ))}
        </motion.div>

        <motion.div
          className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-6 backdrop-blur-sm"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <ImageDropzone images={images} onImagesChange={setImages} />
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
    </div>
  );
}
