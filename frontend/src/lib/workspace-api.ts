import type { AppNotification, IncomingReferral, RequestStatus, SentRequest, TimelineEvent } from "@/data/app-data";
import type { PublicReferrer } from "@/data/public-referrers";
import { backend } from "./backend";
import { toPublicReferrer, type ListedRow } from "./directory-api";
import { base64ToBytes, bytesToBase64, saveFile, validateResume } from "./resume-file";

export interface UserProfile {
  name: string; username: string; email: string; headline: string; company: string;
  bio: string; linkedin: string; referringFor: string; openToRefer: boolean; roleFamily: string;
}
export interface PrivacySettings {
  listed: boolean; showCompany: boolean; showResponse: boolean; showLinkedin: boolean;
  whoCanRequest: string;
}
export interface NotificationPreferences {
  emailNewRequest: boolean; emailReplies: boolean; emailDigest: boolean;
  appNewRequest: boolean; appReplies: boolean;
}
export interface Workspace {
  profile: UserProfile; ownProfile: PublicReferrer; privacy: PrivacySettings; preferences: NotificationPreferences;
  requests: SentRequest[]; referrals: IncomingReferral[];
  timelines: Record<string, TimelineEvent[]>; notifications: AppNotification[];
}
export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) { super(message); this.name = "ApiError"; this.status = status; }
}

const UNREACHABLE = "Could not reach the server. Check your connection and try again.";
/** Rows read per list. The workspace shows recent activity; older rows stay in the database. */
const LIST_LIMIT = 200;
const LINKEDIN_PATTERN = /^https:\/\/(www\.)?linkedin\.com\//;

interface DbError { code?: string; message?: string; status?: number }

/** Maps a backend error to a message safe to show. Database details never reach the page. */
function fail(error: DbError | null | undefined, fallback: string): never {
  const message = error?.message ?? "";
  if (error?.status === 401) {
    if (typeof window !== "undefined") window.dispatchEvent(new Event("auth:expired"));
    throw new ApiError("Your session has expired. Sign in again.", 401);
  }
  if (error?.code === "23505" || error?.code === "WRITE_CONFLICT") {
    throw new ApiError(message.includes("referral_requests_one_per_role")
      ? "You already sent this referrer a request for that role."
      : "That username is taken. Pick another.", 409);
  }
  if (error?.code === "23514") throw new ApiError("Check your field values and try again.", 422);
  if (message.includes("referrer_unavailable")) throw new ApiError("This referrer isn't taking requests right now.", 409);
  if (message.includes("own_profile")) throw new ApiError("You can't send yourself a request.", 409);
  if (message.includes("seekers_only")) throw new ApiError("This referrer only accepts requests from job seekers.", 403);
  if (message.includes("resume_too_large")) throw new ApiError("That resume is larger than 2 MB.", 422);
  if (message.includes("invalid_resume")) throw new ApiError("That resume could not be accepted. Use a PDF, DOC or DOCX file.", 422);
  if (message.includes("resume_not_found")) throw new ApiError("This resume isn't available to you.", 404);
  if (message.includes("rate_limited")) throw new ApiError("You've sent a lot of requests today. Try again tomorrow.", 429);
  if (message.includes("invalid_transition") || message.includes("request_not_found")) {
    throw new ApiError("This request can't be changed any more. Refresh and try again.", 409);
  }
  if (error?.status === 0) throw new ApiError(UNREACHABLE, 0);
  throw new ApiError(error?.code ? `${fallback} (${error.code})` : fallback, error?.status ?? 500);
}

/** Runs a backend call, turning a thrown network failure into the same ApiError as a failed response. */
async function call<T extends { error: DbError | null }>(run: () => PromiseLike<T>, fallback: string): Promise<T> {
  let result: T;
  try { result = await run(); } catch { throw new ApiError(UNREACHABLE, 0); }
  if (result.error) fail(result.error, fallback);
  return result;
}

async function currentUser() {
  let result;
  try { result = await backend().auth.getSession(); } catch { throw new ApiError(UNREACHABLE, 0); }
  const user = result.data.session?.user;
  if (result.error || !user) throw new ApiError("Your session has expired. Sign in again.", 401);
  return { id: user.id, email: user.email ?? "" };
}

