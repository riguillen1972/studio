import { NextRequest, NextResponse } from "next/server";
import { getAdminClient } from "@/lib/usage";
import { unauthorized, userIdFrom } from "@/lib/quest/api";
import { ELA_FOR_STUDENTS } from "@/lib/ela/access";

/** Teachers can always open ELA lessons; students only once ELA_FOR_STUDENTS is on. Returns an error response, or null if allowed. */
export async function elaAccessError(req: NextRequest): Promise<NextResponse | null> {
  const userId = await userIdFrom(req);
  if (!userId) return unauthorized();
  const { data } = await getAdminClient().from("profiles").select("role").eq("id", userId).maybeSingle();
  if (data?.role === "teacher" || (ELA_FOR_STUDENTS && data?.role === "k12")) return null;
  return NextResponse.json({ error: "The ELA lessons aren't open to students yet." }, { status: 403 });
}
