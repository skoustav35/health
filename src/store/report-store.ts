'use client';

import { create } from 'zustand';
import { UnifiedReportDocument, DiagnosticSubTab, ClinicSubTab } from '@/types';

interface ReportState {
  // Active report (from current analysis)
  activeReport: UnifiedReportDocument | null;
  
  // Historical reports
  historicalReports: UnifiedReportDocument[];
  selectedHistoricalReport: UnifiedReportDocument | null;
  
  // UI state
  isAnalyzing: boolean;
  diagnosticSubTab: DiagnosticSubTab;
  clinicSubTab: ClinicSubTab;
  error: string | null;
  
  // Actions
  setActiveReport: (report: UnifiedReportDocument | null) => void;
  setHistoricalReports: (reports: UnifiedReportDocument[]) => void;
  setSelectedHistoricalReport: (report: UnifiedReportDocument | null) => void;
  setIsAnalyzing: (analyzing: boolean) => void;
  setDiagnosticSubTab: (tab: DiagnosticSubTab) => void;
  setClinicSubTab: (tab: ClinicSubTab) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

export const useReportStore = create<ReportState>((set) => ({
  activeReport: null,
  historicalReports: [],
  selectedHistoricalReport: null,
  isAnalyzing: false,
  diagnosticSubTab: 'entry',
  clinicSubTab: 'dashboard',
  error: null,
  
  setActiveReport: (report) => set({ activeReport: report, diagnosticSubTab: report ? 'results' : 'entry' }),
  setHistoricalReports: (reports) => set({ historicalReports: reports }),
  setSelectedHistoricalReport: (report) => set({ selectedHistoricalReport: report }),
  setIsAnalyzing: (analyzing) => set({ isAnalyzing: analyzing }),
  setDiagnosticSubTab: (tab) => set({ diagnosticSubTab: tab }),
  setClinicSubTab: (tab) => set({ clinicSubTab: tab }),
  setError: (error) => set({ error }),
  reset: () => set({
    activeReport: null,
    historicalReports: [],
    selectedHistoricalReport: null,
    isAnalyzing: false,
    diagnosticSubTab: 'entry',
    clinicSubTab: 'dashboard',
    error: null,
  }),
}));
