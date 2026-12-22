import type { AccountRole } from "./auth-context";
import { saveProfileDraft } from "./auth-api";
import { backend } from "./backend";
import type { FieldErrors } from "./validation";

export interface SignupPayload {
  name: string;
  username: string;
  /** For employees this is the work email; confirming it earns the verified badge. */
  email: string;
  password: string;
  role: AccountRole;
  company?: string;
}

export class SignupError extends Error {
  fields: FieldErrors;
  constructor(message: string, fields: FieldErrors = {}) {
    super(message);
    this.name = "SignupError";
    this.fields = fields;
  }
}

const UNCONFIRMED = "Could not confirm account creation. Your request may have reached the server. Check your connection before trying again.";

/**
 * Creates the sign-in account. The backend emails a confirmation link; nothing is signed in until
 * the address is confirmed. Username, role and company are written at the first sign-in.
 */
export async function signup(payload: SignupPayload): Promise<{ email: string }> {
  let result;
  try {
    result = await backend().auth.signUp.email({
      email: payload.email,
      password: payload.password,
      name: payload.name,
      callbackURL: `${window.location.origin}/signin`,
    });
  } catch {
    throw new SignupError(UNCONFIRMED);
  }
  const { error } = result;
  if (error) {
    const code = error.code ?? "";
    if (error.status === 0) throw new SignupError(UNCONFIRMED);
    if (error.status === 429) throw new SignupError("Too many attempts. Wait a few minutes before trying again.");
    if (code.startsWith("PASSWORD_TOO_SHORT")) {
      throw new SignupError("Check the password.", { password: "Use at least 8 characters." });
    }
    if (code.startsWith("PASSWORD_TOO_LONG")) {
      throw new SignupError("Check the password.", { password: "Use at most 128 characters." });
    }
    if (code === "INVALID_EMAIL") throw new SignupError("Check the email.", { email: "Enter a valid email address." });
    if (code.startsWith("USER_ALREADY_EXISTS")) {
      throw new SignupError("An account with this email already exists. Sign in instead.");
    }
    throw new SignupError("Account creation is unavailable right now. Please try again later.");
  }
  saveProfileDraft(payload.email, {
    username: payload.username,
    role: payload.role,
    ...(payload.role === "employee" ? { company: payload.company } : {}),
  });
  return { email: payload.email };
}
