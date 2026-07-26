export function redactPII(text: string): string {
  if (!text) return text;

  let redacted = text;

  // Mask Aadhaar Numbers (12 digits, often grouped as 4-4-4)
  const aadhaarRegex = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g;
  redacted = redacted.replace(aadhaarRegex, '[REDACTED_AADHAAR]');

  // Also match unformatted 12-digit sequences (word boundaries ensure exact 12 digits)
  const aadhaarUnformattedRegex = /\b\d{12}\b/g;
  redacted = redacted.replace(aadhaarUnformattedRegex, '[REDACTED_AADHAAR]');

  // Mask PAN Numbers (Indian Permanent Account Number: ABCDE1234F, case-insensitive)
  const panRegex = /\b[A-Za-z]{5}\d{4}[A-Za-z]\b/g;
  redacted = redacted.replace(panRegex, '[REDACTED_PAN]');

  // Mask Indian Phone Numbers (+91, 10-digit, starting with 6-9)
  const indianPhoneRegex = /\b(?:\+91[\s-]?)?[6-9]\d{2}[\s-]?\d{3}[\s-]?\d{4}\b/g;
  redacted = redacted.replace(indianPhoneRegex, '[REDACTED_PHONE]');

  // Mask US Phone Numbers (anchored to avoid matching 10-digit IDs)
  const usPhoneRegex = /(?:^|(?<=\s)|(?:\+?1[\s-]?)?(?:\())\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}(?:$|(?=\s))/g;
  redacted = redacted.replace(usPhoneRegex, (match) => {
    if (match.trim().length < 10) return match;
    return '[REDACTED_PHONE]';
  });

  // Mask Social Security Numbers (SSN) — run AFTER phone to avoid conflicts
  const ssnRegex = /\b\d{3}-\d{2}-\d{4}\b/g;
  redacted = redacted.replace(ssnRegex, '[REDACTED_SSN]');

  // Mask Emails
  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  redacted = redacted.replace(emailRegex, '[REDACTED_EMAIL]');

  // Mask dates of birth patterns (DD/MM/YYYY, DD-MM-YYYY, YYYY-MM-DD - strictly requiring 4-digit years)
  const dobRegex = /\b(?:\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4}|\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2})\b/g;
  redacted = redacted.replace(dobRegex, '[REDACTED_DATE]');

  return redacted;
}