function dateLabel(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

interface OwnRow extends ListedRow {
  role: "seeker" | "employee";
  listed: boolean; show_company: boolean; show_response: boolean; show_linkedin: boolean;
  email_new_request: boolean; email_replies: boolean; email_digest: boolean; app_new_request: boolean; app_replies: boolean;
}
interface SentRow {
  id: string; role: string; job_url: string; message: string; status: RequestStatus; created_at: string; referrer: ListedRow;
  resume_name: string | null; resume_size: number | null;
}
interface IncomingRow {
  id: string; role: string; job_url: string; message: string; status: RequestStatus; created_at: string;
  candidate_name: string; candidate_headline: string; candidate_email: string; skills: string[] | null;
  resume_name: string | null; resume_size: number | null;
}
interface EventRow { request_id: string; label: string; created_at: string }
interface NotificationRow { id: string; text: string; link: string; audience: "all" | "employee"; read: boolean; created_at: string }


function toWorkspace(
  email: string, own: OwnRow, sent: SentRow[], incoming: IncomingRow[], events: EventRow[], notes: NotificationRow[],
): Workspace {
  const byRequest: Record<string, TimelineEvent[]> = {};
  for (const event of events) (byRequest[event.request_id] ??= []).push({ label: event.label, date: dateLabel(event.created_at) });
  return {
    profile: {
      name: own.full_name, username: own.username, email, headline: own.title ?? "", company: own.company ?? "",
      bio: own.about ?? own.bio ?? "", linkedin: own.linkedin ?? "", referringFor: (own.tags ?? []).join(", "),
      openToRefer: own.open_to_referring, roleFamily: own.role_family ?? "",
    },
    ownProfile: toPublicReferrer(own),
    privacy: {
      listed: own.listed, showCompany: own.show_company, showResponse: own.show_response,
      showLinkedin: own.show_linkedin, whoCanRequest: own.who_can_request,
    },
    preferences: {
      emailNewRequest: own.email_new_request, emailReplies: own.email_replies, emailDigest: own.email_digest,
      appNewRequest: own.app_new_request, appReplies: own.app_replies,
    },
    requests: sent.map((row) => ({
      id: row.id, referrerUsername: row.referrer.username, referrer: toPublicReferrer(row.referrer),
      role: row.role, jobUrl: row.job_url, message: row.message,
      resume: row.resume_name ?? null, resumeSize: row.resume_size ?? null,
      sentAt: dateLabel(row.created_at), status: row.status, timeline: byRequest[row.id] ?? [],
    })),
    referrals: incoming.map((row) => ({
      id: row.id, candidateName: row.candidate_name, candidateHeadline: row.candidate_headline || "Job seeker",
      candidateEmail: row.candidate_email, role: row.role, jobUrl: row.job_url, message: row.message,
      resume: row.resume_name ?? null, resumeSize: row.resume_size ?? null, skills: row.skills ?? [], receivedAt: dateLabel(row.created_at), status: row.status,
    })),
    timelines: byRequest,
    notifications: notes.map((row) => ({
      id: row.id, text: row.text, time: dateLabel(row.created_at), read: row.read, to: row.link, audience: row.audience,
    })),
  };
}

export async function loadWorkspace(): Promise<Workspace> {
  const { id, email } = await currentUser();
  const db = backend();
  const [own, sent, incoming, events, notes] = await Promise.all([
    call(() => db.from("profiles").select("*").eq("id", id).maybeSingle(), "Could not load your workspace."),
    call(() => db.from("sent_requests").select("*").order("created_at", { ascending: false }).limit(LIST_LIMIT), "Could not load your requests."),
    call(() => db.from("incoming_referrals").select("*").order("created_at", { ascending: false }).limit(LIST_LIMIT), "Could not load your incoming requests."),
    call(() => db.from("referral_timeline").select("*").order("created_at", { ascending: true }).limit(LIST_LIMIT * 10), "Could not load your timeline."),
    call(() => db.from("notifications").select("*").order("created_at", { ascending: false }).limit(LIST_LIMIT), "Could not load your notifications."),
  ]);
  if (!own.data) throw new ApiError("Your profile is not set up yet.", 404);
  return toWorkspace(
    email, own.data as unknown as OwnRow, (sent.data ?? []) as unknown as SentRow[],
    (incoming.data ?? []) as unknown as IncomingRow[], (events.data ?? []) as unknown as EventRow[],
    (notes.data ?? []) as unknown as NotificationRow[],
  );
}

/** Updates the signed-in user's own profile row. Row level security limits the update to that row. */
async function updateOwn(changes: Record<string, unknown>, fallback: string) {
  const { id } = await currentUser();
  const result = await call(() => backend().from("profiles").update(changes).eq("id", id).select("id"), fallback);
  if (!result.data?.length) throw new ApiError("Your profile is not set up yet.", 404);
}

export async function saveProfile(profile: Omit<UserProfile, "email">) {
  const linkedin = profile.linkedin.trim();
  if (linkedin && !LINKEDIN_PATTERN.test(linkedin)) throw new ApiError("Use your linkedin.com profile link.", 422);
  const headline = profile.headline.trim();
  const about = profile.bio.trim();
  await updateOwn({
    full_name: profile.name.trim(),
    username: profile.username.trim().toLowerCase(),
    title: headline || null,
    full_title: headline || null,
    role_family: profile.roleFamily || null,
    company: profile.company.trim() || null,
    bio: about.slice(0, 200) || null,
    about: about || null,
    linkedin: linkedin || null,
    tags: profile.referringFor.split(",").map((tag) => tag.trim()).filter(Boolean),
    open_to_referring: profile.openToRefer,
  }, "Could not save your profile. Please try again.");
}
export const savePrivacy = (settings: PrivacySettings) => updateOwn({
  listed: settings.listed, show_company: settings.showCompany, show_response: settings.showResponse,
  show_linkedin: settings.showLinkedin, who_can_request: settings.whoCanRequest,
}, "Could not save your privacy settings. Please try again.");
export const savePreferences = (settings: NotificationPreferences) => updateOwn({
  email_new_request: settings.emailNewRequest, email_replies: settings.emailReplies, email_digest: settings.emailDigest,
  app_new_request: settings.appNewRequest, app_replies: settings.appReplies,
}, "Could not save your preferences. Please try again.");

export async function readNotification(id: string) {
  await call(() => backend().from("notifications").update({ read: true }).eq("id", id), "Could not mark the notification read.");
}
export async function readAllNotifications() {
  await call(() => backend().from("notifications").update({ read: true }).eq("read", false), "Could not mark notifications read.");
}
export async function changeReferralStatus(id: string, status: RequestStatus) {
  await call(() => backend().rpc("set_referral_status", { p_request_id: id, p_status: status }), "Could not update this request.");
}
export async function sendReferral(
  body: { referrer_username: string; role: string; job_url: string; message: string },
  resume?: File | null,
) {
  const args: Record<string, unknown> = {
    p_referrer_username: body.referrer_username, p_role: body.role, p_job_url: body.job_url, p_message: body.message,
  };
  if (resume) {
    const problem = validateResume(resume);
    if (problem) throw new ApiError(problem, 422);
    args.p_resume_name = resume.name;
    args.p_resume_base64 = bytesToBase64(new Uint8Array(await resume.arrayBuffer()));
  }
  await call(() => backend().rpc("send_referral_request", args), "Could not send this request.");
}
/** Fetches a request's resume through the access-checked function and saves it to the user's device. */
export async function downloadResume(requestId: string) {
  const { data } = await call(() => backend().rpc("get_request_resume", { p_request_id: requestId }), "Could not download this resume.");
  const file = data as { file_name?: string; content_type?: string; content_base64?: string } | null;
  if (!file?.file_name || !file.content_base64) throw new ApiError("Could not download this resume.", 500);
  saveFile(file.file_name, file.content_type ?? "", base64ToBytes(file.content_base64));
}
