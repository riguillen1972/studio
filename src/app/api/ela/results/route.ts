import { NextRequest, NextResponse } from "next/server";
import { getAdminClient } from "@/lib/usage";
import { elaLesson } from "@/lib/ela/content";
import { cleanWork, gradeElaWork, mergeWork } from "@/lib/ela/results";
import { elaAccess } from "../access";

// The signed-in student's ELA work.
//   ?skill=<id>  { work: { answers, texts }, result } for one lesson
//   (none)       { results: [{ skill_id, answered, total, score, best_score, attempts, completed_at }] }
export async function GET(req: NextRequest) {
  const access = await elaAccess(req);
  if (access.error) return access.error;
  const supabase = getAdminClient();
  const skill = req.nextUrl.searchParams.get("skill");

  if (!skill) {
    const { data, error } = await supabase.from("ela_results")
      .select("skill_id, answered, total, score, best_score, attempts, completed_at").eq("student_id", access.userId);
    if (error) console.error("Loading ELA results failed:", error);
    return NextResponse.json({ results: data ?? [] });
  }

  const lesson = await elaLesson(skill);
  if (!lesson) return NextResponse.json({ error: "Unknown lesson" }, { status: 404 });
  const { data, error } = await supabase.from("ela_results")
    .select("answers, texts, score, best_score, attempts, completed_at").eq("student_id", access.userId).eq("skill_id", skill).maybeSingle();
  if (error) {
    // Don't open the lesson as if it were empty: saving over it could lose the student's writing
    console.error("Loading ELA work failed:", error);
    return NextResponse.json({ error: "Couldn't load your saved work. Please try again." }, { status: 500 });
  }
  const result = data ? { score: data.score, best_score: data.best_score, attempts: data.attempts, completed_at: data.completed_at } : null;
  return NextResponse.json({ work: cleanWork(lesson, data), result });
}

// Saves a student's work as they go: { skill_id, work, restart? }. The server grades it.
// `restart` clears the answers for another try but keeps the writing and the best score.
export async function PUT(req: NextRequest) {
  const access = await elaAccess(req);
  if (access.error) return access.error;
  if (access.isTeacher) return NextResponse.json({ error: "Teachers preview lessons; only students' work is saved" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const lesson = typeof body?.skill_id === "string" ? await elaLesson(body.skill_id) : null;
  if (!lesson) return NextResponse.json({ error: "Unknown lesson" }, { status: 404 });

  const supabase = getAdminClient();
  const { data: before, error: loadError } = await supabase.from("ela_results")
    .select("answers, texts, score, best_score, attempts, completed_at").eq("student_id", access.userId).eq("skill_id", lesson.skill_id).maybeSingle();
  if (loadError) {
    console.error("Loading ELA work failed:", loadError);
    return NextResponse.json({ error: "Couldn't save your work. Please try again." }, { status: 500 });
  }

  const restart = body.restart === true && !!before?.completed_at;
  const saved = cleanWork(lesson, before);
  const work = restart ? { answers: {}, texts: saved.texts } : mergeWork(saved, cleanWork(lesson, body.work));
  const grade = gradeElaWork(lesson, work);
  const now = new Date().toISOString();
  const result = {
    score: grade.complete ? grade.score : null,
    best_score: grade.complete ? Math.max(grade.score, before?.best_score ?? 0) : before?.best_score ?? null,
    attempts: (before?.attempts ?? 1) + (restart ? 1 : 0),
    completed_at: grade.complete ? before?.completed_at ?? now : null,
  };
  const { error } = await supabase.from("ela_results").upsert({
    student_id: access.userId, skill_id: lesson.skill_id, answers: work.answers, texts: work.texts,
    answered: grade.answered, total: grade.total, ...result, updated_at: now,
  }, { onConflict: "student_id,skill_id" });
  if (error) {
    console.error("Saving ELA work failed:", error);
    return NextResponse.json({ error: "Couldn't save your work. Please try again." }, { status: 500 });
  }
  return NextResponse.json({ result });
}
