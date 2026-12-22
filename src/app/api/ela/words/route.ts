import { NextRequest, NextResponse } from "next/server";
import { getAdminClient } from "@/lib/usage";
import { parseTzOffset, streakFrom } from "@/lib/quest/progress";
import { gradeWords } from "@/lib/ela/word-list";
import { LEARNED_BOX, buildSession, isRightWord, nextWordState, pickWords, type WordQuestionKind, type WordState } from "@/lib/ela/words";
import { elaAccess } from "../access";

const KINDS: WordQuestionKind[] = ["meaning", "pick", "type"];

// A Word Trainer session: { session, stats: { learned, learning, due, total, streak }, grade }.
// Teachers get a sample session (?grade=6|7|8); nothing they do is saved.
export async function GET(req: NextRequest) {
  const access = await elaAccess(req);
  if (access.error) return access.error;
  const asked = Number(req.nextUrl.searchParams.get("grade"));
  const grade = access.isTeacher && [6, 7, 8].includes(asked) ? asked : access.grade;
  const words = await gradeWords(grade);
  if (access.isTeacher) {
    return NextResponse.json({ grade, session: buildSession(pickWords(words, [], new Set()), words), stats: { learned: 0, learning: 0, due: 0, total: words.length, streak: 0 } });
  }

  const supabase = getAdminClient();
  const since = new Date(Date.now() - 60 * 86_400_000).toISOString();
  const [states, done, attempts] = await Promise.all([
    supabase.from("ela_words").select("word, box, next_review").eq("student_id", access.userId),
    supabase.from("ela_results").select("skill_id").eq("student_id", access.userId).not("best_score", "is", null),
    supabase.from("ela_word_attempts").select("created_at").eq("student_id", access.userId).gte("created_at", since).order("created_at", { ascending: false }).limit(1000),
  ]);
  const failed = states.error ?? done.error ?? attempts.error;
  if (failed) {
    console.error("Loading the Word Trainer failed:", failed);
    return NextResponse.json({ error: "Couldn't load your words. Please try again." }, { status: 500 });
  }
  const mine = (states.data ?? []) as WordState[];
  const known = new Set(words.map((w) => w.word));
  const current = mine.filter((s) => known.has(s.word));
  return NextResponse.json({
    grade,
    session: buildSession(pickWords(words, mine, new Set((done.data ?? []).map((r) => r.skill_id))), words),
    stats: {
      learned: current.filter((s) => s.box >= LEARNED_BOX).length,
      learning: current.filter((s) => s.box < LEARNED_BOX).length,
      due: current.filter((s) => Date.parse(s.next_review) <= Date.now()).length,
      total: words.length,
      streak: streakFrom((attempts.data ?? []).map((a) => a.created_at), parseTzOffset(req.nextUrl.searchParams.get("tz"))),
    },
  });
}

// A student's first answer to a question: { word, kind, sentence, response }. The server checks it.
export async function POST(req: NextRequest) {
  const access = await elaAccess(req);
  if (access.error) return access.error;
  if (access.isTeacher) return NextResponse.json({ error: "Only students' practice is saved" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const kind = KINDS.find((k) => k === body?.kind);
  const word = (await gradeWords(access.grade)).find((w) => w.word === body?.word);
  if (!word || !kind || typeof body.response !== "string") return NextResponse.json({ error: "Unknown question" }, { status: 400 });
  const right = isRightWord(word, kind, Number.isInteger(body.sentence) ? body.sentence : -1, body.response.slice(0, 500));

  const supabase = getAdminClient();
  const { data: before, error: loadError } = await supabase.from("ela_words")
    .select("word, box, next_review").eq("student_id", access.userId).eq("word", word.word).maybeSingle();
  const next = nextWordState(before as WordState | null, word.word, right);
  const saved = loadError ? null : await Promise.all([
    supabase.from("ela_words").upsert({ student_id: access.userId, ...next, updated_at: new Date().toISOString() }, { onConflict: "student_id,word" }),
    supabase.from("ela_word_attempts").insert({ student_id: access.userId, word: word.word, kind, correct: right }),
  ]);
  const error = loadError ?? saved?.find((r) => r.error)?.error;
  if (error) {
    console.error("Saving a Word Trainer answer failed:", error);
    return NextResponse.json({ error: "Couldn't save that answer." }, { status: 500 });
  }
  return NextResponse.json({ right, box: next.box });
}
