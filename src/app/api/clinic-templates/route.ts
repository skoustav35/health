import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { validateOrigin, rateLimitByUser } from '@/lib/api-utils';
import { withSecurityHeaders, handleCorsPreflight } from '@/lib/security-headers';
import { FieldValue } from 'firebase-admin/firestore';

interface ClinicalTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  icon: string;
  defaultVitals: Record<string, number | null>;
  defaultSymptoms: string;
  suggestedTests: string[];
  followUpDays: number;
  isPremium: boolean;
}

const BUILTIN_TEMPLATES: ClinicalTemplate[] = [
  {
    id: 'diabetes-initial',
    name: 'Diabetes Initial Assessment',
    category: 'Chronic Disease',
    description: 'Complete initial workup for suspected diabetes including HbA1c, fasting glucose, and metabolic panel.',
    icon: '🩸',
    defaultVitals: { fastingBloodSugar: null, hba1c: null, systolicBP: null, diastolicBP: null, weightKg: null },
    defaultSymptoms: 'Polyuria, polydipsia, fatigue, blurred vision, weight loss',
    suggestedTests: ['HbA1c', 'Fasting Lipid Profile', 'Renal Function Test', 'Urinalysis', 'CBC'],
    followUpDays: 14,
    isPremium: false,
  },
  {
    id: 'hypertension-monitoring',
    name: 'Hypertension Monitoring',
    category: 'Chronic Disease',
    description: 'Routine BP check with medication review and target organ assessment.',
    icon: '💓',
    defaultVitals: { systolicBP: null, diastolicBP: null, heartRate: null, weightKg: null },
    defaultSymptoms: 'Headache, dizziness, chest tightness, palpitations',
    suggestedTests: ['ECG', 'Serum Creatinine', 'Urinalysis for蛋白uria', 'Lipid Profile'],
    followUpDays: 30,
    isPremium: false,
  },
  {
    id: 'post-surgical-followup',
    name: 'Post-Surgical Follow-Up',
    category: 'Surgical',
    description: 'Standard post-operative assessment with wound check and recovery monitoring.',
    icon: '🏥',
    defaultVitals: { bodyTemperature: null, heartRate: null, systolicBP: null, respiratoryRate: null, spo2: null },
    defaultSymptoms: 'Post-operative day, wound pain, nausea, fever, wound discharge',
    suggestedTests: ['CBC', 'CRP', 'Wound Culture (if infected)', 'X-Ray (if indicated)'],
    followUpDays: 7,
    isPremium: true,
  },
  {
    id: 'fever-workup',
    name: 'Fever of Unknown Origin',
    category: 'Acute Care',
    description: 'Systematic approach to fever with infection markers and imaging suggestions.',
    icon: '🌡️',
    defaultVitals: { bodyTemperature: null, heartRate: null, respiratoryRate: null, spo2: null },
    defaultSymptoms: 'Fever duration, chills, rigors, night sweats, body aches, cough, dysuria, diarrhea',
    suggestedTests: ['CBC with Differential', 'Blood Culture', 'CRP', 'ESR', 'Procalcitonin', 'Chest X-Ray'],
    followUpDays: 3,
    isPremium: false,
  },
  {
    id: 'pediatric-wellness',
    name: 'Pediatric Wellness Visit',
    category: 'Preventive',
    description: 'Child health checkup with growth tracking and immunization review.',
    icon: '👶',
    defaultVitals: { bodyTemperature: null, heartRate: null, weightKg: null, respiratoryRate: null },
    defaultSymptoms: 'Growth concerns, appetite, sleep patterns, activity level, behavioral changes',
    suggestedTests: ['Growth Chart Plotting', 'Hemoglobin', 'Vision Screening', 'Hearing Assessment'],
    followUpDays: 365,
    isPremium: true,
  },
  {
    id: 'respiratory-assessment',
    name: 'Respiratory Assessment',
    category: 'Acute Care',
    description: 'Comprehensive respiratory evaluation for COPD, asthma, or pneumonia suspicion.',
    icon: '🫁',
    defaultVitals: { spo2: null, respiratoryRate: null, heartRate: null, bodyTemperature: null },
    defaultSymptoms: 'Cough, sputum production, wheezing, dyspnea, chest pain on breathing',
    suggestedTests: ['Chest X-Ray', 'Pulmonary Function Test', 'ABG Analysis', 'Sputum Culture', 'CBC'],
    followUpDays: 7,
    isPremium: false,
  },
  {
    id: 'geriatric-comprehensive',
    name: 'Geriatric Comprehensive Assessment',
    category: 'Chronic Disease',
    description: 'Full elderly patient assessment including fall risk, cognitive screening, and polypharmacy review.',
    icon: '🧓',
    defaultVitals: { systolicBP: null, diastolicBP: null, heartRate: null, fastingBloodSugar: null, weightKg: null },
    defaultSymptoms: 'Memory concerns, falls, mobility issues, medication burden, nutrition, sleep',
    suggestedTests: ['CBC', 'Metabolic Panel', 'Thyroid Function', 'Vitamin D', 'MMSE/MoCA', 'Bone Density'],
    followUpDays: 30,
    isPremium: true,
  },
  {
    id: 'cardiac-risk',
    name: 'Cardiac Risk Assessment',
    category: 'Preventive',
    description: 'Cardiovascular risk stratification with Framingham score and lipid analysis.',
    icon: '❤️',
    defaultVitals: { systolicBP: null, diastolicBP: null, heartRate: null, fastingBloodSugar: null, weightKg: null },
    defaultSymptoms: 'Chest pain, exertional dyspnea, palpitations, edema, family history of CAD',
    suggestedTests: ['Lipid Profile', 'ECG', 'Echocardiography', 'Stress Test', 'hs-CRP', 'HbA1c'],
    followUpDays: 14,
    isPremium: false,
  },
];

