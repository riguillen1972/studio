// Server-only: confirms a teacher whose school isn't on our list by having Claude look the school up.
// Nobody has to approve anything by hand.

import type { SupabaseClient } from "@supabase/supabase-js";
import { domainToTrust, provenEmails } from "@/lib/school-email";
import { lookUpSchool, type SchoolLookup } from "@/lib/school-lookup";
import { approveBySchoolEmail, neverAStudent, type ApprovalStatus } from "@/lib/teacher-approval";

const DAY = 86_400_000;
const CHECK_AGAIN_AFTER_DAYS = 30;
/** Each lookup costs a few cents, so there's a limit for everyone together and for one account. */
const MAX_A_DAY = 50;
const MAX_A_DAY_EACH = 3;

export type ReviewOutcome =
  | "confirmed"
  | "no_school_email" // they haven't connected an account whose address could be a school's
  | "not_found"
  | "busy"; // being checked right now, over the daily limit, or Claude couldn't be reached

export async function reviewSchool(
  db: SupabaseClient, teacherId: string, lookUp: (domain: string) => Promise<SchoolLookup> = lookUpSchool,
): Promise<{ status: ApprovalStatus; outcome: ReviewOutcome }> {
  const status = await approveBySchoolEmail(db, teacherId);
  if (status === "approved") return { status, outcome: "confirmed" };
  if (status === "declined") return { status, outcome: "not_found" };

  const { data: { user } } = await db.auth.admin.getUserById(teacherId);
  const domain = provenEmails(user).map(domainToTrust).find(Boolean);
  if (!user || !domain) return { status, outcome: "no_school_email" };
  if (!(await neverAStudent(db, user))) return { status, outcome: "not_found" };

  const { data: before, error } = await db.from("school_reviews").select("status, checked_at").eq("domain", domain).maybeSingle();
  if (error) throw new Error(`School review lookup failed: ${error.message}`);
  const age = before ? Date.now() - Date.parse(before.checked_at) : 0;
  // A check that never finished can be tried again after 5 minutes
  if (before?.status === "checking" && age < 5 * 60_000) return { status, outcome: "busy" };
  if (before && before.status !== "checking" && age < CHECK_AGAIN_AFTER_DAYS * DAY) return { status, outcome: "not_found" };

  const since = new Date(Date.now() - DAY).toISOString();
  const today = () => db.from("school_reviews").select("domain", { count: "exact", head: true }).gte("checked_at", since);
  const [all, mine] = await Promise.all([today(), today().eq("requested_by", teacherId)]);
  if (all.error || mine.error || (all.count ?? MAX_A_DAY) >= MAX_A_DAY || (mine.count ?? MAX_A_DAY_EACH) >= MAX_A_DAY_EACH) return { status, outcome: "busy" };

  // Claim it, so two page loads don't pay for the same lookup
  const row = { status: "checking", requested_by: teacherId, checked_at: new Date().toISOString() };
  const claim = before
    ? await db.from("school_reviews").update(row).eq("domain", domain).eq("checked_at", before.checked_at).select("domain")
    : await db.from("school_reviews").insert({ domain, ...row }).select("domain");
  if (claim.error || !claim.data?.length) return { status, outcome: "busy" };

  let found: SchoolLookup;
  try {
    found = await lookUp(domain);
  } catch (e) {
    console.error("School lookup failed:", e);
    return { status, outcome: "busy" };
  }
  await db.from("school_reviews").update({ status: found.isSchool ? "school" : "not_confirmed", school_name: found.school, source_url: found.page }).eq("domain", domain);
  if (!found.isSchool) return { status, outcome: "not_found" };

  const { error: trustError } = await db.from("school_domains").upsert({ domain }, { onConflict: "domain", ignoreDuplicates: true });
  if (trustError) throw new Error(`Saving a checked school failed: ${trustError.message}`);
  const after = await approveBySchoolEmail(db, teacherId);
  return { status: after, outcome: after === "approved" ? "confirmed" : "not_found" };
}
