import { beforeEach, expect, it, vi } from "vitest";

type Reply = { data: unknown; error: null | { code?: string; message?: string; status?: number } };
const replies = new Map<string, Reply>();
const calls: { table: string; op: string; args: unknown[] }[] = [];

/** A chainable stand-in for the query builder: every step records itself, awaiting gives the table's reply. */
function builder(table: string) {
  const chain: Record<string, unknown> = {};
  for (const op of ["select", "update", "eq", "order", "limit"]) {
    chain[op] = (...args: unknown[]) => { calls.push({ table, op, args }); return chain; };
  }
  chain.maybeSingle = async () => replies.get(table) ?? { data: null, error: null };
  chain.then = (resolve: (value: Reply) => unknown) => resolve(replies.get(table) ?? { data: [], error: null });
  return chain;
}
const rpc = vi.fn(async (): Promise<Reply> => ({ data: null, error: null }));
const getSession = vi.fn(async () => ({ data: { session: { user: { id: "me", email: "me@example.com" } } }, error: null }));
vi.mock("./backend", () => ({ backend: () => ({ from: (table: string) => builder(table), rpc, auth: { getSession } }) }));
const { ApiError, changeReferralStatus, downloadResume, loadWorkspace, readAllNotifications, saveProfile, sendReferral } = await import("./workspace-api");

const card = {
  username: "ref", full_name: "Rae Ferrer", company: "Acme", email_domain: "acme.com", verified: true, title: "Engineer",
  full_title: "Engineer", bio: "", about: "", tags: ["Go"], role_family: "Engineering", response_hours: 5,
  open_to_referring: true, active_referrer: false, who_can_request: "members", linkedin: null, is_sample: false,
};
const own = {
  ...card, username: "me", full_name: "Me", role: "employee", listed: true, show_company: true, show_response: false,
  show_linkedin: false, email_new_request: true, email_replies: true, email_digest: false, app_new_request: true, app_replies: false,
};

beforeEach(() => { replies.clear(); calls.length = 0; rpc.mockClear(); });

it("assembles the workspace from the database rows and hides nothing the views already hid", async () => {
  replies.set("profiles", { data: own, error: null });
  replies.set("sent_requests", { data: [{ id: "r1", role: "SRE", job_url: "https://x.test/1", message: "hi", status: "pending", created_at: "2026-11-09T10:00:00Z", referrer: card }], error: null });
  replies.set("incoming_referrals", { data: [{ id: "i1", role: "PM", job_url: "https://x.test/2", message: "yo", status: "pending", created_at: "2026-11-09T10:00:00Z", candidate_name: "Cam", candidate_headline: "", candidate_email: "", skills: null }], error: null });
  replies.set("referral_timeline", { data: [{ request_id: "r1", label: "Request sent", created_at: "2026-11-09T10:00:00Z" }], error: null });
  replies.set("notifications", { data: [{ id: "n1", text: "Hello", link: "/requests/r1", audience: "all", read: false, created_at: "2026-11-09T10:00:00Z" }], error: null });
  const data = await loadWorkspace();
  expect(data.profile).toMatchObject({ name: "Me", email: "me@example.com", referringFor: "Go", openToRefer: true });
  expect(data.privacy).toMatchObject({ listed: true, showResponse: false });
  expect(data.preferences.appReplies).toBe(false);
  expect(data.requests[0]).toMatchObject({ id: "r1", referrerUsername: "ref", status: "pending" });
  expect(data.requests[0].timeline).toHaveLength(1);
  expect(data.referrals[0]).toMatchObject({ candidateName: "Cam", candidateHeadline: "Job seeker", candidateEmail: "", skills: [] });
  expect(data.notifications[0]).toMatchObject({ to: "/requests/r1", read: false });
  expect(calls.find((c) => c.table === "profiles" && c.op === "eq")?.args).toEqual(["id", "me"]);
});

it("fails the load with a safe message and never exposes database details", async () => {
  replies.set("profiles", { data: own, error: null });
  replies.set("sent_requests", { data: null, error: { code: "XX000", message: "relation secret_table does not exist" } });
  await expect(loadWorkspace()).rejects.toThrow("Could not load your requests.");
});

it("sends a referral through the function and maps its refusal reasons", async () => {
  await sendReferral({ referrer_username: "ref", role: "SRE", job_url: "https://x.test/1", message: "hi" });
  expect(rpc).toHaveBeenCalledWith("send_referral_request", { p_referrer_username: "ref", p_role: "SRE", p_job_url: "https://x.test/1", p_message: "hi" });
  rpc.mockResolvedValueOnce({ data: null, error: { code: "P0001", message: "seekers_only" } });
  await expect(sendReferral({ referrer_username: "ref", role: "SRE", job_url: "https://x.test/1", message: "hi" }))
    .rejects.toThrow("only accepts requests from job seekers");
  rpc.mockResolvedValueOnce({ data: null, error: { code: "23505", message: 'duplicate key value violates unique constraint "referral_requests_one_per_role"' } });
  await expect(sendReferral({ referrer_username: "ref", role: "SRE", job_url: "https://x.test/1", message: "hi" }))
    .rejects.toThrow("already sent this referrer a request");
});

