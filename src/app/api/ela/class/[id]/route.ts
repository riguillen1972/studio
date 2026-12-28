import { NextRequest, NextResponse } from "next/server";
import { getAdminClient } from "@/lib/usage";
import { ownQuestClass, questStudentIds } from "@/lib/quest/teacher";
import { elaLesson } from "@/lib/ela/content";
import { cleanWork, elaTextFields } from "@/lib/ela/results";
import { LEARNED_BOX } from "@/lib/ela/words";
import { elaAccessError } from "../../access";

// For the class's teacher.
//   (none)              { students: [{ id, name, lessons: [...], words: { learned, learning }, week: { answered, right } }] }
//   ?student=&skill=    { writing: [{ label, prompt, text, done }] }: what one student wrote in a lesson
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await elaAccessError(req);
  if (denied) return denied;
  const { id } = await params;
  const owned = await ownQuestClass(req, id);
  if (owned.error) return owned.error;
  const supabase = getAdminClient();
  const ids = await questStudentIds(id);

  const student = req.nextUrl.searchParams.get("student");
  const skill = req.nextUrl.searchParams.get("skill");
  if (student && skill) {
    const lesson = ids.includes(student) ? await elaLesson(skill) : null;
    if (!lesson) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const { data, error } = await supabase.from("ela_results").select("answers, texts").eq("student_id", student).eq("skill_id", skill).maybeSingle();
    if (error) {
      console.error("Loading a student's ELA writing failed:", error);
      return NextResponse.json({ error: "Couldn't load the writing. Please try again." }, { status: 500 });
    }
    const { texts } = cleanWork(lesson, data);
    return NextResponse.json({ writing: elaTextFields(lesson).filter((f) => texts[f.key]?.text.trim()).map(({ key, label, prompt }) => ({ label, prompt, ...texts[key] })) });
  }

  if (!ids.length) return NextResponse.json({ students: [] });
  const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const count = (sid: string, right?: boolean) => {
    const q = supabase.from("ela_word_attempts").select("id", { count: "exact", head: true }).eq("student_id", sid).gte("created_at", weekAgo);
    return right === undefined ? q : q.eq("correct", right);
  };
  const perStudent = await Promise.all(ids.map(async (sid) => {
    const [profile, results, words, answered, right] = await Promise.all([
      supabase.from("profiles").select("display_name").eq("id", sid).maybeSingle(),
      supabase.from("ela_results").select("skill_id, answered, total, score, best_score, attempts, completed_at, updated_at").eq("student_id", sid).order("updated_at", { ascending: false }),
      supabase.from("ela_words").select("box").eq("student_id", sid),
      count(sid), count(sid, true),
    ]);
    const error = results.error ?? words.error ?? answered.error ?? right.error;
    const learned = (words.data ?? []).filter((w) => w.box >= LEARNED_BOX).length;
    return {
      error,
      row: {
        id: sid, name: profile.data?.display_name || "Student", lessons: results.data ?? [],
        words: { learned, learning: (words.data?.length ?? 0) - learned }, week: { answered: answered.count ?? 0, right: right.count ?? 0 },
      },
    };
  }));
  const failed = perStudent.find((s) => s.error);
  if (failed) {
    console.error("Loading class ELA results failed:", failed.error);
    return NextResponse.json({ error: "Couldn't load your students' ELA work. Please try again." }, { status: 500 });
  }
  return NextResponse.json({ students: perStudent.map((s) => s.row).sort((a, b) => a.name.localeCompare(b.name)) });
}
