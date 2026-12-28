import { NextRequest, NextResponse } from "next/server";
import { getAdminClient } from "@/lib/usage";
import { unauthorized, userIdFrom } from "@/lib/quest/api";

// Fields students may see. Never answer_key, and not content_raw (the teacher's unprocessed paste).
const STUDENT_FIELDS = "id, class_id, type, title, subject, content_parsed, due_date, created_at";

// A student's active homework and quizzes across all their classes. ?id=... returns one.
export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Missing or invalid authorization header" }, { status: 401 });
    }
    const supabase = getAdminClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser(authHeader.split(" ")[1]);
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: enrollments } = await supabase
      .from("enrollments")
      .select("class_id, classes(name)")
      .eq("student_id", user.id);

    const classNames = new Map<string, string>();
    for (const e of enrollments ?? []) {
      const cls = Array.isArray(e.classes) ? e.classes[0] : e.classes;
      classNames.set(e.class_id, (cls as { name?: string } | null)?.name ?? "Class");
    }
    if (classNames.size === 0) {
      return NextResponse.json({ data: [] });
    }

    let query = supabase
      .from("context_packs")
      .select(STUDENT_FIELDS)
      .in("class_id", [...classNames.keys()])
      .in("type", ["homework", "quiz"])
      .eq("status", "active");

    const id = req.nextUrl.searchParams.get("id");
    if (id) query = query.eq("id", id);

    const { data: packs, error } = await query;
    if (error) {
      console.error("Assignments query failed:", error);
      return NextResponse.json({ error: "Failed to load assignments" }, { status: 500 });
    }

    // The student's own submissions and grades (not the answers they wrote, to keep the payload small)
    const packIds = (packs ?? []).map((p) => p.id);
    const { data: submissions } = packIds.length
      ? await supabase
          .from("assignment_submissions")
          .select("context_pack_id, status, score, ai_feedback, teacher_feedback, submitted_at")
          .eq("student_id", user.id)
          .in("context_pack_id", packIds)
      : { data: [] };
    const submissionByPack = new Map((submissions ?? []).map((s) => [s.context_pack_id, s]));

    // Soonest due first; undated assignments after, newest first
    const sorted = (packs ?? [])
      .map((p) => ({ ...p, class_name: classNames.get(p.class_id) ?? "Class", submission: submissionByPack.get(p.id) ?? null }))
      .sort((a, b) => {
        if (a.due_date && b.due_date) return a.due_date.localeCompare(b.due_date);
        if (a.due_date) return -1;
        if (b.due_date) return 1;
        return b.created_at.localeCompare(a.created_at);
      });

    return NextResponse.json({ data: sorted });
  } catch (error) {
    console.error("Assignments API error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// Records that a student opened an assignment. Body: { id, tool: "homework" | "quiz" }
export async function POST(req: NextRequest) {
  try {
    const userId = await userIdFrom(req);
    if (!userId) return unauthorized();

    const body = await req.json().catch(() => null);
    const id = body?.id;
    const tool = body?.tool;
    if (typeof id !== "string" || (tool !== "homework" && tool !== "quiz")) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    // The class comes from the assignment, not the browser, and the student must be in it
    const supabase = getAdminClient();
    const { data: pack } = await supabase.from("context_packs").select("id, class_id").eq("id", id).eq("status", "active").maybeSingle();
    const { data: enrollment } = pack
      ? await supabase.from("enrollments").select("class_id").eq("class_id", pack.class_id).eq("student_id", userId).limit(1).maybeSingle()
      : { data: null };
    if (!pack || !enrollment) return NextResponse.json({ error: "Assignment not found" }, { status: 404 });

    const { error } = await supabase.from("study_tool_usage").insert({
      user_id: userId, tool_id: tool, class_id: pack.class_id, context_pack_id: pack.id, input_summary: "Started assignment",
    });
    if (error) {
      console.error("Assignment start insert failed:", error);
      return NextResponse.json({ error: "Failed to record the start" }, { status: 500 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Assignments API POST error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
