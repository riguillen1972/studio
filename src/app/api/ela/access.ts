import { NextRequest, NextResponse } from "next/server";
import { getAdminClient } from "@/lib/usage";
import { unauthorized, userIdFrom } from "@/lib/quest/api";
import { ELA_OPEN_TO_STUDENTS } from "@/lib/ela/access";

type Access =
  | { userId: string; isTeacher: boolean; grade: 6 | 7 | 8; error?: undefined }
  | { error: NextResponse; userId?: undefined; isTeacher?: undefined; grade?: undefined };

/** Who is asking. Teachers can always open ELA; students only once ELA_OPEN_TO_STUDENTS is on. */
export async function elaAccess(req: NextRequest): Promise<Access> {
  const userId = await userIdFrom(req);
  if (!userId) return { error: unauthorized() };
  const { data } = await getAdminClient().from("profiles").select("role, grade_level").eq("id", userId).maybeSingle();
  if (data?.role === "teacher" || (ELA_OPEN_TO_STUDENTS && data?.role === "k12")) {
    const grade = Math.min(8, Math.max(6, Number(data.grade_level) || 6)) as 6 | 7 | 8;
    return { userId, isTeacher: data.role === "teacher", grade };
  }
  return { error: NextResponse.json({ error: "The ELA lessons aren't open to students yet." }, { status: 403 }) };
}

/** An error response if the user can't open ELA lessons, or null if they can. */
export async function elaAccessError(req: NextRequest): Promise<NextResponse | null> {
  return (await elaAccess(req)).error ?? null;
}
