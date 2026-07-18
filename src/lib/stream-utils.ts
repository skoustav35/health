import { jsonrepair } from 'jsonrepair';

export function stripMarkdownFences(text: string): string {
  let cleaned = text.trim();
  // Remove markdown code fences: ```json ... ``` or ``` ... ```
  cleaned = cleaned.replace(/^```(?:json)?\s*\n?/i, '');
  cleaned = cleaned.replace(/\n?```\s*$/i, '');
  // Remove any leading/trailing non-JSON characters before the first { or [
  const firstBrace = cleaned.search(/[\[{]/);
  if (firstBrace > 0) {
    cleaned = cleaned.substring(firstBrace);
  }
  return cleaned.trim();
}

export async function consumeStructuredStream<T>(
  response: Response,
  onProgress: (partialData: Partial<T> & { _intercept?: boolean }) => void,
  timeoutMs: number = 90_000
): Promise<T> {
  type StreamPayload = Partial<T> & { _intercept?: boolean };
  const reader = response.body?.getReader();
  if (!reader) throw new Error('No stream found');

  const decoder = new TextDecoder();
  let buffer = '';
  let interceptedData: StreamPayload | null = null;

  const deadline = Date.now() + timeoutMs;

  while (true) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) {
      reader.cancel();
      throw new Error('AI response timed out. The analysis took too long — please try again.');
    }

    const readPromise = reader.read();
    let readTimer: ReturnType<typeof setTimeout> | undefined;
    const timeoutPromise = new Promise<never>((_, reject) => {
      readTimer = setTimeout(() => reject(new Error('AI response timed out. The analysis took too long — please try again.')), remaining);
    });

    let done: boolean;
    let value: Uint8Array | undefined;
    try {
      ({ done, value } = await Promise.race([readPromise, timeoutPromise]));
    } catch (err) {
      clearTimeout(readTimer);
      reader.cancel();
      throw err;
    }
    clearTimeout(readTimer);
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    
    // Check if there is an explicit intercept signal in the buffer
    if (buffer.includes('"_intercept":true') || buffer.includes('"_intercept": true')) {
      try {
        const interceptIndex = buffer.lastIndexOf('{"_intercept":true');
        const interceptBuffer = interceptIndex >= 0 ? buffer.substring(interceptIndex) : buffer;
        const repaired = jsonrepair(stripMarkdownFences(interceptBuffer));
        const parsed = JSON.parse(repaired) as StreamPayload;
        if (parsed._intercept) {
          interceptedData = parsed;
          onProgress(parsed);
          break;
        }
      } catch {
        // Ignore parse errors, wait for more chunks
      }
    }

    if (!interceptedData) {
      try {
        const repaired = jsonrepair(stripMarkdownFences(buffer));
        const parsed = JSON.parse(repaired) as Partial<T> & { _intercept?: boolean };
        onProgress(parsed);
      } catch {
        // Ignore partial parse errors, wait for more chunks
      }
    }
  }

  if (interceptedData) {
    return interceptedData as T;
  }

  // ── Check for end-of-stream marker (authoritative server-parsed data) ──
  const FINAL_MARKER = '__MEDISCAN_FINAL_DATA__';
  const END_MARKER = '__END__';
  const markerIdx = buffer.lastIndexOf(FINAL_MARKER);
  if (markerIdx >= 0) {
    const jsonStart = markerIdx + FINAL_MARKER.length;
    const jsonEnd = buffer.indexOf(END_MARKER, jsonStart);
    if (jsonEnd > jsonStart) {
      try {
        const jsonStr = buffer.substring(jsonStart, jsonEnd);
        return JSON.parse(jsonStr) as T;
      } catch (e) {
        console.warn('[StreamUtils] Failed to parse final data marker, falling back to buffer parse:', e);
      }
    }
  }

  try {
    return JSON.parse(jsonrepair(stripMarkdownFences(buffer))) as T;
  } catch (e) {
    console.error('[StreamUtils] Failed to parse final stream buffer:', e);
    console.error('[StreamUtils] Raw buffer preview:', buffer.substring(0, 200));
    throw new Error('Failed to parse AI response. The output may be malformed.');
  }
}
