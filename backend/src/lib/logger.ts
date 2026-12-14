/**
 * Scrubs personal identifiers (phone numbers, emails, bearer tokens) from log strings
 * so PII never leaks into application logs.
 */
export function redactPii(text: string): string {
  return text
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[REDACTED_EMAIL]')
    .replace(/(?:\+?\d[\d\s-]{7,}\d)/g, '[REDACTED_PHONE]')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED_TOKEN]');
}

export const logger = {
  info(message: string, meta?: Record<string, unknown>) {
    const safeMsg = redactPii(message);
    if (meta) {
      console.log(JSON.stringify({ level: 'info', msg: safeMsg, ...meta, ts: new Date().toISOString() }));
    } else {
      console.log(`[INFO] ${safeMsg}`);
    }
  },
  warn(message: string, meta?: Record<string, unknown>) {
    const safeMsg = redactPii(message);
    if (meta) {
      console.warn(JSON.stringify({ level: 'warn', msg: safeMsg, ...meta, ts: new Date().toISOString() }));
    } else {
      console.warn(`[WARN] ${safeMsg}`);
    }
  },
  error(message: string, err?: unknown) {
    const safeMsg = redactPii(message);
    const errDetail = err instanceof Error ? redactPii(err.message) : '';
    console.error(`[ERROR] ${safeMsg}${errDetail ? `: ${errDetail}` : ''}`);
  },
};
