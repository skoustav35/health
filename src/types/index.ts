import { FieldValue, Timestamp } from 'firebase/firestore';

export interface UserDocument {
  uid: string;
  email: string;
  displayName: string;
  name?: string;
  specialty?: string;
  clinicId?: string;
  role?: 'owner' | 'doctor';
  createdAt: FieldValue | Timestamp;
  updatedAt: FieldValue | Timestamp;
  dailyStreak?: number;
  lastActiveDate?: string; // YYYY-MM-DD
  subscriptionTier?: SubscriptionTier;
  subscriptionExpiresAt?: string;
}

export interface ClinicDocument {
  clinicId: string;
  clinicName: string;
  ownerUid: string;
  authorizedDoctors: string[];
  createdAt: FieldValue | Timestamp;
}

export interface AuditLogEntry {
  logId: string;
  timestamp: FieldValue | Timestamp;
  doctorId: string;
  reportType: ReportType;
  creditCost: number;
}

export interface NumericVitals {
  age: number | null;
  fastingBloodSugar: number | null;
  systolicBP: number | null;
  diastolicBP: number | null;
  heartRate: number | null;
  hba1c: number | null;
  bodyTemperature: number | null;
  respiratoryRate: number | null;
  spo2: number | null;
  weightKg: number | null;
}

export type ImageModality = 'X-Ray' | 'CT' | 'MRI' | 'None Provided';

export interface MedicalImage {
  storagePath: string;
  downloadUrl: string;
  modality: ImageModality;
}

// ============================================
// MEDICATION SUGGESTION
// ============================================
export interface MedicationSuggestion {
  name: string;
  reason: string;
}

// ============================================
// CURRENT DIAGNOSES
// ============================================
export interface DiagnosisEntry {
  condition: string;
  probability: number;
  confidenceScore: number;
  urgency?: string;
  saferMedicationSuggestions: MedicationSuggestion[];
}

// ============================================
// FUTURE COMPLICATIONS (5-Year Longitudinal)
// ============================================
export interface FutureComplicationEntry {
  complication: string;
  timeframe: string;
  prognosticProbability: number;
  prognosticConfidence: number;
  preventativeMeasures: string;
}

// ============================================
// ESSENTIAL NEEDED SCANS & DIAGNOSTICS
// ============================================
export type ScanUrgency = 'High' | 'Medium' | 'Low';

export interface EssentialScanEntry {
  testName: string;
  urgency: ScanUrgency;
  rationale: string;
}

// ============================================
// FLASHCARD DATA
// ============================================
export interface FlashcardData {
  diagnoses: DiagnosisEntry[];
  complications: FutureComplicationEntry[];
  scans: EssentialScanEntry[];
}

// ============================================
// INFERENCE RESPONSE (API response shape)
// ============================================
export interface InferenceResponse {
  currentDiagnoses: DiagnosisEntry[];
  futureComplications: FutureComplicationEntry[];
  essentialNeededScans: EssentialScanEntry[];
}

// ============================================
// CLINIC RESPONSE (API response shape)
// ============================================
export interface ClinicResponse {
  clinicalAssessment: {
    summary: string;
    suspectedPrimaryEtiology: string;
    globalConfidenceScore: number;
  };
  therapeuticInterventions: Array<{
    medicationName: string;
    regimen: string;
    confidenceScore: number;
    clinicalRationale: string;
    drugInteractions?: string[];
  }>;
  diagnosticRequirements: Array<{
    type: 'Scan' | 'Test';
    name: string;
    urgency: 'Immediate' | 'High' | 'Routine';
    rationale: string;
  }>;
  specialistReferrals: Array<{
    specialty: string;
    urgency: 'Immediate' | 'Routine';
    triggerCondition: string;
  }>;
  icd10Codes?: Array<{
    code: string;
    description: string;
  }>;
  followUpPlan?: {
    timelineDays: number;
    instructions: string;
  };
}

// ============================================
// CHAT TYPES
// ============================================
export interface EvidenceChecklistItem {
  anomaly: string;
  marker: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  evidenceChecklist?: EvidenceChecklistItem[];
  timestamp: number;
  attachments?: Array<{
    fileName: string;
    mimeType: string;
    thumbnailBase64?: string;
  }>;
}

