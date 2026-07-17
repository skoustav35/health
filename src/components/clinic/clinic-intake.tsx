'use client';

import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Timestamp } from 'firebase/firestore';
import { useAuthStore } from '@/store/auth-store';
import { useCreditStore } from '@/store/credit-store';
import { useReportStore } from '@/store/report-store';
import { NumericVitals, PrescriptionUpload, UnifiedReportDocument } from '@/types';
import { staggerContainer, staggerItem, overlayVariants } from '@/lib/animations';
import { auth } from '@/lib/firebase';

const MAX_CHARS = 2000;
const MAX_FILES = 5;
const MAX_FILE_BYTES = 10 * 1024 * 1024;

const intakeVitalFields: Array<{
  key: keyof NumericVitals;
  label: string;
  unit: string;
  placeholder: string;
  min: number;
  max: number;
  badge: string;
}> = [
  { key: 'age', label: 'Age', unit: 'years', placeholder: '25', min: 0, max: 150, badge: 'AGE' },
  { key: 'heartRate', label: 'Heart Rate', unit: 'bpm', placeholder: '72', min: 20, max: 250, badge: 'HR' },
  { key: 'spo2', label: 'SpO2', unit: '%', placeholder: '98', min: 0, max: 100, badge: 'O2' },
  { key: 'bodyTemperature', label: 'Temperature', unit: 'deg F', placeholder: '98.6', min: 80, max: 115, badge: 'TMP' },
  { key: 'systolicBP', label: 'Systolic BP', unit: 'mmHg', placeholder: '120', min: 50, max: 300, badge: 'SBP' },
  { key: 'diastolicBP', label: 'Diastolic BP', unit: 'mmHg', placeholder: '80', min: 30, max: 200, badge: 'DBP' },
  { key: 'respiratoryRate', label: 'Respiratory Rate', unit: 'br/min', placeholder: '16', min: 0, max: 60, badge: 'RR' },
  { key: 'fastingBloodSugar', label: 'Fasting Sugar', unit: 'mg/dL', placeholder: '95', min: 0, max: 600, badge: 'GLU' },
];

interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  0: { transcript: string };
}

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: BrowserSpeechRecognitionResult;
  };
}

interface BrowserSpeechRecognitionErrorEvent {
  error: string;
}

interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type BrowserSpeechRecognitionConstructor = new () => BrowserSpeechRecognition;
type SpeechRecognitionWindow = Window & {
  SpeechRecognition?: BrowserSpeechRecognitionConstructor;
  webkitSpeechRecognition?: BrowserSpeechRecognitionConstructor;
};

function computeReadiness(symptoms: string, vitals: NumericVitals, fileCount: number) {
  const trimmedSymptoms = symptoms.trim();
  const vitalsCaptured = Object.values(vitals).filter((value) => value !== null).length;
  const symptomScore = Math.min(45, Math.round(trimmedSymptoms.length / 12));
  const vitalsScore = Math.min(35, vitalsCaptured * 4);
  const fileScore = Math.min(20, fileCount * 5);
  const score = symptomScore + vitalsScore + fileScore;

  const suggestions: string[] = [];
  if (!trimmedSymptoms) {
    suggestions.push('Add a symptom summary before submitting.');
  } else if (trimmedSymptoms.length < 80) {
    suggestions.push('Add onset, severity, and duration for a stronger intake.');
  }
  if (vitalsCaptured < 3) {
    suggestions.push('Capture at least three vitals to improve triage accuracy.');
  }
  if (fileCount === 0) {
    suggestions.push('Attach a prescription or scan when available.');
  }

  return {
    score,
    vitalsCaptured,
    suggestions,
  };
}

function deriveUrgencySignals(symptoms: string, vitals: NumericVitals) {
  const lowerSymptoms = symptoms.toLowerCase();
  const signals: string[] = [];

  if (/\bchest pain\b|\bshortness of breath\b|\bunresponsive\b|\bseizure\b/.test(lowerSymptoms)) {
    signals.push('Red-flag symptoms detected in the intake text.');
  }
  if (vitals.spo2 !== null && vitals.spo2 < 94) {
    signals.push('Low oxygen saturation may require urgent review.');
  }
  if (vitals.bodyTemperature !== null && vitals.bodyTemperature >= 100.4) {
    signals.push('Fever is present in structured vitals.');
  }
  if (
    (vitals.systolicBP !== null && vitals.systolicBP >= 160) ||
    (vitals.diastolicBP !== null && vitals.diastolicBP >= 100)
  ) {
    signals.push('Blood pressure is in a high-risk range.');
  }
  if (vitals.heartRate !== null && vitals.heartRate > 110) {
    signals.push('Heart rate is elevated above a typical resting range.');
  }

  return signals;
}

