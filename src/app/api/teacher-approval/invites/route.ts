import { NextRequest, NextResponse } from "next/server";
import { requireTeacher } from "@/lib/api-auth";
import { getAdminClient } from "@/lib/usage";
import { createInvite, redeemInvite } from "@/lib/teacher-invites";

const answer = (r: object) =>
  "error" in r && "status" in r ? NextResponse.json({ error: r.error }, { status: Number(r.status) }) : NextResponse.json(r);

// Make a one-time code for a coworker
export async function POST(req: NextRequest) {
  const auth = await requireTeacher(req);
  if (auth.error) return auth.error;
  return answer(await createInvite(getAdminClient(), auth.user.id));
}

// Use a coworker's code
export async function PUT(req: NextRequest) {
  const auth = await requireTeacher(req);
  if (auth.error) return auth.error;
  const body = await req.json().catch(() => null);
  try {
    return answer(await redeemInvite(getAdminClient(), auth.user.id, body?.code));
  } catch (e) {
    console.error("Teacher invite error:", e);
    return NextResponse.json({ error: "Couldn't check that code. Please try again." }, { status: 500 });
  }
}
