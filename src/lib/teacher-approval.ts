// Server-only: any teacher can set up a class, but students can only join once the teacher is confirmed:
// by a proven school email, a coworker's invite (teacher-invites.ts) or an app owner. A class code is how
// a school gives permission for children under 13, so not just anyone's code may work.

import type { SupabaseClient, User } from "@supabase/supabase-js";
import { provenEmails, schoolDomainFor } from "@/lib/school-email";

export type ApprovalStatus = "none" | "pending" | "approved" | "declined";

export interface ApprovalRequest { school_name: string; school_email: string | null; message: string | null }

/** Where a teacher stands. Throws if it can't be looked up, so an error never counts as approved. */
export async function approvalStatus(db: SupabaseClient, teacherId: string): Promise<ApprovalStatus> {
  const { data, error } = await db.from("teacher_approvals").select("status").eq("teacher_id", teacherId).maybeSingle();
  if (error) throw new Error(`Teacher approval lookup failed: ${error.message}`);
  const status = data?.status;
  return status === "approved" || status === "pending" || status === "declined" ? status : "none";
}

/** False for anyone who has been a student here, including a student who switched their role to teacher. */
export async function neverAStudent(db: SupabaseClient, user: User): Promise<boolean> {
  if (["k12", "college"].includes(user.user_metadata?.role)) return false;
  const [enrolled, profile] = await Promise.all([
    db.from("enrollments").select("id", { count: "exact", head: true }).eq("student_id", user.id),
    db.from("profiles").select("grade_level, career_field").eq("id", user.id).maybeSingle(),
  ]);
  if (enrolled.error || profile.error || enrolled.count !== 0 || !profile.data) return false;
  return !profile.data.grade_level && !profile.data.career_field;
}

/**
 * Like approvalStatus, but first approves a teacher who proved they own a school email. Anyone who
 * has been a student here waits for an owner, and a declined teacher stays declined.
 */
export async function approveBySchoolEmail(db: SupabaseClient, teacherId: string): Promise<ApprovalStatus> {
  const status = await approvalStatus(db, teacherId);
  if (status === "approved" || status === "declined") return status;

  const { data: { user } } = await db.auth.admin.getUserById(teacherId);
  const emails = provenEmails(user);
  if (!user || !emails.length) return status;

  const [trusted, eligible] = await Promise.all([db.from("school_domains").select("domain"), neverAStudent(db, user)]);
  if (trusted.error || !eligible) return status;
  const schools = (trusted.data ?? []).map((d) => d.domain);
  const domain = emails.map((e) => schoolDomainFor(e, schools)).find(Boolean);
  if (!domain) return status;

  const approved = { status: "approved", method: "school_email", email_domain: domain, decided_at: new Date().toISOString() };
  // An owner may decide at the same moment, so only fill in a decision that's still open
  const { error } = status === "none"
    ? await db.from("teacher_approvals").upsert({ teacher_id: teacherId, ...approved }, { onConflict: "teacher_id", ignoreDuplicates: true })
    : await db.from("teacher_approvals").update(approved).eq("teacher_id", teacherId).eq("status", "pending");
  if (error) console.error("Automatic teacher approval failed:", error);
  return approvalStatus(db, teacherId);
}

export async function isAppAdmin(db: SupabaseClient, userId: string): Promise<boolean> {
  const { data, error } = await db.from("app_admins").select("user_id").eq("user_id", userId).maybeSingle();
  if (error) {
    console.error("App admin lookup failed:", error);
    return false;
  }
  return !!data;
}

const clean = (v: unknown, max: number): string => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Checks what a teacher typed in the request form. */
export function readApprovalRequest(body: unknown): { request: ApprovalRequest } | { error: string } {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const school_name = clean(b.school_name, 150);
  const school_email = clean(b.school_email, 200);
  if (school_name.length < 2) return { error: "Enter the name of your school." };
  if (school_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(school_email)) return { error: "That school email doesn't look right." };
  return { request: { school_name, school_email: school_email || null, message: clean(b.message, 500) || null } };
}
