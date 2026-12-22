import type { AccountRole } from "./auth-context";
import { backend } from "./backend";

export interface SessionUser {
  id: string;
  name: string;
  username: string;
  email: string;
  role: AccountRole;
  verified: boolean;
  verified_domain: string;
}

/** Signed in, but the profile row (username, role, company) is not written yet. */
export interface PendingProfile {
  email: string;
  name: string;
}

export type SessionState =
  | { status: "signed-out" }
  | { status: "pending"; pending: PendingProfile }
  | { status: "ready"; user: SessionUser };

export interface ProfileInput {
  username: string;
  role: AccountRole;
  company?: string;
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.name = "AuthError";
    this.status = status;
  }
}

export class ProfileError extends Error {
  field?: "username" | "company" | "role";
  constructor(message: string, field?: ProfileError["field"]) {
    super(message);
    this.name = "ProfileError";
    this.field = field;
  }
}

const UNREACHABLE = "Could not reach the server. Check your connection and try again.";
const PROFILE_COLUMNS = "id, username, full_name, role, company, email_domain, verified";

// The sign-up form's choices wait here until the address is confirmed and the user signs in.
// It holds no password or token, only what the user typed for their public profile.
const DRAFT_KEY = "minimalistrefer.signup-draft";

interface Draft extends ProfileInput {
  email: string;
}

export function saveProfileDraft(email: string, input: ProfileInput) {
  try {
    const draft: Draft = { email: email.trim().toLowerCase(), ...input };
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Storage can be unavailable (private mode); the user then fills the profile step instead.
  }
}

export function readProfileDraft(email: string): ProfileInput | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const draft = JSON.parse(raw) as Partial<Draft>;
    if (draft.email !== email.trim().toLowerCase() || typeof draft.username !== "string") return null;
    if (draft.role !== "seeker" && draft.role !== "employee") return null;
    return {
      username: draft.username,
      role: draft.role,
      ...(typeof draft.company === "string" ? { company: draft.company } : {}),
    };
  } catch {
    return null;
  }
}

function clearProfileDraft() {
  try { localStorage.removeItem(DRAFT_KEY); } catch { /* nothing stored */ }
}

interface ProfileRow {
  id: string;
  username: string;
  full_name: string;
  role: AccountRole;
  company: string | null;
  email_domain: string;
  verified: boolean;
}

function toSessionUser(row: ProfileRow, email: string): SessionUser {
  return {
    id: row.id,
    name: row.full_name,
    username: row.username,
    email,
    role: row.role,
    verified: row.verified,
    verified_domain: row.verified ? row.email_domain : "",
  };
}

/** The signed-in user's own row. Filter by id: listed referrers are readable too, so an unfiltered read returns many rows. */
async function readProfile(userId: string): Promise<ProfileRow | null> {
  const { data, error } = await backend().from("profiles").select(PROFILE_COLUMNS).eq("id", userId).maybeSingle();
  if (error) throw new AuthError("Could not load your profile. Please try again.");
  return (data as ProfileRow | null) ?? null;
}

/** Writes the signed-in user's profile row. The database sets identity and the verified badge. */
export async function createProfile(input: ProfileInput): Promise<ProfileRow> {
  const row = {
    username: input.username,
    role: input.role,
    company: input.role === "employee" ? input.company ?? null : null,
  };
  const { data, error } = await backend().from("profiles").insert(row).select(PROFILE_COLUMNS).single();
  if (error) {
    if (error.message?.includes("work_email_required")) {
      throw new ProfileError("Employee accounts need a company email address, not a personal one like Gmail.", "role");
    }
    // A unique violation is reported as WRITE_CONFLICT; the only unique column the user picks is username.
    if (error.code === "WRITE_CONFLICT" || error.code === "23505") {
      throw new ProfileError("That username is taken. Pick another.", "username");
    }
    if (error.code === "23514") throw new ProfileError("Check your username and company, then try again.");
    throw new ProfileError("Could not save your profile. Please try again.");
  }
  clearProfileDraft();
  return data as ProfileRow;
}

async function resolve(user: { id: string; email?: string | null; name?: string | null }): Promise<SessionState> {
  const email = user.email ?? "";
  const profile = await readProfile(user.id);
  if (profile) return { status: "ready", user: toSessionUser(profile, email) };
  const draft = readProfileDraft(email);
  if (draft) {
    try {
      return { status: "ready", user: toSessionUser(await createProfile(draft), email) };
    } catch {
      // A taken username or similar: the profile step shows the form with the draft filled in.
    }
  }
  return { status: "pending", pending: { email, name: user.name ?? "" } };
}

export async function getSession(): Promise<SessionState> {
  let result;
  try {
    result = await backend().auth.getSession();
  } catch {
    throw new AuthError(UNREACHABLE);
  }
  if (result.error) {
    if (result.error.status === 0) throw new AuthError(UNREACHABLE);
    return { status: "signed-out" };
  }
  const user = result.data.session?.user;
  return user ? resolve(user) : { status: "signed-out" };
}

function signInMessage(error: { status?: number; code?: string }) {
  if (error.status === 0) return UNREACHABLE;
  if (error.code === "EMAIL_NOT_VERIFIED" || error.status === 403) {
    return "Confirm your email first. Open the link we sent you; we just sent a new one if the old link expired.";
  }
  if (error.status === 429) return "Too many attempts. Wait a few minutes before trying again.";
  if (error.code === "INVALID_EMAIL_OR_PASSWORD" || error.status === 401 || error.status === 400) {
    return "Incorrect email or password.";
  }
  return "Could not sign in. Please try again.";
}

export async function login(email: string, password: string): Promise<SessionState> {
  const auth = backend().auth;
  let result;
  try {
    result = await auth.signIn.email({ email, password });
  } catch {
    throw new AuthError(UNREACHABLE);
  }
  if (result.error) throw new AuthError(signInMessage(result.error), result.error.status ?? 0);
  const state = await getSession();
  if (state.status === "signed-out") throw new AuthError("Could not confirm your session. Please try again.");
  return state;
}

export async function logout(): Promise<void> {
  let result;
  try {
    result = await backend().auth.signOut();
  } catch {
    throw new AuthError(UNREACHABLE);
  }
  if (result.error) throw new AuthError("Sign-out could not be confirmed.", result.error.status ?? 0);
}
