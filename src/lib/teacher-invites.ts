// Server-only: one-time codes a confirmed teacher gives a coworker, for schools whose emails we can't
// recognize. Someone confirmed by an invite can't invite others, so one mistake can't spread.

import { randomInt } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { approvalStatus, neverAStudent } from "@/lib/teacher-approval";

const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const MAX_IN_30_DAYS = 10;

/** What a teacher typed, as a code: "abcd-2345" and "ABCD2345" are the same. Null if it can't be one. */
export function readInviteCode(typed: unknown): string | null {
  const code = typeof typed === "string" ? typed.toUpperCase().replace(/[\s-]/g, "") : "";
  return code.length === 8 && [...code].every((c) => LETTERS.includes(c)) ? code : null;
}

export async function mayInvite(db: SupabaseClient, teacherId: string): Promise<boolean> {
  const { data, error } = await db.from("teacher_approvals").select("status, method").eq("teacher_id", teacherId).maybeSingle();
  return !error && data?.status === "approved" && data.method !== "coworker";
}

type Failed = { error: string; status: number };

export async function createInvite(db: SupabaseClient, teacherId: string): Promise<{ code: string; expires_at: string } | Failed> {
  if (!(await mayInvite(db, teacherId))) return { error: "Your account can't invite other teachers.", status: 403 };
  const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const { count, error: countError } = await db
    .from("teacher_invites").select("code", { count: "exact", head: true }).eq("created_by", teacherId).gte("created_at", since);
  if (countError || count === null) {
    console.error("Teacher invite count failed:", countError);
    return { error: "Couldn't make an invite. Please try again.", status: 500 };
  }
  if (count >= MAX_IN_30_DAYS) return { error: `You can make ${MAX_IN_30_DAYS} invites every 30 days.`, status: 429 };

  const code = Array.from({ length: 8 }, () => LETTERS[randomInt(LETTERS.length)]).join("");
  const { data, error } = await db.from("teacher_invites").insert({ code, created_by: teacherId }).select("code, expires_at").single();
  if (error || !data) {
    console.error("Teacher invite failed:", error);
    return { error: "Couldn't make an invite. Please try again.", status: 500 };
  }
  return data;
}

const BAD_CODE: Failed = { error: "That code doesn't work. It may be mistyped, already used, or more than 14 days old.", status: 400 };

/** Confirms a teacher with a coworker's code, and uses the code up. */
export async function redeemInvite(db: SupabaseClient, teacherId: string, typed: unknown): Promise<{ status: "approved" } | Failed> {
  const code = readInviteCode(typed);
  if (!code) return BAD_CODE;
  const status = await approvalStatus(db, teacherId);
  if (status === "approved") return { status };
  if (status === "declined") return { error: "We couldn't confirm your teacher account. Write to studychalk@icloud.com if this is a mistake.", status: 403 };

  const { data: { user } } = await db.auth.admin.getUserById(teacherId);
  if (!user || !(await neverAStudent(db, user))) {
    return { error: "This account has been used as a student. Make a new account for teaching.", status: 403 };
  }

  const { data: invite } = await db.from("teacher_invites").select("created_by").eq("code", code).maybeSingle();
  if (!invite || invite.created_by === teacherId || !(await mayInvite(db, invite.created_by))) return BAD_CODE;

  // Claimed in one step, so two people can't use the same code
  const now = new Date().toISOString();
  const { data: claimed } = await db
    .from("teacher_invites").update({ used_by: teacherId, used_at: now })
    .eq("code", code).is("used_at", null).gt("expires_at", now).select("code");
  if (!claimed?.length) return BAD_CODE;

  const approved = { status: "approved", method: "coworker", decided_by: invite.created_by, decided_at: now };
  // Fill in only an open decision: an owner may have just declined them
  const { error } = status === "none"
    ? await db.from("teacher_approvals").upsert({ teacher_id: teacherId, ...approved }, { onConflict: "teacher_id", ignoreDuplicates: true })
    : await db.from("teacher_approvals").update(approved).eq("teacher_id", teacherId).eq("status", "pending");
  if (error || (await approvalStatus(db, teacherId)) !== "approved") {
    console.error("Confirming an invited teacher failed:", error);
    return { error: "Something went wrong. Ask your coworker for a new code.", status: 500 };
  }
  return { status: "approved" };
}
