// Server-only: new teachers need approval before they can make a class: automatically with a proven
// school email, otherwise from an app owner. A class code is how a school gives permission for
// children under 13, so not just anyone may hand one out.

import type { SupabaseClient } from "@supabase/supabase-js";
import { provenEmail, schoolDomainFor } from "@/lib/school-email";

export type ApprovalStatus = "none" | "pending" | "approved" | "declined";

export interface ApprovalRequest { school_name: string; school_email: string | null; message: string | null }

/** Where a teacher stands. Throws if it can't be looked up, so an error never counts as approved. */
export async function approvalStatus(db: SupabaseClient, teacherId: string): Promise<ApprovalStatus> {
  const { data, error } = await db.from("teacher_approvals").select("status").eq("teacher_id", teacherId).maybeSingle();
  if (error) throw new Error(`Teacher approval lookup failed: ${error.message}`);
  const status = data?.status;
  return status === "approved" || status === "pending" || status === "declined" ? status : "none";
}

/**
 * Like approvalStatus, but first approves a teacher who proved they own a school email. Anyone who
 * has been a student here waits for an owner, and a declined teacher stays declined.
 */
export async function approveBySchoolEmail(db: SupabaseClient, teacherId: string): Promise<ApprovalStatus> {
  const status = await approvalStatus(db, teacherId);
  if (status === "approved" || status === "declined") return status;

  const { data: { user } } = await db.auth.admin.getUserById(teacherId);
  const email = provenEmail(user);
  if (!user || !email || ["k12", "college"].includes(user.user_metadata?.role)) return status;

  const [trusted, enrolled, profile] = await Promise.all([
    db.from("school_domains").select("domain"),
    db.from("enrollments").select("id", { count: "exact", head: true }).eq("student_id", teacherId),
    db.from("profiles").select("grade_level, career_field").eq("id", teacherId).maybeSingle(),
  ]);
  if (trusted.error || enrolled.error || profile.error || enrolled.count !== 0) return status;
  // Left over when a student switches their role to teacher
  if (!profile.data || profile.data.grade_level || profile.data.career_field) return status;
  const domain = schoolDomainFor(email, (trusted.data ?? []).map((d) => d.domain));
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

/** Why a teacher can't make a class yet, or null if they're approved. */
export function approvalMessage(status: ApprovalStatus): string | null {
  if (status === "approved") return null;
  if (status === "pending") return "Your teacher account isn't confirmed yet. Write to studychalk@icloud.com from your school email, or sign in with your school Google account.";
  if (status === "declined") return "We couldn't confirm your teacher account. Write to studychalk@icloud.com if this is a mistake.";
  return "Tell us where you teach first. You can make a class once your account is approved.";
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
