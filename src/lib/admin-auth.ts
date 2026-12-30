import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { unauthorized, userIdFrom } from "@/lib/quest/api";
import { getAdminClient } from "@/lib/usage";
import { isAppAdmin } from "@/lib/teacher-approval";

/** For pages only the app's owner may use. */
export async function requireAdmin(req: NextRequest): Promise<{ userId: string } | { error: NextResponse }> {
  const userId = await userIdFrom(req);
  if (!userId) return { error: unauthorized() };
  if (!(await isAppAdmin(getAdminClient(), userId))) {
    return { error: NextResponse.json({ error: "Only the app's owner can open this page." }, { status: 403 }) };
  }
  return { userId };
}