it("changes a referral status through the function", async () => {
  await changeReferralStatus("i1", "accepted");
  expect(rpc).toHaveBeenCalledWith("set_referral_status", { p_request_id: "i1", p_status: "accepted" });
});

it("marks only unread notifications read, scoped by the user's own rows in the database", async () => {
  await readAllNotifications();
  expect(calls.filter((c) => c.table === "notifications").map((c) => [c.op, c.args])).toEqual([["update", [{ read: true }]], ["eq", ["read", false]]]);
});

it("rejects a profile whose LinkedIn link is not on linkedin.com before any write", async () => {
  const profile = { name: "Me", username: "me", headline: "", company: "", bio: "", linkedin: "https://evil.test/me", referringFor: "", openToRefer: false, roleFamily: "" };
  await expect(saveProfile(profile)).rejects.toBeInstanceOf(ApiError);
  expect(calls).toHaveLength(0);
});

it("saves the profile to the signed-in user's own row with tags split and trimmed", async () => {
  replies.set("profiles", { data: [{ id: "me" }], error: null });
  await saveProfile({ name: " Me ", username: "Me_1", headline: "Eng", company: "Acme", bio: "About me", linkedin: "", referringFor: " Go, ,SQL ", openToRefer: true, roleFamily: "Data" });
  const update = calls.find((c) => c.op === "update")?.args[0] as Record<string, unknown>;
  expect(update).toMatchObject({ full_name: "Me", username: "me_1", tags: ["Go", "SQL"], role_family: "Data", linkedin: null, open_to_referring: true });
  expect(update).not.toHaveProperty("verified");
  expect(calls.find((c) => c.op === "eq")?.args).toEqual(["id", "me"]);
});

it("reports a taken username", async () => {
  replies.set("profiles", { data: null, error: { code: "23505", message: "profiles_username_key" } });
  await expect(saveProfile({ name: "Me", username: "taken", headline: "", company: "", bio: "", linkedin: "", referringFor: "", openToRefer: false, roleFamily: "" }))
    .rejects.toThrow("That username is taken.");
});
it("sends the resume as base64 only when a file is attached, and validates it first", async () => {
  const body = { referrer_username: "ref", role: "SRE", job_url: "https://x.test/1", message: "hi" };
  await sendReferral(body, new File([new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d])], "cv.pdf", { type: "application/pdf" }));
  expect(rpc).toHaveBeenCalledWith("send_referral_request", {
    p_referrer_username: "ref", p_role: "SRE", p_job_url: "https://x.test/1", p_message: "hi",
    p_resume_name: "cv.pdf", p_resume_base64: "JVBERi0=",
  });
  rpc.mockClear();
  await expect(sendReferral(body, new File(["x"], "cv.exe"))).rejects.toThrow("PDF, DOC or DOCX");
  expect(rpc).not.toHaveBeenCalled();
});
it("maps the database's resume refusals to safe messages", async () => {
  const body = { referrer_username: "ref", role: "SRE", job_url: "https://x.test/1", message: "hi" };
  const file = new File(["x"], "cv.pdf");
  rpc.mockResolvedValueOnce({ data: null, error: { code: "P0001", message: "invalid_resume" } });
  await expect(sendReferral(body, file)).rejects.toThrow("could not be accepted");
  rpc.mockResolvedValueOnce({ data: null, error: { code: "P0001", message: "resume_too_large" } });
  await expect(sendReferral(body, file)).rejects.toThrow("larger than 2 MB");
});
it("shows the attachment name and size from the request views", async () => {
  replies.set("profiles", { data: own, error: null });
  replies.set("sent_requests", { data: [{ id: "r1", role: "SRE", job_url: "https://x.test/1", message: "hi", status: "pending", created_at: "2026-11-09T10:00:00Z", referrer: card, resume_name: "cv.pdf", resume_size: 2048 }], error: null });
  replies.set("incoming_referrals", { data: [{ id: "i1", role: "PM", job_url: "https://x.test/2", message: "yo", status: "pending", created_at: "2026-11-09T10:00:00Z", candidate_name: "Cam", candidate_headline: "", candidate_email: "", skills: null, resume_name: null, resume_size: null }], error: null });
  const data = await loadWorkspace();
  expect(data.requests[0]).toMatchObject({ resume: "cv.pdf", resumeSize: 2048 });
  expect(data.referrals[0]).toMatchObject({ resume: null, resumeSize: null });
});
it("downloads a resume through the access-checked function and reports a refusal", async () => {
  const create = vi.fn(() => "blob:test");
  Object.assign(URL, { createObjectURL: create, revokeObjectURL: vi.fn() });
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  rpc.mockResolvedValueOnce({ data: { file_name: "cv.pdf", content_type: "application/pdf", content_base64: "JVBERi0=" }, error: null });
  await downloadResume("r1");
  expect(rpc).toHaveBeenCalledWith("get_request_resume", { p_request_id: "r1" });
  expect(click).toHaveBeenCalledOnce();
  rpc.mockResolvedValueOnce({ data: null, error: { code: "P0001", message: "resume_not_found" } });
  await expect(downloadResume("r1")).rejects.toThrow("isn't available to you");
  click.mockRestore();
});