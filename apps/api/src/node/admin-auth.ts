import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

/** How long a sign-in lasts before the admin asks for the password again. */
export const SESSION_MS = 8 * 60 * 60 * 1000;
/** Wrong passwords allowed from one address before it is locked out. */
const MAX_FAILURES = 5;
/** The failures count only within this window, and the lock lasts this long. */
const WINDOW_MS = 15 * 60 * 1000;

type Attempts = { failures: number; windowStart: number; lockedUntil: number };

export type LoginResult =
  | { ok: true; token: string }
  | { ok: false; reason: "invalid" }
  | { ok: false; reason: "locked"; retryAfterSeconds: number };

export type AdminAuth = {
  login(ip: string, username: string, password: string): LoginResult;
  isSignedIn(token: string | undefined): boolean;
  logout(token: string | undefined): void;
};

// Compare hashes, so the comparison takes the same time whatever the typed text is.
const digest = (text: string) => createHash("sha256").update(text).digest();
const matches = (typed: string, expected: string) => timingSafeEqual(digest(typed), digest(expected));

/**
 * Admin sign-in: checks the user name and password, gives out session tokens, and limits wrong guesses per address.
 * A session token carries its own end time and a signature made with the password, so a sign-in survives a restart
 * (Render's free plan restarts often) and ends for everyone when the password changes. Attempt counts live in memory.
 */
export function adminAuth(options: { username: string; password: string }): AdminAuth {
  // scrypt is slow on purpose, so the password cannot be guessed from a token.
  const key = scryptSync(options.password, `artrium-admin:${options.username}`, 32);
  const sign = (body: string) => createHmac("sha256", key).update(body).digest("base64url");
  const signedOut = new Set<string>();
  const attempts = new Map<string, Attempts>();

  return {
    login(ip, username, password) {
      const now = Date.now();
      const record = attempts.get(ip) ?? { failures: 0, windowStart: now, lockedUntil: 0 };

      if (record.lockedUntil > now) {
        return { ok: false, reason: "locked", retryAfterSeconds: Math.ceil((record.lockedUntil - now) / 1000) };
      }

      if (matches(username, options.username) && matches(password, options.password)) {
        attempts.delete(ip);
        const body = `${now + SESSION_MS}.${randomBytes(16).toString("base64url")}`;
        return { ok: true, token: `${body}.${sign(body)}` };
      }

      if (now - record.windowStart > WINDOW_MS) {
        record.failures = 0;
        record.windowStart = now;
      }
      record.failures += 1;
      if (record.failures >= MAX_FAILURES) {
        record.lockedUntil = now + WINDOW_MS;
        record.failures = 0;
      }
      attempts.set(ip, record);

      // Keep the table small: forget addresses whose window has passed.
      if (attempts.size > 1000) {
        for (const [key, value] of attempts) {
          if (value.lockedUntil <= now && now - value.windowStart > WINDOW_MS) attempts.delete(key);
        }
      }
      return { ok: false, reason: "invalid" };
    },

    isSignedIn(token) {
      if (!token || signedOut.has(token)) return false;
      const end = token.lastIndexOf(".");
      const body = token.slice(0, end);
      if (end < 1 || !matches(token.slice(end + 1), sign(body))) return false;
      return Number(body.split(".")[0]) > Date.now();
    },

    logout(token) {
      if (token && this.isSignedIn(token)) signedOut.add(token);
    },
  };
}
