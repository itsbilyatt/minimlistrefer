// Checks the profiles access rules through the Data API, as a signed-out visitor and as two
// signed-in users. Run against the local stack or preview only, never production:
//
//   AMPLIFY_BACKEND_URL=... AMPLIFY_BACKEND_PUBLISHABLE_KEY=... \
//   CHECK_USER_A=<verified email> CHECK_USER_B=<verified work email> CHECK_PASSWORD=... \
//   node scripts/check-access.mjs
//
// The two users must already exist with confirmed emails and no profile row. The script writes
// one profile for each; delete both users afterwards, which deletes their rows too.

import { createClientFromEnv } from "@aws-amplifygen3/backend-client-js";

const password = process.env.CHECK_PASSWORD;
const results = [];
function check(name, ok, detail = "") {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || !detail ? "" : `: ${detail}`}`);
}
const describe = (error) => (error ? `${error.code ?? ""} ${error.message ?? ""}`.trim() : "no error");

async function signedIn(email) {
  const client = createClientFromEnv();
  const { error } = await client.auth.signIn.email({ email, password });
  if (error) throw new Error(`sign-in failed for ${email}: ${describe(error)}`);
  return client;
}

const anon = createClientFromEnv();
const listed = await anon.from("referrer_directory").select("username, role, is_sample, verified, open_to_referring");
check("signed-out visitors can list referrers", !listed.error && listed.data.length > 0, describe(listed.error));
check("listed rows are only open referrers", (listed.data ?? []).every((r) => r.role === "employee" && r.open_to_referring));
const anonId = await anon.from("referrer_directory").select("id").limit(1);
check("signed-out visitors cannot read user ids", Boolean(anonId.error), "id was readable");
const anonProfiles = await anon.from("profiles").select("username").limit(1);
check("signed-out visitors cannot read the profiles table", Boolean(anonProfiles.error) || anonProfiles.data.length === 0);
const anonRequests = await anon.from("sent_requests").select("id").limit(1);
check("signed-out visitors cannot read requests", Boolean(anonRequests.error));
const anonInsert = await anon.from("profiles").insert({ username: "anonprobe", role: "seeker" });
check("signed-out visitors cannot write", Boolean(anonInsert.error));

const a = await signedIn(process.env.CHECK_USER_A);
const b = await signedIn(process.env.CHECK_USER_B);

const forged = await a.from("profiles").insert({ username: "forgedrow", role: "seeker", verified: true, is_sample: true });
check("a user cannot set verified or is_sample", Boolean(forged.error), "insert with protected columns succeeded");
const aRow = await a.from("profiles").insert({ username: "checkseeker", role: "seeker", company: "Ignored" })
  .select("username, role, company, verified, full_name, open_to_referring").single();
check("a seeker can create their own profile", !aRow.error, describe(aRow.error));
check("the database sets identity and drops a seeker's company",
  aRow.data?.verified === false && aRow.data?.company === null && aRow.data?.full_name.length > 0 && !aRow.data?.open_to_referring);
const again = await a.from("profiles").insert({ username: "checkseeker2", role: "seeker" });
check("a user cannot create a second profile", Boolean(again.error));

const bRow = await b.from("profiles").insert({ username: "checkemployee", role: "employee", company: "Check Co" })
  .select("username, verified, email_domain").single();
check("an employee with a confirmed company email is verified", !bRow.error && bRow.data?.verified === true, describe(bRow.error));
const taken = await b.from("profiles").insert({ username: "checkseeker", role: "seeker" });
check("a taken username is refused", Boolean(taken.error));

const aId = (await a.auth.getSession()).data.session?.user.id;
const own = await a.from("profiles").select("username").eq("id", aId).maybeSingle();
check("a user reads their own profile by id", own.data?.username === "checkseeker", describe(own.error));

const aSeesB = await a.from("profiles").select("username").eq("username", "checkemployee");
check("a user cannot read another user's unlisted profile", !aSeesB.error && aSeesB.data.length === 0, describe(aSeesB.error));
const forgedUpdate = await a.from("profiles").update({ verified: true }).eq("id", aId).select();
check("a user cannot set verified on their own row", Boolean(forgedUpdate.error), "update of a protected column succeeded");
const others = await a.from("profiles").update({ bio: "hijacked" }).eq("username", "checkemployee").select();
check("a user cannot edit another user's profile", Boolean(others.error) || others.data.length === 0);
const settings = await a.from("profiles").update({ show_company: false, open_to_referring: true }).eq("id", aId).select("open_to_referring").single();
check("a seeker cannot become open to referring", !settings.error && settings.data?.open_to_referring === false, describe(settings.error));
const sendSelf = await b.rpc("send_referral_request", { p_referrer_username: "checkemployee", p_role: "Self", p_job_url: "https://example.com/job", p_message: "hi" });
check("a referrer cannot send themselves a request", Boolean(sendSelf.error));
const sendUnverified = await a.rpc("send_referral_request", { p_referrer_username: "checkseeker", p_role: "Role", p_job_url: "https://example.com/job", p_message: "hi" });
check("requests to a non-referrer are refused", Boolean(sendUnverified.error));
const anonSend = await anon.rpc("send_referral_request", { p_referrer_username: "checkemployee", p_role: "Role", p_job_url: "https://example.com/job", p_message: "hi" });
check("signed-out visitors cannot send requests", Boolean(anonSend.error));
const directInsert = await a.from("referral_requests").insert({ candidate_id: aId, referrer_id: aId, role: "x", job_url: "https://example.com", message: "x" });
check("requests cannot be written directly", Boolean(directInsert.error));
const del = await a.from("profiles").delete().eq("username", "checkseeker").select();
check("profiles cannot be deleted by users", Boolean(del.error) || del.data.length === 0);

const failed = results.filter((ok) => !ok).length;
console.log(failed ? `${failed} check(s) failed` : `All ${results.length} checks passed`);
process.exitCode = failed ? 1 : 0;
