/**
 * Brute-force guard for the admin logins (owner password + staff email/password).
 * Counts failed attempts per key (IP, and IP+email for staff) in memory:
 * 8 failures within 15 minutes locks that key until the window ends.
 * A successful login clears the key. Single-instance memory is enough here
 * (one Render web service); a restart only resets the counters.
 */
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS = 8;
const MAX_KEYS = 20000;

const fails = new Map<string, { count: number; until: number }>();

function sweep(now: number) {
  for (const [key, row] of fails) if (row.until <= now) fails.delete(key);
}

/** True when any of the keys is locked; then the login must be refused. */
export function isLoginLocked(keys: string[]): boolean {
  const now = Date.now();
  sweep(now);
  if (fails.size > MAX_KEYS) return true; // fail closed under a flood
  return keys.some(k => (fails.get(k)?.count ?? 0) >= MAX_FAILS);
}

export function recordLoginFailure(keys: string[]): void {
  const now = Date.now();
  for (const k of keys) {
    const row = fails.get(k);
    if (row && row.until > now) row.count++;
    else fails.set(k, { count: 1, until: now + WINDOW_MS });
  }
}

export function clearLoginFailures(keys: string[]): void {
  for (const k of keys) fails.delete(k);
}

export const LOCKED_MESSAGE = "محاولات دخول كثيرة. حاول مرة أخرى بعد 15 دقيقة.";