export type ChatActionFlag = 'STANDARD' | 'EXPORT_SOAP' | 'PERMANENT_SAVE';

export interface SOAPNote {
  subjective: string;
  objective: string;
  assessment: string;
  plan: string;
}

export interface ChatSessionData {
  sessionId: string;
  messages?: ChatMessage[]; // Optional because stored in a sub-collection to avoid 1MB doc limit
  soapNote?: SOAPNote;
  printableSummaryUnlocked?: boolean;
  sessionExpiresAt: number; // epoch ms
  isPermanent: boolean;
}

export const CREDIT_COSTS: Record<ChatActionFlag, number> = {
  STANDARD: 1,
  EXPORT_SOAP: 2,
  PERMANENT_SAVE: 0.5,
};

// ============================================
// UNIFIED REPORT TYPES
// ============================================
export type ReportType = 'LAB_DIAGNOSTIC' | 'CLINIC_VISIT' | 'CLINICAL_CHAT';

export interface UnifiedReportDocument {
  reportId: string;
  userId: string;
  clinicId?: string;
  timestamp: FieldValue | Timestamp;
  reportType: ReportType;

  // Shared Metadata Inputs
  inputParameters: {
    numericVitals: NumericVitals;
    rawSymptomsText?: string | null;
    uploadedMedia: Array<{
      storagePath: string;
      downloadUrl: string;
      fileType: 'SCAN_IMAGE' | 'PRESCRIPTION_DOC' | 'NONE';
    }>;
  };

  diagnosticData?: {
    currentDiagnoses: DiagnosisEntry[];
    futureComplications: FutureComplicationEntry[];
    essentialNeededScans: EssentialScanEntry[];
  };

  clinicData?: ClinicResponse;

  chatData?: {
    sessionId: string;
    messages?: ChatMessage[];
    soapNote?: SOAPNote;
    printableSummaryUnlocked?: boolean;
    sessionExpiresAt: number;
    isPermanent: boolean;
    messageCount: number;
    lastMessagePreview: string;
  };

  hasUpsellSchedule?: boolean;
  upsellOrderId?: string;
  premiumEntitlements?: {
    schedule30?: {
      unlockedAt: string;
      orderId: string;
      paymentId: string;
      schedule: Array<{
        day: number;
        focus: string;
        actions: string[];
      }>;
    };
    chatSummary?: {
      unlockedAt: string;
      orderId: string;
      paymentId: string;
    };
  };
}

// ============================================
// BILLING
// ============================================
export interface TransactionItem {
  id: string;
  date: string;
  desc: string;
  amount: number;
  type: 'usage' | 'purchase' | 'bonus';
}

export interface BillingRecord {
  credits: number;
  lastUpdated: number;
}

// ============================================
// DIAGNOSTIC INPUT (client-side form)
// ============================================
export interface DiagnosticInput {
  numericVitals: NumericVitals;
  images: ImageUpload[];
}

export interface ImageUpload {
  file: File;
  modality: ImageModality;
  preview: string;
  progress: number;
  id: string;
}

// ============================================
// CLINIC INPUT (client-side form)
// ============================================
export interface ClinicInput {
  rawSymptomsText: string;
  prescriptionFiles: PrescriptionUpload[];
}

export interface PrescriptionUpload {
  file: File;
  preview: string;
  base64: string;
  id: string;
  fileName: string;
  mimeType: string;
}

// ============================================
// SUBSCRIPTION & PREMIUM
// ============================================
export type SubscriptionTier = 'free' | 'pro' | 'enterprise';

export type PremiumFeature =
  | 'health-score'
  | 'drug-checker'
  | 'risk-assessment'
  | 'health-trends'
  | 'templates'
  | 'scheduling'
  | 'batch-analysis'
  | 'audit-trail'
  | 'branding';

// ============================================
// UI NAVIGATION
// ============================================
export type TabId = 'diagnostic' | 'history' | 'billing' | 'clinic' | 'chat' | 'analytics' | 'premium';
export type DiagnosticSubTab = 'entry' | 'results' | 'symptoms' | 'trends' | 'differential';
export type ClinicSubTab = 'dashboard' | 'intake' | 'results' | 'archive';
export type PremiumSubTab = PremiumFeature;