export const GET = async (request: NextRequest) => {
  try {
    if (!validateOrigin(request)) {
      return withSecurityHeaders(NextResponse.json({ error: 'Forbidden' }, { status: 403 }));
    }

    const authHeader = request.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return withSecurityHeaders(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }));
    }

    let uid: string;
    try {
      const decoded = await adminAuth.verifyIdToken(authHeader.split('Bearer ')[1]);
      uid = decoded.uid;
    } catch {
      return withSecurityHeaders(NextResponse.json({ error: 'Invalid token' }, { status: 401 }));
    }

    const rateLimitResponse = await rateLimitByUser(uid, 'clinic-templates', 15);
    if (rateLimitResponse) return rateLimitResponse;

    // Fetch custom templates from Firestore
    let customTemplates: ClinicalTemplate[] = [];
    try {
      const customSnap = await adminDb.collection('clinicTemplates')
        .where('ownerUid', '==', uid)
        .get();
      customTemplates = customSnap.docs.map(doc => doc.data() as ClinicalTemplate);
    } catch {
      // Collection may not exist yet
    }

    return withSecurityHeaders(NextResponse.json({
      success: true,
      templates: [...BUILTIN_TEMPLATES, ...customTemplates],
      builtinCount: BUILTIN_TEMPLATES.length,
      customCount: customTemplates.length,
    }));
  } catch (e) {
    console.error('[ClinicTemplates] Error:', e);
    return withSecurityHeaders(NextResponse.json({ error: 'Failed to load templates' }, { status: 500 }));
  }
};

export const POST = async (request: NextRequest) => {
  try {
    if (!validateOrigin(request)) {
      return withSecurityHeaders(NextResponse.json({ error: 'Forbidden' }, { status: 403 }));
    }

    const authHeader = request.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return withSecurityHeaders(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }));
    }

    let uid: string;
    try {
      const decoded = await adminAuth.verifyIdToken(authHeader.split('Bearer ')[1]);
      uid = decoded.uid;
    } catch {
      return withSecurityHeaders(NextResponse.json({ error: 'Invalid token' }, { status: 401 }));
    }

    const rateLimitResponse = await rateLimitByUser(uid, 'clinic-templates-create', 5);
    if (rateLimitResponse) return rateLimitResponse;

    const body = await request.json();
    const { name, category, description, defaultVitals, defaultSymptoms, suggestedTests, followUpDays } = body;

    if (!name || typeof name !== 'string' || name.length > 100) {
      return withSecurityHeaders(NextResponse.json({ error: 'Template name required (max 100 chars)' }, { status: 400 }));
    }

    const templateId = `custom-${crypto.randomUUID()}`;
    const template: ClinicalTemplate = {
      id: templateId,
      name: name.trim(),
      category: category || 'Custom',
      description: description || '',
      icon: '📋',
      defaultVitals: defaultVitals || {},
      defaultSymptoms: defaultSymptoms || '',
      suggestedTests: Array.isArray(suggestedTests) ? suggestedTests.slice(0, 10) : [],
      followUpDays: typeof followUpDays === 'number' ? followUpDays : 14,
      isPremium: false,
    };

    await adminDb.collection('clinicTemplates').doc(templateId).set({
      ...template,
      ownerUid: uid,
      createdAt: FieldValue.serverTimestamp(),
    });

    return withSecurityHeaders(NextResponse.json({ success: true, template }));
  } catch (e) {
    console.error('[ClinicTemplates] Create error:', e);
    return withSecurityHeaders(NextResponse.json({ error: 'Failed to create template' }, { status: 500 }));
  }
};

export async function OPTIONS() {
  return handleCorsPreflight();
}
