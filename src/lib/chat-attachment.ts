'use client';

/**
 * Shared client-side helpers for chat image attachments.
 *
 * NOTE: This module only prepares the payload the composer already sent before
 * (fileName / mimeType / base64 / thumbnail). It performs no network calls and
 * does not alter the AI request pipeline in any way — it exists so the drop
 * zone, the file picker and clipboard paste can share one validated code path.
 */

export type PendingAttachment = {
  fileName: string;
  mimeType: string;
  base64: string;
  thumbnailBase64: string;
  sizeBytes: number;
};

/** Mime types the chat endpoint accepts for vision analysis. */
export const SUPPORTED_ATTACHMENT_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;

export const ATTACHMENT_ACCEPT = SUPPORTED_ATTACHMENT_TYPES.join(',');

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function validateAttachment(file: File): string | null {
  if (!file.type.startsWith('image/')) {
    return 'Only image files can be attached (JPEG, PNG or WebP).';
  }
  if (!SUPPORTED_ATTACHMENT_TYPES.includes(file.type as (typeof SUPPORTED_ATTACHMENT_TYPES)[number])) {
    return `Unsupported image format “${file.type.replace('image/', '').toUpperCase()}”. Use JPEG, PNG or WebP.`;
  }
  if (file.size > MAX_ATTACHMENT_BYTES) {
    return `“${file.name}” is ${formatBytes(file.size)}. Attachments must be under 10 MB.`;
  }
  return null;
}

/** Reads a validated image file into the exact shape the composer sends. */
export function readAttachment(file: File): Promise<PendingAttachment> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read that file. Please try again.'));
    reader.onload = () => {
      const base64Full = reader.result as string;
      const base64 = base64Full.split(',')[1] || base64Full;
      resolve({
        fileName: file.name,
        mimeType: file.type,
        base64,
        thumbnailBase64: base64Full,
        sizeBytes: file.size,
      });
    };
    reader.readAsDataURL(file);
  });
}
