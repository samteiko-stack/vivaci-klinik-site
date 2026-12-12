const WINDOW_MS = 10 * 60 * 1000;
const BLOCK_MS = 15 * 60 * 1000;
const MAX_FAILURES = 5;

type Attempt = {
  failures: number;
  firstFailureAt: number;
  blockedUntil: number;
};

const globalRateLimit = globalThis as typeof globalThis & {
  vivaciLoginAttempts?: Map<string, Attempt>;
};

// shortcut: this is per server instance; keep host-level rate limiting enabled on multi-instance deploys.
const attempts = globalRateLimit.vivaciLoginAttempts ?? new Map<string, Attempt>();
globalRateLimit.vivaciLoginAttempts = attempts;

export function checkLoginRateLimit(key: string, now = Date.now()) {
  const attempt = attempts.get(key);
  if (!attempt) return { allowed: true, retryAfterSeconds: 0 };

  if (attempt.blockedUntil > now) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((attempt.blockedUntil - now) / 1000),
    };
  }

  if (now - attempt.firstFailureAt >= WINDOW_MS) {
    attempts.delete(key);
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordLoginFailure(key: string, now = Date.now()): void {
  const current = attempts.get(key);
  const attempt =
    !current || now - current.firstFailureAt >= WINDOW_MS
      ? { failures: 1, firstFailureAt: now, blockedUntil: 0 }
      : { ...current, failures: current.failures + 1 };

  if (attempt.failures >= MAX_FAILURES) {
    attempt.blockedUntil = now + BLOCK_MS;
  }
  attempts.set(key, attempt);

  if (attempts.size > 1000) {
    for (const [attemptKey, value] of attempts) {
      if (value.blockedUntil <= now && now - value.firstFailureAt >= WINDOW_MS) {
        attempts.delete(attemptKey);
      }
    }
  }
}

export function clearLoginFailures(key: string): void {
  attempts.delete(key);
}

export function resetLoginRateLimitForTests(): void {
  attempts.clear();
}
