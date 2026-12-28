// Server-only: who can open the textbooks (the Math Textbook and the ELA lessons).

import { NextResponse } from "next/server";
import { hasTeacherMax } from "./billing";
import { TEXTBOOK_FOR_STUDENTS } from "./textbook";
import { textbookPlanMessage } from "./textbook-plan";
import { getAdminClient } from "./usage";

/** Whether the user's plan includes the textbooks: Teacher Max for teachers, Max for students. */
export async function planHasTextbooks(userId: string, profile: { role?: string | null; tier?: string | null } | null): Promise<boolean> {
  if (profile?.tier !== "max") return false;
  return profile.role === "teacher" ? hasTeacherMax(userId) : true;
}

/** Whether the user can open Math Textbook lessons: the plan, and for students the open/closed switch. */
export async function canOpenMathTextbook(userId: string): Promise<boolean> {
  const { data } = await getAdminClient().from("profiles").select("role, tier").eq("id", userId).maybeSingle();
  if (data?.role !== "teacher" && !(TEXTBOOK_FOR_STUDENTS && data?.role === "k12")) return false;
  return planHasTextbooks(userId, data);
}

export const maxRequired = (isTeacher: boolean) =>
  NextResponse.json({ error: textbookPlanMessage(isTeacher), code: "max_required" }, { status: 403 });