export function ClinicIntake() {
  const { user } = useAuthStore();
  const { credits } = useCreditStore();
  const { setActiveReport, setClinicSubTab } = useReportStore();

  const [symptoms, setSymptoms] = useState('');
  const [vitals, setVitals] = useState<NumericVitals>({
    age: null,
    fastingBloodSugar: null,
    systolicBP: null,
    diastolicBP: null,
    heartRate: null,
    hba1c: null,
    bodyTemperature: null,
    respiratoryRate: null,
    spo2: null,
    weightKg: null,
  });
  const [prescriptionFiles, setPrescriptionFiles] = useState<PrescriptionUpload[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [language, setLanguage] = useState('en-IN');
  const fileInputRef = useRef<HTMLInputElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const speechWindow = window as SpeechRecognitionWindow;
      const SpeechRecognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
      if (SpeechRecognition) {
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = true;
        recognitionRef.current.interimResults = true;

        recognitionRef.current.onresult = (event: BrowserSpeechRecognitionEvent) => {
          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            const result = event.results[i];
            const transcript = result[0]?.transcript ?? '';
            if (result.isFinal && transcript) {
              setSymptoms((prev) => `${prev} ${transcript}`.trim().slice(0, MAX_CHARS));
            }
          }
        };

        recognitionRef.current.onerror = (event: BrowserSpeechRecognitionErrorEvent) => {
          console.error('Speech recognition error', event.error);
          setIsListening(false);
        };

        recognitionRef.current.onend = () => {
          setIsListening(false);
        };
      }
    }
  }, []);

  const toggleDictation = () => {
    if (!recognitionRef.current) {
      setError('Voice dictation is not supported in this browser.');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    try {
      recognitionRef.current.lang = language;
      recognitionRef.current.start();
      setIsListening(true);
    } catch (err) {
      console.error(err);
    }
  };

  const isLocked = credits < 1;
  const canSubmit = symptoms.trim().length > 0;
  const charCount = symptoms.length;
  const wordCount = symptoms.trim() === '' ? 0 : symptoms.trim().split(/\s+/).length;

  const readiness = useMemo(() => computeReadiness(symptoms, vitals, prescriptionFiles.length), [symptoms, vitals, prescriptionFiles.length]);
  const urgencySignals = useMemo(() => deriveUrgencySignals(symptoms, vitals), [symptoms, vitals]);

  const updateVital = (key: keyof NumericVitals, value: string) => {
    setVitals((prev) => ({
      ...prev,
      [key]: value === '' ? null : parseFloat(value),
    }));
  };

  const processFiles = useCallback(
    (files: FileList | File[]) => {
      const fileArray = Array.from(files).slice(0, MAX_FILES - prescriptionFiles.length);
      const oversizedFile = fileArray.find((file) => file.size > MAX_FILE_BYTES);
      if (oversizedFile) {
        setError(`${oversizedFile.name} is larger than 10 MB.`);
        return;
      }

      const validFiles = fileArray.filter((file) => file.type.startsWith('image/') || file.type === 'application/pdf');
      if (validFiles.length !== fileArray.length) {
        setError('Only image and PDF files are supported.');
      }

      validFiles.forEach((file) => {
        const reader = new FileReader();
        reader.onload = () => {
          const base64Full = reader.result as string;
          const base64Data = base64Full.split(',')[1] || base64Full;

          const upload: PrescriptionUpload = {
            file,
            preview: file.type.startsWith('image/') ? base64Full : '',
            base64: base64Data,
            id: crypto.randomUUID(),
            fileName: file.name,
            mimeType: file.type,
          };

          setPrescriptionFiles((prev) => [...prev, upload].slice(0, MAX_FILES));
        };
        reader.readAsDataURL(file);
      });
    },
    [prescriptionFiles.length]
  );

  const removeFile = (id: string) => {
    setPrescriptionFiles((prev) => prev.filter((file) => file.id !== id));
  };

  const handleDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    setIsDragging(false);
    processFiles(event.dataTransfer.files);
  }, [processFiles]);

  const handleSubmit = async () => {
    if (!user || !canSubmit || isLocked || isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) {
        throw new Error('Not authenticated');
      }

      const formData = new FormData();
      formData.append('tab', 'D');
      formData.append('rawSymptomsText', symptoms);
      formData.append('numericVitals', JSON.stringify(vitals));
      
      prescriptionFiles.forEach((file) => {
        formData.append('images', file.file);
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
          setError(errorData.message || 'Clinical consultation failed');
        }
        return;
      }

      const reportId = response.headers.get('x-report-id');
      const reportType = response.headers.get('x-report-type') as UnifiedReportDocument['reportType'];

      if (!reportId) {
        throw new Error('Clinical consultation returned an incomplete report.');
      }

      const initialReport: UnifiedReportDocument = {
        reportId: reportId,
        userId: user.uid,
        timestamp: Timestamp.now(),
        reportType: reportType || 'CLINIC_VISIT',
        clinicData: {
          clinicalAssessment: { summary: '', suspectedPrimaryEtiology: '', globalConfidenceScore: 0 },
          therapeuticInterventions: [],
          diagnosticRequirements: [],
          specialistReferrals: []
        },
        inputParameters: {
          numericVitals: vitals,
          rawSymptomsText: symptoms,
          uploadedMedia: [],
        },
      };

      setIsSubmitting(false);
      setIsAnalyzing(true);
      setAnalysisProgress('Initializing AI clinical analysis...');

      const { consumeStructuredStream } = await import('@/lib/stream-utils');

      let hasReceivedData = false;

      const finalClinicData = await consumeStructuredStream<UnifiedReportDocument['clinicData']>(
        response,
        (partialData) => {
          if (!hasReceivedData) {
            hasReceivedData = true;
            setAnalysisProgress('Streaming clinical data...');
          }
          setActiveReport({
            ...initialReport,
            clinicData: partialData as UnifiedReportDocument['clinicData'],
          });
        }
      );

      const completedReport = {
        ...initialReport,
        clinicData: finalClinicData,
      };

      setActiveReport(completedReport);
      setIsAnalyzing(false);
      setClinicSubTab('results');
    } catch (err) {
      setIsAnalyzing(false);
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsSubmitting(false);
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
              <p className="mb-5 text-sm text-white/50">Top up your credits to initiate a clinical consultation.</p>
              <motion.button
                type="button"
                onClick={() => window.location.assign('/dashboard?tab=billing')}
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

      <AnimatePresence>
        {isAnalyzing && (
          <motion.div
            className="absolute inset-0 z-30 flex items-center justify-center rounded-2xl bg-black/80 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="max-w-sm rounded-2xl border border-cyan-500/20 bg-white/[0.03] p-8 text-center backdrop-blur-xl"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            >
              <motion.div
                className="mx-auto mb-4 h-12 w-12 rounded-full border-2 border-cyan-500/30 border-t-cyan-400"
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              />
              <h3 className="mb-2 text-lg font-bold text-cyan-300">Analyzing Patient Data</h3>
              <p className="text-sm text-white/50">{analysisProgress || 'Processing your clinical consultation...'}</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div className="space-y-8" variants={staggerContainer} initial="initial" animate="animate">
        <motion.div variants={staggerItem}>
          <h2 className="bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-2xl font-bold text-transparent">
            Patient Intake Console
          </h2>
          <p className="mt-1 text-sm text-white/40">
            Symptoms are required. Structured vitals and supporting documents help the model deliver a better consultation.
          </p>
        </motion.div>

        <motion.div
          className="grid grid-cols-1 gap-4 xl:grid-cols-[1.2fr_0.8fr]"
          variants={staggerItem}
        >
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-6 backdrop-blur-sm">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="inline-flex min-w-10 items-center justify-center rounded-md border border-white/10 bg-white/5 px-2 py-1 text-[10px] font-bold tracking-wide text-cyan-300">
                  NOTE
                </span>
                <label className="text-sm font-medium tracking-wide text-white/60">Symptom Description</label>
              </div>
              <div className="flex items-center gap-2">
                <select 
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  disabled={isListening}
                  className="bg-black/40 border border-white/10 rounded-md px-2 py-1 text-xs text-white/60 focus:outline-none focus:border-cyan-500/50 disabled:opacity-50"
                >
                  <option value="en-IN">English (India)</option>
                  <option value="hi-IN">Hindi (हिंदी)</option>
                  <option value="te-IN">Telugu (తెలుగు)</option>
                  <option value="ta-IN">Tamil (தமிழ்)</option>
                  <option value="mr-IN">Marathi (मराठी)</option>
                  <option value="bn-IN">Bengali (বাংলা)</option>
                </select>
                <motion.button
                  onClick={toggleDictation}
                  className={`rounded-full border px-3 py-1.5 text-xs font-bold transition-all ${
                    isListening
                      ? 'border-red-500/40 bg-red-500/20 text-red-400 shadow-[0_0_15px_rgba(239,68,68,0.3)]'
                      : 'border-white/[0.1] bg-white/[0.05] text-white/50 hover:bg-white/[0.1] hover:text-white'
                  }`}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  {isListening ? 'Listening...' : 'Dictate'}
                </motion.button>
              </div>
            </div>

            <textarea
              className="clinic-textarea min-h-[180px] w-full resize-y rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-3.5 text-sm text-white placeholder-white/20 outline-none transition-all duration-300 focus:border-cyan-500/50 focus:bg-white/[0.06] focus:ring-1 focus:ring-cyan-500/20 focus:shadow-[0_0_15px_rgba(34,211,238,0.06)]"
              placeholder="Describe the patient's symptoms, onset, duration, severity, and relevant medical history..."
              value={symptoms}
              onChange={(event) => {
                if (event.target.value.length <= MAX_CHARS) {
                  setSymptoms(event.target.value);
                }
              }}
              maxLength={MAX_CHARS}
            />

            <div className="mt-2.5 flex items-center justify-between px-1">
              <span className="text-[10px] font-medium text-white/30">
                {wordCount} {wordCount === 1 ? 'word' : 'words'}
              </span>
              <span className={`text-[10px] font-medium tabular-nums ${charCount > MAX_CHARS * 0.9 ? 'text-amber-400/80' : 'text-white/30'}`}>
                {charCount} / {MAX_CHARS}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-6 backdrop-blur-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300/80">Readiness Score</p>
                <h3 className="mt-1 text-3xl font-black text-white">{readiness.score}<span className="text-base text-white/30">/100</span></h3>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-right">
                <p className="text-[10px] uppercase tracking-wide text-white/40">Vitals</p>
                <p className="text-sm font-semibold text-white">{readiness.vitalsCaptured} captured</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-4 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-white/45">Planner Tips</p>
                <div className="mt-2 space-y-2">
                  {(readiness.suggestions.length > 0 ? readiness.suggestions : ['This intake is well structured and ready for review.']).map((suggestion) => (
                    <p key={suggestion} className="text-xs leading-relaxed text-white/65">
                      {suggestion}
                    </p>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-amber-500/15 bg-amber-500/5 px-4 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-300/70">Urgency Signals</p>
                <div className="mt-2 space-y-2">
                  {(urgencySignals.length > 0 ? urgencySignals : ['No obvious high-risk signal detected from the structured intake yet.']).map((signal) => (
                    <p key={signal} className="text-xs leading-relaxed text-white/65">
                      {signal}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        <motion.div
          className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-6 backdrop-blur-sm"
          variants={staggerItem}
        >
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-white/90">Structured Vitals</h3>
              <p className="mt-1 text-sm text-white/45">Optional, but strongly recommended for better triage and more reliable care suggestions.</p>
            </div>
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-white/45">
              Optional
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {intakeVitalFields.map((field) => (
              <div
                key={field.key}
                className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4 transition-all duration-300 focus-within:border-cyan-500/40"
              >
                <div className="mb-2 flex items-center gap-2">
                  <span className="inline-flex min-w-10 items-center justify-center rounded-md border border-white/10 bg-white/5 px-2 py-1 text-[10px] font-bold tracking-wide text-cyan-300">
                    {field.badge}
                  </span>
                  <label className="text-xs font-medium tracking-wide text-white/55">{field.label}</label>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    step="any"
                    min={field.min}
                    max={field.max}
                    value={vitals[field.key] ?? ''}
                    onChange={(event) => updateVital(field.key, event.target.value)}
                    placeholder={field.placeholder}
                    className="w-full rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-2.5 text-sm text-white placeholder-white/20 outline-none transition-all duration-300 focus:border-cyan-500/50 focus:bg-white/[0.06] focus:ring-1 focus:ring-cyan-500/20"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-medium text-white/25">
                    {field.unit}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-6 backdrop-blur-sm"
          variants={staggerItem}
        >
          <div className="mb-3 flex items-center gap-2">
            <span className="inline-flex min-w-10 items-center justify-center rounded-md border border-white/10 bg-white/5 px-2 py-1 text-[10px] font-bold tracking-wide text-cyan-300">
              DOCS
            </span>
            <label className="text-sm font-medium tracking-wide text-white/60">Prescription / Document Uploads</label>
            <span className="ml-auto text-[10px] text-white/25">
              {prescriptionFiles.length} / {MAX_FILES}
            </span>
          </div>

          <motion.div
            className={`relative cursor-pointer rounded-2xl border-2 p-8 text-center transition-all duration-300 ${
              isDragging
                ? 'border-solid border-cyan-400/60 bg-cyan-500/[0.05] shadow-[0_0_30px_rgba(34,211,238,0.1)]'
                : 'border-dashed border-white/[0.1] bg-white/[0.02] hover:border-white/[0.2] hover:bg-white/[0.04]'
            }`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            whileHover={{ scale: 1.005 }}
            whileTap={{ scale: 0.995 }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,application/pdf"
              multiple
              className="hidden"
              onChange={(event) => event.target.files && processFiles(event.target.files)}
            />

            <div className="mb-3 text-4xl font-black tracking-[0.2em] text-white/20">PDF</div>
            <p className="text-sm text-white/50">{isDragging ? 'Drop files here...' : 'Drag and drop prescriptions or click to browse'}</p>
            <p className="mt-1 text-xs text-white/25">PDF, JPG, PNG | Max {MAX_FILES} files | 10MB each</p>

            {prescriptionFiles.length >= MAX_FILES && (
              <p className="mt-2 text-xs text-amber-400">Maximum number of files reached.</p>
            )}

            <AnimatePresence>
              {isDragging && (
                <motion.div
                  className="pointer-events-none absolute inset-0 rounded-2xl border-2 border-cyan-400/30"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0.3, 0.6, 0.3] }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                />
              )}
            </AnimatePresence>
          </motion.div>

          <AnimatePresence mode="popLayout">
            {prescriptionFiles.length > 0 && (
              <motion.div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                {prescriptionFiles.map((file) => (
                  <motion.div
                    key={file.id}
                    className="relative flex gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3 backdrop-blur-sm"
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.2 } }}
                    transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                    layout
                  >
                    <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white/[0.05]">
                      {file.mimeType.startsWith('image/') && file.preview ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={file.preview} alt={file.fileName} className="h-full w-full object-cover" />
                      ) : (
                        <span className="text-xs font-black tracking-[0.2em] text-red-300/80">PDF</span>
                      )}
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col justify-center">
                      <p className="truncate text-xs font-medium text-white/60">{file.fileName}</p>
                      <p className="text-[10px] text-white/30">{(file.file.size / 1024 / 1024).toFixed(2)} MB</p>
                      <p className="mt-0.5 text-[10px] text-white/20">
                        {file.mimeType.startsWith('image/') ? 'Image upload' : 'Document upload'}
                      </p>
                    </div>

                    <motion.button
                      className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500/80 text-[10px] text-white shadow-md"
                      onClick={(event) => {
                        event.stopPropagation();
                        removeFile(file.id);
                      }}
                      whileHover={{ scale: 1.2 }}
                      whileTap={{ scale: 0.9 }}
                    >
                      X
                    </motion.button>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        <motion.div className="rounded-lg border border-amber-500/15 bg-amber-500/5 px-4 py-2.5" variants={staggerItem}>
          <p className="text-[10px] leading-relaxed text-amber-400/70">
            AI-generated consultation advice is for decision support only. All diagnoses, prescriptions, and treatment plans must be reviewed and authorized by a licensed medical practitioner before implementation.
          </p>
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
          onClick={handleSubmit}
          disabled={!canSubmit || isSubmitting || isLocked}
          className="group relative w-full overflow-hidden rounded-xl bg-gradient-to-r from-cyan-500 via-blue-500 to-violet-600 py-4 text-base font-bold text-white shadow-lg transition-all hover:shadow-xl hover:shadow-violet-500/20 disabled:cursor-not-allowed disabled:opacity-40"
          whileHover={{ scale: !canSubmit || isSubmitting ? 1 : 1.01 }}
          whileTap={{ scale: !canSubmit || isSubmitting ? 1 : 0.99 }}
          variants={staggerItem}
        >
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent"
            animate={{ x: ['-200%', '200%'] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
          />

          {isSubmitting ? (
            <span className="relative flex items-center justify-center gap-3">
              <motion.div
                className="h-5 w-5 rounded-full border-2 border-white/30 border-t-white"
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              />
              Initiating clinical consultation...
            </span>
          ) : (
            <span className="relative flex items-center justify-center gap-2">
              <span className="rounded-md border border-white/20 bg-white/10 px-2 py-1 text-[10px] font-bold tracking-wide">CLN</span>
              Initiate AI Clinical Consultation
              <span className="text-xs opacity-60">(1 Credit)</span>
            </span>
          )}
        </motion.button>
      </motion.div>
    </div>
  );
}
