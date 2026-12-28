import { NextRequest, NextResponse } from "next/server";
import { getAdminClient } from "@/lib/usage";
import { unauthorized, userIdFrom } from "@/lib/quest/api";
import { ELA_OPEN_TO_STUDENTS } from "@/lib/ela/access";
import { maxRequired, planHasTextbooks } from "@/lib/textbook-access";

type Access =
  | { userId: string; isTeacher: boolean; grade: 6 | 7 | 8; error?: undefined }
  | { error: NextResponse; userId?: undefined; isTeacher?: undefined; grade?: undefined };

/** Who is asking. Teachers need Teacher Max; students need Max, and ELA_OPEN_TO_STUDENTS to be on. */
export async function elaAccess(req: NextRequest): Promise<Access> {
  const userId = await userIdFrom(req);
  if (!userId) return { error: unauthorized() };
  const { data } = await getAdminClient().from("profiles").select("role, grade_level, tier").eq("id", userId).maybeSingle();
  if (data?.role === "teacher" || (ELA_OPEN_TO_STUDENTS && data?.role === "k12")) {
    if (!(await planHasTextbooks(userId, data))) return { error: maxRequired(data.role === "teacher") };
    const grade = Math.min(8, Math.max(6, Number(data.grade_level) || 6)) as 6 | 7 | 8;
    return { userId, isTeacher: data.role === "teacher", grade };
  }
  return { error: NextResponse.json({ error: "The ELA lessons aren't open to students yet." }, { status: 403 }) };
}

/** An error response if the user can't open ELA lessons, or null if they can. */
export async function elaAccessError(req: NextRequest): Promise<NextResponse | null> {
  return (await elaAccess(req)).error ?? null;
}
