import { NextRequest, NextResponse } from "next/server";
import { unauthorized, userIdFrom } from "@/lib/quest/api";
import { getAdminClient } from "@/lib/usage";
import { isAppAdmin } from "@/lib/teacher-approval";
import { domainToTrust, provenEmail } from "@/lib/school-email";

// For the app's owners only: see new teachers, approve or decline them, and choose trusted school domains

async function requireAdmin(req: NextRequest): Promise<{ userId: string } | { error: NextResponse }> {
  const userId = await userIdFrom(req);
  if (!userId) return { error: unauthorized() };
  if (!(await isAppAdmin(getAdminClient(), userId))) {
    return { error: NextResponse.json({ error: "Only the app's owner can open this page." }, { status: 403 }) };
  }
  return { userId };
}

const couldntSave = () => NextResponse.json({ error: "Couldn't save that. Please try again." }, { status: 500 });

export async function GET(req: NextRequest) {
  const who = await requireAdmin(req);
  if ("error" in who) return who.error;

  const db = getAdminClient();
  // Everyone except teachers who were here before approvals started
  const [{ data, error }, { data: domains, error: domainError }] = await Promise.all([
    db.from("teacher_approvals")
      .select("teacher_id, status, method, email_domain, school_name, school_email, message, requested_at")
      .or("method.is.null,method.neq.existing")
      .order("requested_at", { ascending: false })
      .limit(100),
    db.from("school_domains").select("domain").order("domain"),
  ]);
  if (error || domainError) {
    console.error("Teacher requests query failed:", error ?? domainError);
    return NextResponse.json({ error: "Couldn't load the requests." }, { status: 500 });
  }

  const ids = (data ?? []).map((r) => r.teacher_id);
  const [{ data: profiles }, users] = await Promise.all([
    ids.length ? db.from("profiles").select("id, display_name").in("id", ids) : Promise.resolve({ data: [] }),
    Promise.all(ids.map((id) => db.auth.admin.getUserById(id))),
  ]);
  const names = new Map((profiles ?? []).map((p) => [p.id, p.display_name]));
  // The sign-in email comes from the login itself, because a profile's email can be edited
  const logins = new Map(users.flatMap(({ data: d }) => (d.user ? [[d.user.id, d.user] as const] : [])));

  return NextResponse.json({
    domains: (domains ?? []).map((d) => d.domain),
    requests: (data ?? []).map((r) => {
      const proven = provenEmail(logins.get(r.teacher_id));
      return {
        ...r,
        name: names.get(r.teacher_id) ?? null,
        email: logins.get(r.teacher_id)?.email ?? null,
        email_proven: !!proven,
        can_trust: domainToTrust(proven),
      };
    }),
  });
}

export async function PATCH(req: NextRequest) {
  const who = await requireAdmin(req);
  if ("error" in who) return who.error;

  const body = await req.json().catch(() => null);
  const decision = body?.decision;
  if (typeof body?.teacher_id !== "string" || (decision !== "approved" && decision !== "declined")) {
    return NextResponse.json({ error: "Choose approve or decline." }, { status: 400 });
  }
  const db = getAdminClient();

  // "Also approve everyone at this school": only for an email this teacher proved is theirs
  let domain: string | null = null;
  if (decision === "approved" && body.trust_domain === true) {
    const { data: { user } } = await db.auth.admin.getUserById(body.teacher_id);
    domain = domainToTrust(provenEmail(user));
    if (!domain) return NextResponse.json({ error: "That email can't be used to approve a whole school." }, { status: 400 });
  }

  // Any decision can be changed later. Declining an approved teacher closes their class to new students.
  const { data, error } = await db
    .from("teacher_approvals")
    .update({ status: decision, method: "owner", decided_at: new Date().toISOString(), decided_by: who.userId })
    .eq("teacher_id", body.teacher_id)
    .neq("status", decision)
    .select("teacher_id");
  if (error) {
    console.error("Teacher decision failed:", error);
    return couldntSave();
  }
  if (!data?.length) return NextResponse.json({ error: "That was already decided. Refresh the page." }, { status: 409 });

  if (domain) {
    const { error: e } = await db.from("school_domains").upsert({ domain, added_by: who.userId }, { onConflict: "domain", ignoreDuplicates: true });
    if (e) {
      console.error("Trusting a school domain failed:", e);
      return NextResponse.json({ error: "The teacher is approved, but the school's domain wasn't saved." }, { status: 500 });
    }
  }
  return NextResponse.json({ status: decision, domain });
}

// Stop approving a school's emails automatically. Teachers who are already approved stay approved.
export async function DELETE(req: NextRequest) {
  const who = await requireAdmin(req);
  if ("error" in who) return who.error;
  const domain = req.nextUrl.searchParams.get("domain");
  if (!domain) return NextResponse.json({ error: "Choose a school domain." }, { status: 400 });
  const { error } = await getAdminClient().from("school_domains").delete().eq("domain", domain);
  if (error) {
    console.error("Removing a school domain failed:", error);
    return couldntSave();
  }
  return NextResponse.json({ removed: domain });
}
