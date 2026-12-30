import { NextRequest, NextResponse } from "next/server";
import { requireTeacher } from "@/lib/api-auth";
import { unauthorized, userIdFrom } from "@/lib/quest/api";
import { getAdminClient } from "@/lib/usage";
import { mayInvite } from "@/lib/teacher-invites";
import { approveBySchoolEmail, isAppAdmin, readApprovalRequest } from "@/lib/teacher-approval";

const failed = () => NextResponse.json({ error: "Couldn't check your teacher account. Please try again." }, { status: 500 });

// Where a teacher's own approval stands (null for students), and whether this account is an app owner
export async function GET(req: NextRequest) {
  const userId = await userIdFrom(req);
  if (!userId) return unauthorized();
  try {
    const db = getAdminClient();
    const [{ data: profile }, admin] = await Promise.all([
      db.from("profiles").select("role").eq("id", userId).maybeSingle(),
      isAppAdmin(db, userId),
    ]);
    const status = profile?.role === "teacher" ? await approveBySchoolEmail(db, userId) : null;
    let waiting = 0;
    if (admin) {
      const { count } = await db.from("teacher_approvals").select("teacher_id", { count: "exact", head: true }).eq("status", "pending");
      waiting = count ?? 0;
    }
    return NextResponse.json({ status, admin, waiting, can_invite: status === "approved" && (await mayInvite(db, userId)) });
  } catch (e) {
    console.error("Teacher approval GET error:", e);
    return failed();
  }
}

// Ask for approval
export async function POST(req: NextRequest) {
  const auth = await requireTeacher(req);
  if (auth.error) return auth.error;

  const parsed = readApprovalRequest(await req.json().catch(() => null));
  if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });

  // Only a first request is saved: asking again never changes a decision that was already made
  const db = getAdminClient();
  const { error } = await db
    .from("teacher_approvals")
    .upsert({ teacher_id: auth.user.id, status: "pending", ...parsed.request }, { onConflict: "teacher_id", ignoreDuplicates: true });
  if (error) {
    console.error("Teacher approval request failed:", error);
    return NextResponse.json({ error: "Couldn't send your request. Please try again." }, { status: 500 });
  }
  try {
    return NextResponse.json({ status: await approveBySchoolEmail(db, auth.user.id) });
  } catch (e) {
    console.error("Teacher approval POST error:", e);
    return failed();
  }
}
