export const MIN_PASSWORD = 8;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isEmail(value: string) {
  return EMAIL.test(value.trim());
}

/** Only https links are accepted for job postings and LinkedIn. */
export function isHttpsUrl(value: string) {
  try {
    return new URL(value.trim()).protocol === "https:";
  } catch {
    return false;
  }
}

/** http or https, for fields where plain http is tolerated. */
export function isHttpUrl(value: string) {
  try {
    const { protocol } = new URL(value.trim());
    return protocol === "https:" || protocol === "http:";
  } catch {
    return false;
  }
}

/** Lowercase letters, digits, hyphen and underscore, 3 to 30 characters. */
export const USERNAME_PATTERN = /^[a-z0-9_-]{3,30}$/;
export const MAX_USERNAME = 30;

export const RESERVED_USERNAMES: ReadonlySet<string> = new Set([
  "admin",
  "api",
  "settings",
  "directory",
  "u",
  "dashboard",
  "requests",
  "referrals",
  "notifications",
  "signin",
  "signup",
  "terms",
  "privacy",
  "support",
  "help",
]);

export function normalizeUsername(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9_-]/g, "");
}

/** Returns an error message, or undefined when the username is acceptable. */
export function usernameError(value: string): string | undefined {
  if (!USERNAME_PATTERN.test(value)) return "Use 3 to 30 lowercase letters, numbers, hyphens, or underscores.";
  if (RESERVED_USERNAMES.has(value)) return "That username is reserved. Pick another.";
  return undefined;
}

export type PasswordStrength = { score: 0 | 1 | 2 | 3; label: string };

/** A rough hint, not a security check: length plus character variety. */
export function passwordStrength(value: string): PasswordStrength {
  if (!value) return { score: 0, label: "" };
  let score = 0;
  if (value.length >= MIN_PASSWORD) score++;
  if (value.length >= 12) score++;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value) && /\d/.test(value)) score++;
  const labels = ["Too short", "Weak", "Okay", "Strong"] as const;
  const clamped = Math.min(score, 3) as 0 | 1 | 2 | 3;
  return { score: clamped, label: labels[clamped] };
}

export const FREE_EMAIL_DOMAINS: ReadonlySet<string> = new Set([
  "gmail.com",
  "yahoo.com",
  "outlook.com",
  "hotmail.com",
  "icloud.com",
  "proton.me",
  "protonmail.com",
  "aol.com",
]);

export function emailDomain(value: string) {
  return value.trim().toLowerCase().split("@")[1] ?? "";
}

/** Reads every named field of a form as trimmed strings. */
export function readForm(form: HTMLFormElement): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of new FormData(form).entries()) {
    if (typeof value === "string") out[key] = value.trim();
  }
  return out;
}

export type FieldErrors = Record<string, string | undefined>;

export function hasErrors(errors: FieldErrors) {
  return Object.values(errors).some(Boolean);
}

/** Moves focus to the first control marked invalid. Call after the error state has rendered. */
export function focusFirstInvalid(form: HTMLFormElement | null) {
  form?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
}
