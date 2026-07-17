import { EssentialScanEntry } from '@/types';

export const GROWTH_CITY_OPTIONS = ['Mumbai', 'Hyderabad', 'Delhi NCR'] as const;
export type GrowthCity = typeof GROWTH_CITY_OPTIONS[number];

export const CLINIC_PROFILE_OPTIONS = [
  'solo practice',
  'multi-doctor clinic',
  'diagnostic center',
  'specialty hospital',
] as const;
export type ClinicProfile = typeof CLINIC_PROFILE_OPTIONS[number];

const CITY_HOOKS: Record<GrowthCity, string> = {
  Mumbai: 'reduce private-clinic wait time while keeping premium patient throughput high',
  Hyderabad: 'turn fast-growing outpatient demand into a repeatable AI-assisted workflow',
  'Delhi NCR': 'standardize care quality across a high-volume urban catchment',
};

export function buildLabPartnerBrief(scans: EssentialScanEntry[]) {
  if (scans.length === 0) {
    return 'No scans were selected for this report.';
  }

  const lines = scans.map((scan, index) => {
    return `${index + 1}. ${scan.testName} (${scan.urgency}) - ${scan.rationale}`;
  });

  return [
    'MediScan lab booking brief',
    ...lines,
    '',
    'Please confirm pricing, home collection availability, and turnaround time.',
  ].join('\n');
}

export function buildMedicationPartnerBrief(medications: string[]) {
  const uniqueMedications = Array.from(new Set(medications.filter(Boolean)));
  if (uniqueMedications.length === 0) {
    return 'No medication suggestions were available for this report.';
  }

  return [
    'MediScan medication fulfillment brief',
    ...uniqueMedications.map((medication, index) => `${index + 1}. ${medication}`),
    '',
    'Please verify availability, substitution rules, and delivery time before ordering.',
  ].join('\n');
}

export function buildReferralPitch(params: {
  city: GrowthCity;
  clinicProfile: ClinicProfile;
  referralLink: string;
  senderName?: string | null;
}) {
  const senderLine = params.senderName ? `This is ${params.senderName}. ` : '';

  return [
    `${senderLine}Sharing MediScan AI because it can help a ${params.clinicProfile} in ${params.city} ${CITY_HOOKS[params.city]}.`,
    'The product already covers diagnostic support, clinic intake, SOAP-ready notes, and patient-facing summaries in one workflow.',
    'If you are evaluating AI for your doctors, use this link to review the product and start a clinic pilot:',
    params.referralLink,
  ].join('\n\n');
}

export function buildReferralEmailSubject(params: {
  city: GrowthCity;
  clinicProfile: ClinicProfile;
}) {
  return `MediScan AI pilot for a ${params.clinicProfile} in ${params.city}`;
}

export function isMockBillingPriceId(priceId: string | null | undefined) {
  return !priceId || priceId.startsWith('price_mock');
}

export function buildPilotRequestMailto(params: {
  planName: string;
  source: string;
}) {
  const subject = encodeURIComponent(`MediScan pilot request - ${params.planName}`);
  const body = encodeURIComponent([
    `I want to activate the ${params.planName} pilot plan.`,
    '',
    `Source: ${params.source}`,
    'Clinic name:',
    'City:',
    'Approximate monthly case volume:',
    'Team size:',
    '',
    'Please share the rollout steps and pricing confirmation.',
  ].join('\n'));

  return `mailto:${process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@mediscan.ai'}?subject=${subject}&body=${body}`;
}
