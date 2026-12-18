// Server-only: the Math Quest engine — diagnostic, post-check, and daily practice.
// Students only ever get approved questions. All progress is stored per student and skill.

import type { SupabaseClient } from "@supabase/supabase-js";
import { getAdminClient } from "@/lib/usage";
import { SKILLS, SKILLS_BY_ID, SKILL_CODES, diagnosticOrder, prerequisiteChain, sectionOf, type Strand } from "./skills";
import { MISCONCEPTIONS_BY_ID } from "./misconceptions";
import { badgesFor, dayStart, localDayKey, newBadges, streakFrom, weekStart, type Badge, type ProgressStats } from "./progress";
import { strengthsAndFocus, topicScores } from "./reports";
import {
  initSearch, levelOf, levelSkills, nextSearchStrand, placementFrom, placementFromSearch, skipLevel, updateSearch,
  type DiagnosticResult, type Placement, type StrandSearch,
} from "./placement";
import { checkAnswer, type QuestChoice, type QuestItem } from "./answers";
import { CHALLENGE_INTRO, challengeEligible, challengeShare, nextGradeSkills, offerChallenge } from "@/lib/learning-engine";
import {
  DIAGNOSTIC_KNOWN_RIGHT_ANSWERS, MASTERED_AT, MIN_ATTEMPTS_FOR_MASTERY, diagnosticPrior, nextReviewDate, scoreOf, statusOf, updatePKnown, type SkillStatus,
} from "./mastery";

export const DIAGNOSTIC_MAX_QUESTIONS = 30;
export const POST_MAX_SKILLS = 8;
export const POST_ITEMS_PER_SKILL = 2;
export const DAILY_GOAL = 15;
/** Phases that count as questions answered (daily goal, streaks, badges). */
const COUNTED_PHASES = ["practice", "review", "challenge"];
/** A practice session: answers within this many minutes of now. */
const SESSION_MINUTES = 60;

// ---------- Shared helpers ----------

export interface PublicItem {
  id: string;
  skill_id: string;
  skill_name: string;
  kind: "multiple_choice" | "numeric";
  stem: string;
  choices: string[] | null;
}

/** What the student sees: no answer, no explanation, no misconception tags. Choices are shuffled. */
export function toPublic(item: QuestItem): PublicItem {
  const choices = item.choices ? shuffle(item.choices.map((c) => c.text)) : null;
  return { id: item.id, skill_id: item.skill_id, skill_name: SKILLS_BY_ID[item.skill_id]?.name ?? "", kind: item.kind, stem: item.stem, choices };
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** The student's grade, clamped to the pilot's 6–8. Null if they're not a grades 6–8 student. */
export async function questGradeFor(supabase: SupabaseClient, studentId: string): Promise<number | null> {
  const { data } = await supabase.from("profiles").select("role, grade_level").eq("id", studentId).maybeSingle();
  const grade = parseInt(data?.grade_level ?? "", 10);
  if (data?.role !== "k12" || !(grade >= 6 && grade <= 8)) return null;
  return grade;
}

export async function currentClassId(supabase: SupabaseClient, studentId: string): Promise<string | null> {
  const { data } = await supabase.from("enrollments").select("class_id").eq("student_id", studentId).limit(1).maybeSingle();
  return data?.class_id ?? null;
}

/** Picks an approved question for a skill, preferring ones the student hasn't seen and the wanted difficulty. */
async function pickItem(
  supabase: SupabaseClient, studentId: string, skillId: string,
  opts: { difficulty?: number; exclude?: Set<string> } = {},
): Promise<QuestItem | null> {
  const [{ data: items }, { data: seen }] = await Promise.all([
    supabase.from("quest_items").select("id, skill_id, difficulty, kind, stem, choices, answer, explanation")
      .eq("skill_id", skillId).eq("status", "approved"),
    supabase.from("quest_attempts").select("item_id").eq("student_id", studentId).eq("skill_id", skillId),
  ]);
  const pool = ((items ?? []) as QuestItem[]).filter((i) => !opts.exclude?.has(i.id));
  if (pool.length === 0) return null;
  const seenIds = new Set((seen ?? []).map((s) => s.item_id));
  const score = (i: QuestItem) => (seenIds.has(i.id) ? 10 : 0) + Math.abs(i.difficulty - (opts.difficulty ?? 2)) + Math.random() * 0.5;
  return pool.sort((a, b) => score(a) - score(b))[0];
}

async function getItem(supabase: SupabaseClient, itemId: string): Promise<QuestItem | null> {
  const { data } = await supabase.from("quest_items")
    .select("id, skill_id, difficulty, kind, stem, choices, answer, explanation").eq("id", itemId).maybeSingle();
  return (data as QuestItem) ?? null;
}

async function recordAttempt(supabase: SupabaseClient, row: {
  student_id: string; class_id: string | null; item: QuestItem; phase: string;
  assessment_id?: string | null; correct: boolean; response: string; misconception: string | null; seconds: number | null;
  confidence?: number | null;
}) {
  const { error } = await supabase.from("quest_attempts").insert({
    student_id: row.student_id, class_id: row.class_id, item_id: row.item.id, skill_id: row.item.skill_id,
    phase: row.phase, assessment_id: row.assessment_id ?? null, correct: row.correct,
    response: row.response.slice(0, 200), misconception: row.misconception, seconds: row.seconds,
    ...(row.confidence ? { confidence: row.confidence } : {}),
  });
  if (error) console.error("Failed to record attempt:", error);
}

const clampSeconds = (s: unknown) => {
  const n = Math.round(Number(s));
  return Number.isFinite(n) && n >= 0 ? Math.min(n, 1800) : null;
};

// ---------- Assessments (diagnostic and post-check) ----------

interface Asked { skill_id: string; item_id: string; correct: boolean; difficulty: number; kind?: QuestItem["kind"] }
interface AssessmentState {
  grade: number;
  queue: string[];          // skills still to ask
  asked: Asked[];
  probed: string[];         // skills already asked or queued
  search?: Record<Strand, StrandSearch>; // diagnostic: each strand's level search, asked before the queue
  current: { item_id: string; skill_id: string; search?: Strand } | null;
  max: number;
}

export interface AssessmentProgress {
  assessment_id: string;
  kind: "diagnostic" | "post";
  status: "in_progress" | "completed";
  question: PublicItem | null;
  answered: number;
  total_estimate: number;
  results?: unknown;
}

/** Starts (or resumes) the student's diagnostic or post-check. */
export async function startAssessment(studentId: string, kind: "diagnostic" | "post"): Promise<AssessmentProgress | { error: string }> {
  const supabase = getAdminClient();
  const grade = await questGradeFor(supabase, studentId);
  if (!grade) return { error: "Math Quest is for students in grades 6–8." };
  const classId = await currentClassId(supabase, studentId);

  const { data: existing } = await supabase.from("quest_assessments")
    .select("*").eq("student_id", studentId).eq("kind", kind).eq("status", "in_progress")
    .order("started_at", { ascending: false }).limit(1).maybeSingle();
  if (existing) {
    const state = existing.state as AssessmentState;
    const item = state.current ? await getItem(supabase, state.current.item_id) : null;
    return { assessment_id: existing.id, kind, status: "in_progress", question: item ? toPublic(item) : null, answered: state.asked.length, total_estimate: state.max };
  }

  if (kind === "diagnostic" && !(await diagnosticAvailable(supabase, studentId, classId))) {
    return { error: "You've already found your starting point. Your teacher can open a check-in to take it again." };
  }

  let queue: string[];
  let max: number;
  if (kind === "diagnostic") {
    // Start with the teacher's focus skills, then this grade's skills taking turns across strands;
    // misses lead back to the skills they build on
    const { data: focusRow } = classId
      ? await supabase.from("quest_class_focus").select("skill_ids").eq("class_id", classId).maybeSingle()
      : { data: null };
    queue = diagnosticOrder(grade, (focusRow?.skill_ids as string[] | undefined) ?? []);
    max = DIAGNOSTIC_MAX_QUESTIONS;
  } else {
    queue = await postCheckSkills(supabase, studentId);
    if (queue.length === 0) return { error: "Practice a few skills first, then take the check." };
    queue = queue.flatMap((s) => Array(POST_ITEMS_PER_SKILL).fill(s));
    max = queue.length;
  }

  const state: AssessmentState = {
    grade, queue, asked: [], probed: [...new Set(queue)], current: null, max, ...(kind === "diagnostic" ? { search: initSearch(grade) } : {}),
  };
  const first = await advance(supabase, studentId, state, kind);
  if (!first) return { error: "There aren't enough approved questions yet. Ask your teacher to approve some in Math Quest." };

  const { data: created, error } = await supabase.from("quest_assessments")
    .insert({ student_id: studentId, class_id: classId, kind, state }).select("id").single();
  if (error || !created) {
    console.error("Failed to start assessment:", error);
    return { error: "Couldn't start. Please try again." };
  }
  return { assessment_id: created.id, kind, status: "in_progress", question: toPublic(first), answered: 0, total_estimate: max };
}

/** Moves to the next skill in the queue that has an approved question. Mutates state. */
async function advance(supabase: SupabaseClient, studentId: string, state: AssessmentState, kind: "diagnostic" | "post"): Promise<QuestItem | null> {
  const usedItems = new Set(state.asked.map((a) => a.item_id));
  if (kind === "post") {
    // Avoid questions seen in the diagnostic or practice where possible
    const { data } = await supabase.from("quest_attempts").select("item_id").eq("student_id", studentId);
    for (const r of data ?? []) if (r.item_id) usedItems.add(r.item_id);
  }
  // Diagnostic: first find each strand's level, then use what's left to look for gaps
  if (kind === "diagnostic" && state.search) {
    const { data: approved } = await supabase.from("quest_items").select("skill_id").eq("status", "approved");
    const ready = new Set((approved ?? []).map((a) => a.skill_id));
    const askedSkills = new Set(state.asked.map((a) => a.skill_id));
    while (state.asked.length < state.max) {
      const strand = nextSearchStrand(state.search);
      if (!strand) break;
      const search = state.search[strand];
      let item: QuestItem | null = null;
      for (const id of levelSkills(strand, search.target!).filter((id) => ready.has(id) && !askedSkills.has(id))) {
        item = await pickItem(supabase, studentId, id, { difficulty: 2, exclude: usedItems });
        if (item) break;
      }
      if (item) {
        state.current = { item_id: item.id, skill_id: item.skill_id, search: strand };
        return item;
      }
      skipLevel(search);
    }
  }
  while (state.queue.length && state.asked.length < state.max) {
    const skillId = state.queue.shift()!;
    let item = await pickItem(supabase, studentId, skillId, { difficulty: 2, exclude: usedItems });
    if (!item && kind === "post") item = await pickItem(supabase, studentId, skillId, { difficulty: 2, exclude: new Set(state.asked.map((a) => a.item_id)) });
    if (item) {
      state.current = { item_id: item.id, skill_id: skillId };
      return item;
    }
  }
  state.current = null;
  return null;
}

/** Records an answer and returns the next question, or the results when finished. */
export async function answerAssessment(
  studentId: string, assessmentId: string, itemId: string, response: string, seconds: unknown,
): Promise<AssessmentProgress | { error: string }> {
  const supabase = getAdminClient();
  const { data: assessment } = await supabase.from("quest_assessments").select("*").eq("id", assessmentId).maybeSingle();
  if (!assessment || assessment.student_id !== studentId) return { error: "Not found" };
  if (assessment.status !== "in_progress") return { error: "This check is already finished." };

  const state = assessment.state as AssessmentState;
  if (!state.current || state.current.item_id !== itemId) return { error: "That question isn't the current one. Reload the page." };
  const item = await getItem(supabase, itemId);
  if (!item) return { error: "Question not found" };

  const searchStrand = state.current.search;
  const { correct, misconception } = checkAnswer(item, response);
  await recordAttempt(supabase, {
    student_id: studentId, class_id: assessment.class_id, item, phase: assessment.kind, assessment_id: assessmentId,
    correct, response, misconception, seconds: clampSeconds(seconds),
  });
  state.asked.push({ skill_id: item.skill_id, item_id: item.id, correct, difficulty: item.difficulty, kind: item.kind });

  const skill = SKILLS_BY_ID[item.skill_id];
  if (assessment.kind === "diagnostic" && skill) {
    if (searchStrand && state.search) updateSearch(state.search[searchStrand], state.grade, levelOf(skill), correct);
    if (!correct && levelOf(skill) <= state.grade) {
      // A miss at or below grade level means checking the skills this one builds on, nearest first
      const prereqs = skill.prereqs.filter((p) => !state.probed.includes(p));
      state.queue.unshift(...prereqs);
      state.probed.push(...prereqs);
    }
  }

  const next = await advance(supabase, studentId, state, assessment.kind);
  if (next) {
    await supabase.from("quest_assessments").update({ state }).eq("id", assessmentId);
    return { assessment_id: assessmentId, kind: assessment.kind, status: "in_progress", question: toPublic(next), answered: state.asked.length, total_estimate: Math.max(state.max, state.asked.length + 1) };
  }

  const results = assessment.kind === "diagnostic"
    ? await finishDiagnostic(supabase, studentId, state)
    : await finishPostCheck(supabase, studentId, state);
  await supabase.from("quest_assessments")
    .update({ state, status: "completed", results, completed_at: new Date().toISOString() }).eq("id", assessmentId);
  return { assessment_id: assessmentId, kind: assessment.kind, status: "completed", question: null, answered: state.asked.length, total_estimate: state.asked.length, results };
}

/** The first diagnostic is always available; after that only when a check-in has opened since the last one. */
async function diagnosticAvailable(supabase: SupabaseClient, studentId: string, classId: string | null): Promise<boolean> {
  const { data: last } = await supabase.from("quest_assessments").select("completed_at")
    .eq("student_id", studentId).eq("kind", "diagnostic").eq("status", "completed")
    .order("completed_at", { ascending: false }).limit(1).maybeSingle();
  if (!last) return true;
  const opened = await checkinOpenedAt(supabase, classId);
  return !!opened && last.completed_at < opened;
}

async function checkinOpenedAt(supabase: SupabaseClient, classId: string | null): Promise<string | null> {
  if (!classId) return null;
  const { data } = await supabase.from("quest_class_focus").select("checkin_opened_at").eq("class_id", classId).maybeSingle();
  return (data as { checkin_opened_at?: string | null } | null)?.checkin_opened_at ?? null;
}

/** Placement for a stored diagnostic result (computed for diagnostics saved before placement existed). */
export const placementOf = (results: unknown, grade: number): Placement => {
  const r = results as { placement?: Placement; skills?: { skill_id: string; result: DiagnosticResult }[] } | null;
  return r?.placement ?? placementFrom(r?.skills ?? [], grade);
};

async function finishDiagnostic(supabase: SupabaseClient, studentId: string, state: AssessmentState) {
  const result = new Map<string, { result: DiagnosticResult; difficulty: number; kind?: QuestItem["kind"] }>();
  for (const a of state.asked) {
    // If a skill was asked twice, a miss wins
    const prev = result.get(a.skill_id);
    if (!prev || !a.correct) result.set(a.skill_id, { result: a.correct ? "correct" : "wrong", difficulty: a.difficulty, kind: a.kind });
  }
  // Skills a correct answer builds on are probably known
  for (const a of state.asked.filter((x) => x.correct)) {
    for (const p of prerequisiteChain(a.skill_id)) if (!result.has(p)) result.set(p, { result: "inferred_known", difficulty: 2 });
  }
  // Grade-level skills and missed skills' foundations we didn't get to
  const untested = [
    ...SKILLS.filter((s) => s.grade === state.grade && !s.advanced).map((s) => s.id),
    ...state.asked.filter((a) => !a.correct).flatMap((a) => SKILLS_BY_ID[a.skill_id]?.prereqs ?? []),
  ];
  for (const id of untested) if (!result.has(id)) result.set(id, { result: "inferred_unsure", difficulty: 2 });

  // Missing an above-grade question isn't a weak spot: it only sets the placement
  const aboveGrade = (id: string) => SKILLS_BY_ID[id] && levelOf(SKILLS_BY_ID[id]) > state.grade;
  const toSave = [...result.entries()].filter(([id, r]) => !(aboveGrade(id) && r.result === "wrong"));

  // Skills already practiced keep their progress: a direct answer updates the estimate, an
  // inferred one leaves it alone. Everything else starts from the diagnostic.
  const now = new Date().toISOString();
  const { data: existing } = await supabase.from("quest_mastery").select("skill_id, p_known, attempts, mastered_at")
    .eq("student_id", studentId).in("skill_id", toSave.map(([id]) => id));
  const practiced = new Map((existing ?? []).filter((m) => m.attempts > 0).map((m) => [m.skill_id, m]));
  const fresh = toSave.filter(([id]) => !practiced.has(id)).map(([skill_id, r]) => ({
    student_id: studentId, skill_id, p_known: diagnosticPrior(r.result, r.difficulty),
    // A skill the diagnostic showed they know starts its score cap as if answered right 3 times,
    // so the first practice answer doesn't make the score drop
    attempts: 0, correct: r.result === "correct" || r.result === "inferred_known" ? DIAGNOSTIC_KNOWN_RIGHT_ANSWERS : 0,
    streak: 0, review_step: 0, mastered_at: null, next_review: null, updated_at: now,
  }));
  const { error } = fresh.length ? await supabase.from("quest_mastery").upsert(fresh, { onConflict: "student_id,skill_id" }) : { error: null };
  if (error) console.error("Failed to save diagnostic mastery:", error);
  await Promise.all(toSave.filter(([id, r]) => practiced.has(id) && (r.result === "correct" || r.result === "wrong")).map(([id, r]) => {
    const m = practiced.get(id)!;
    const p = updatePKnown(m.p_known, r.result === "correct", r.kind ?? "multiple_choice");
    // A mastered skill that's now missed goes back into review
    const lost = m.mastered_at && p < MASTERED_AT;
    return supabase.from("quest_mastery").update({
      p_known: p, updated_at: now, ...(lost ? { mastered_at: null, review_step: 0, next_review: now } : {}),
    }).eq("student_id", studentId).eq("skill_id", id);
  }));

  const skills = [...result.entries()].map(([skill_id, r]) => ({
    skill_id, name: SKILLS_BY_ID[skill_id]?.name, grade: SKILLS_BY_ID[skill_id]?.grade,
    result: r.result, status: statusOf(diagnosticPrior(r.result, r.difficulty), 0),
  }));
  const { data: earlier } = await supabase.from("quest_assessments").select("results, completed_at")
    .eq("student_id", studentId).eq("kind", "diagnostic").eq("status", "completed").order("completed_at", { ascending: true });
  const previous = earlier?.length ? earlier[earlier.length - 1] : null;
  return {
    questions: state.asked.length,
    correct: state.asked.filter((a) => a.correct).length,
    gaps: skills.filter((s) => s.result === "wrong" && !aboveGrade(s.skill_id)).map((s) => s.skill_id),
    skills,
    placement: state.search ? placementFromSearch(state.search, state.grade) : placementFrom(skills, state.grade),
    round: (earlier?.length ?? 0) + 1,
    previous: previous ? { completed_at: previous.completed_at, placement: placementOf(previous.results, state.grade) } : null,
  };
}

/** Skills for the post-check: what the student practiced, weakest first, plus diagnostic gaps. */
async function postCheckSkills(supabase: SupabaseClient, studentId: string): Promise<string[]> {
  const diag = await latestDiagnostic(supabase, studentId);
  const since = diag?.completed_at ?? new Date(0).toISOString();
  const { data: practiced } = await supabase.from("quest_attempts").select("skill_id")
    .eq("student_id", studentId).in("phase", ["practice", "review"]).gte("created_at", since);
  const counts = new Map<string, number>();
  for (const p of practiced ?? []) counts.set(p.skill_id, (counts.get(p.skill_id) ?? 0) + 1);
  const gaps: string[] = (diag?.results as { gaps?: string[] } | null)?.gaps ?? [];
  const ordered = [...new Set([...gaps.filter((g) => counts.has(g)), ...[...counts.entries()].sort((a, b) => b[1] - a[1]).map(([s]) => s), ...gaps])];
  return ordered.slice(0, POST_MAX_SKILLS);
}

async function latestDiagnostic(supabase: SupabaseClient, studentId: string) {
  const { data } = await supabase.from("quest_assessments").select("id, results, completed_at")
    .eq("student_id", studentId).eq("kind", "diagnostic").eq("status", "completed")
    .order("completed_at", { ascending: false }).limit(1).maybeSingle();
  return data;
}

async function finishPostCheck(supabase: SupabaseClient, studentId: string, state: AssessmentState) {
  const skillIds = [...new Set(state.asked.map((a) => a.skill_id))];
  const diag = await latestDiagnostic(supabase, studentId);
  const { data: diagAttempts } = diag
    ? await supabase.from("quest_attempts").select("skill_id, correct").eq("student_id", studentId).eq("assessment_id", diag.id).in("skill_id", skillIds)
    : { data: [] as { skill_id: string; correct: boolean }[] };
  const { data: mastery } = await supabase.from("quest_mastery").select("skill_id, p_known").eq("student_id", studentId).in("skill_id", skillIds);

  const skills = skillIds.map((skill_id) => {
    const post = state.asked.filter((a) => a.skill_id === skill_id);
    const pre = (diagAttempts ?? []).filter((a) => a.skill_id === skill_id);
    return {
      skill_id, name: SKILLS_BY_ID[skill_id]?.name,
      pre_correct: pre.length ? pre.filter((a) => a.correct).length / pre.length : null,
      post_correct: post.filter((a) => a.correct).length / post.length,
      p_known: mastery?.find((m) => m.skill_id === skill_id)?.p_known ?? null,
    };
  });
  const compared = skills.filter((s) => s.pre_correct !== null);
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  return {
    questions: state.asked.length,
    correct: state.asked.filter((a) => a.correct).length,
    pre_average: avg(compared.map((s) => s.pre_correct as number)),
    post_average_same_skills: avg(compared.map((s) => s.post_correct)),
    post_average: avg(skills.map((s) => s.post_correct)),
    skills,
  };
}

// ---------- Daily practice ----------

interface MasteryRow {
  skill_id: string; p_known: number; attempts: number; correct: number; streak: number;
  review_step: number; next_review: string | null; mastered_at: string | null;
}

export type PracticePhase = "practice" | "review" | "challenge";

export interface PracticeQuestion {
  question: PublicItem;
  phase: PracticePhase;
  reason: string;
  /** A grade-ahead Challenge ⭐ bonus question (spec 5A): misses never count against the student. */
  challenge?: boolean;
}

/**
 * Grade-ahead Challenge ⭐ question (spec 5A), or null. After a missed Challenge item the student
 * gets one similar item. Otherwise about 10% of mixed practice (5–20%, adjusted weekly by how the
 * student does on them), only while the session is going well, never two in a row, and only from
 * next-grade skills that build on skills the student is solid on.
 */
async function pickChallenge(
  supabase: SupabaseClient, studentId: string, grade: number,
  history: { skill_id: string; item_id: string | null; phase: string; correct: boolean; created_at: string }[],
  mastery: Map<string, MasteryRow>,
): Promise<PracticeQuestion | null> {
  if (grade >= 8) return null; // Math Quest covers grades 6–8, so 8th graders have no next grade here
  const [last, beforeLast] = history;
  if (last?.phase === "challenge" && !last.correct && beforeLast?.phase !== "challenge") {
    const similar = await pickItem(supabase, studentId, last.skill_id, { difficulty: 1, exclude: new Set(last.item_id ? [last.item_id] : []) });
    if (similar) return { question: toPublic(similar), phase: "challenge", challenge: true, reason: "Challenge ⭐ Try one more like it." };
  }

  const sessionStart = Date.now() - SESSION_MINUTES * 60_000;
  const session = history.filter((h) => h.phase !== "challenge" && Date.parse(h.created_at) >= sessionStart).map((h) => h.correct);
  const { data: past } = await supabase.from("quest_attempts").select("correct, created_at").eq("student_id", studentId)
    .eq("phase", "challenge").gte("created_at", new Date(Date.now() - 84 * 86_400_000).toISOString());
  const thisWeek = weekStart(0);
  const weeks = new Map<string, { right: number; total: number }>();
  for (const a of past ?? []) {
    const w = weekStart(0, new Date(a.created_at));
    if (w >= thisWeek) continue;
    const row = weeks.get(w) ?? { right: 0, total: 0 };
    row.total += 1; if (a.correct) row.right += 1;
    weeks.set(w, row);
  }
  const share = challengeShare([...weeks.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, v]) => v));
  if (!offerChallenge({ share, lastWasChallenge: last?.phase === "challenge", sessionResults: session, roll: Math.random() })) return null;

  // On-grade skills the student is solid on: 85%+ over their last 10 answers, and passed a spaced review
  const results = new Map<string, boolean[]>();
  for (const h of history) {
    if (h.phase !== "practice" && h.phase !== "review") continue;
    results.set(h.skill_id, [...(results.get(h.skill_id) ?? []), h.correct]);
  }
  const solid = SKILLS.filter((s) => s.grade === grade).map((s) => s.id).filter((id) => {
    const m = mastery.get(id);
    return challengeEligible(results.get(id) ?? [], !!m?.mastered_at && (m?.review_step ?? 0) >= 1);
  });
  const candidates = shuffle([...new Set(solid.flatMap((id) => nextGradeSkills(id, grade)))]);
  for (const skillId of candidates.slice(0, 5)) {
    const item = await pickItem(supabase, studentId, skillId, { difficulty: 1 });
    if (item) return { question: toPublic(item), phase: "challenge", challenge: true, reason: `Challenge ⭐ ${CHALLENGE_INTRO}` };
  }
  return null;
}

/** Chooses the next practice question: about 60% this week's topic, 25% weak spots, 15% review. */
export async function nextPractice(studentId: string): Promise<PracticeQuestion | { error: string }> {
  const supabase = getAdminClient();
  const grade = await questGradeFor(supabase, studentId);
  if (!grade) return { error: "Math Quest is for students in grades 6–8." };
  const classId = await currentClassId(supabase, studentId);

  const [{ data: rows }, { data: focusRow }, { data: recent }] = await Promise.all([
    supabase.from("quest_mastery").select("skill_id, p_known, attempts, correct, streak, review_step, next_review, mastered_at").eq("student_id", studentId),
    classId ? supabase.from("quest_class_focus").select("skill_ids").eq("class_id", classId).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("quest_attempts").select("skill_id, item_id, phase, correct, created_at").eq("student_id", studentId)
      .in("phase", COUNTED_PHASES).order("created_at", { ascending: false }).limit(400),
  ]);
  const mastery = new Map(((rows ?? []) as MasteryRow[]).map((r) => [r.skill_id, r]));
  const p = (id: string) => mastery.get(id)?.p_known ?? 0.3;
  const isMastered = (id: string) => !!mastery.get(id)?.mastered_at;
  const history = (recent ?? []) as { skill_id: string; item_id: string | null; phase: string; correct: boolean; created_at: string }[];

  const challenge = await pickChallenge(supabase, studentId, grade, history, mastery);
  if (challenge) return challenge;

  // Mix topics: avoid the skill just practiced when there's anything else to ask (spec 4)
  const overused = history.find((h) => h.phase !== "challenge")?.skill_id ?? null;
  let avoid: string | null = overused;

  /** If a skill's foundations are shaky, practice the weakest foundation first. */
  const goBack = (id: string): { id: string; via?: string } => {
    const weakPrereq = (SKILLS_BY_ID[id]?.prereqs ?? []).filter((pr) => mastery.has(pr) && p(pr) < 0.6).sort((a, b) => p(a) - p(b))[0];
    return weakPrereq ? { id: weakPrereq, via: id } : { id };
  };

  // No focus set: the grade's core skills, plus challenge skills once their foundations are mastered
  const focusIds: string[] = ((focusRow as { skill_ids?: string[] } | null)?.skill_ids?.length
    ? (focusRow as { skill_ids: string[] }).skill_ids
    : SKILLS.filter((s) => s.grade === grade && (!s.advanced || s.prereqs.every(isMastered))).map((s) => s.id));

  const now = Date.now();
  const buckets: { weight: number; phase: "practice" | "review"; pick: () => { id: string; via?: string; reason: string } | null }[] = [
    { weight: 0.6, phase: "practice", pick: () => {
      const id = focusIds.filter((f) => !isMastered(f) && f !== avoid).sort((a, b) => p(a) - p(b))[0];
      if (!id) return null;
      const target = goBack(id);
      return { ...target, reason: target.via ? `Building a foundation for ${SKILLS_BY_ID[target.via]?.name}` : "This week's topic" };
    } },
    { weight: 0.25, phase: "practice", pick: () => {
      const id = [...mastery.values()].filter((r) => !r.mastered_at && r.p_known < 0.6 && r.skill_id !== avoid)
        .sort((a, b) => a.p_known - b.p_known)[0]?.skill_id;
      if (!id) return null;
      const target = goBack(id);
      return { ...target, reason: target.via ? `Building a foundation for ${SKILLS_BY_ID[target.via]?.name}` : "Strengthening a weak spot" };
    } },
    { weight: 0.15, phase: "review", pick: () => {
      const due = [...mastery.values()].filter((r) => r.mastered_at && r.next_review && Date.parse(r.next_review) <= now && r.skill_id !== avoid)
        .sort((a, b) => Date.parse(a.next_review!) - Date.parse(b.next_review!))[0];
      return due ? { id: due.skill_id, reason: "Quick review to keep it fresh" } : null;
    } },
  ];

  // Weighted random over buckets that have something to offer
  let options = buckets.map((b) => ({ ...b, choice: b.pick() })).filter((b) => b.choice);
  if (options.length === 0 && overused) {
    // Only the skill just practiced is left: allow it again
    avoid = null;
    options = buckets.map((b) => ({ ...b, choice: b.pick() })).filter((b) => b.choice);
  }
  if (options.length === 0) return { error: "You've mastered everything available right now. Great work!" };
  let r = Math.random() * options.reduce((s, o) => s + o.weight, 0);
  const chosen = options.find((o) => (r -= o.weight) <= 0) ?? options[options.length - 1];

  const skillId = chosen.choice!.id;
  const difficulty = p(skillId) < 0.4 ? 1 : p(skillId) < 0.75 ? 2 : 3;
  const item = await pickItem(supabase, studentId, skillId, { difficulty });
  if (!item) {
    // No approved questions for that skill yet: try the others in order
    for (const o of options) {
      const alt = o.choice && o.choice.id !== skillId ? await pickItem(supabase, studentId, o.choice.id, { difficulty: 2 }) : null;
      if (alt) return { question: toPublic(alt), phase: o.phase, reason: o.choice!.reason };
    }
    return { error: "Your teacher is still getting questions ready. Check back soon." };
  }
  return { question: toPublic(item), phase: chosen.phase, reason: chosen.choice!.reason };
}

/**
 * Practice one skill the student picked from the skill list (any grade). Questions get harder as
 * the score rises, and the question just answered isn't repeated right away.
 */
export async function nextSkillPractice(studentId: string, skillId: string, lastItemId?: string | null): Promise<PracticeQuestion | { error: string }> {
  const supabase = getAdminClient();
  if (!(await questGradeFor(supabase, studentId))) return { error: "Math Quest is for students in grades 6–8." };
  const skill = SKILLS_BY_ID[skillId];
  if (!skill) return { error: "Skill not found" };
  const { data: row } = await supabase.from("quest_mastery").select("p_known").eq("student_id", studentId).eq("skill_id", skillId).maybeSingle();
  const p = (row as { p_known: number } | null)?.p_known ?? 0.3;
  const difficulty = p < 0.4 ? 1 : p < 0.75 ? 2 : 3;
  const item = (lastItemId ? await pickItem(supabase, studentId, skillId, { difficulty, exclude: new Set([lastItemId]) }) : null)
    ?? await pickItem(supabase, studentId, skillId, { difficulty });
  if (!item) return { error: "Questions for this skill aren't ready yet. Try another skill, or ask your teacher." };
  return { question: toPublic(item), phase: "practice", reason: "" };
}

export interface PracticeFeedback {
  correct: boolean;
  correct_answer: string;
  explanation: string;
  mini_lesson: { name: string; text: string } | null;
  status: SkillStatus;
  p_before: number;
  p_after: number;
  score_before: number;
  score_after: number;
  just_mastered: boolean;
  /** Badges this answer earned, to celebrate. */
  new_badges: Badge[];
  streak: number;
  /** Set for a Challenge ⭐ item: the student's total Challenge stars. */
  challenge?: { stars: number };
}

/** Checks a practice answer, updates mastery and review schedule, and returns feedback. */
export async function answerPractice(
  studentId: string, itemId: string, response: string, requestedPhase: PracticePhase, seconds: unknown, tzOffset = 0, confidence: number | null = null,
): Promise<PracticeFeedback | { error: string }> {
  const supabase = getAdminClient();
  const grade = await questGradeFor(supabase, studentId);
  if (!grade) return { error: "Math Quest is for students in grades 6–8." };
  const item = await getItem(supabase, itemId);
  if (!item) return { error: "Question not found" };
  const classId = await currentClassId(supabase, studentId);
  // Only a question from a higher grade can be a Challenge item
  const isChallenge = requestedPhase === "challenge" && (SKILLS_BY_ID[item.skill_id]?.grade ?? 0) > grade;
  const phase: PracticePhase = isChallenge ? "challenge" : requestedPhase === "review" ? "review" : "practice";

  const { correct, misconception } = checkAnswer(item, response);
  await recordAttempt(supabase, {
    student_id: studentId, class_id: classId, item, phase, correct, response, misconception, seconds: clampSeconds(seconds), confidence,
  });

  const { data: row } = await supabase.from("quest_mastery").select("*").eq("student_id", studentId).eq("skill_id", item.skill_id).maybeSingle();
  const before = (row as MasteryRow | null) ?? { skill_id: item.skill_id, p_known: 0.3, attempts: 0, correct: 0, streak: 0, review_step: 0, next_review: null, mastered_at: null };
  const correctText = item.kind === "multiple_choice" ? (item.choices as QuestChoice[]).find((c) => c.correct)?.text ?? item.answer : item.answer;

  if (isChallenge) {
    // Bonus question: no change to the skill's score, mastery, review schedule or streak (spec 5A)
    const [{ stats }, { count: stars }] = await Promise.all([
      progressStats(supabase, studentId, tzOffset),
      supabase.from("quest_attempts").select("id", { count: "exact", head: true }).eq("student_id", studentId).eq("phase", "challenge").eq("correct", true),
    ]);
    const score = row ? scoreOf(before.p_known, before.attempts, before.mastered_at, before.correct) : 0;
    return {
      correct, correct_answer: correctText, explanation: item.explanation, mini_lesson: null,
      status: row ? statusOf(before.p_known, before.attempts) : "not_started",
      p_before: before.p_known, p_after: before.p_known, score_before: score, score_after: score,
      just_mastered: false, new_badges: [], streak: stats.streak,
      challenge: { stars: stars ?? 0 },
    };
  }
  const pAfter = updatePKnown(before.p_known, correct, item.kind);
  const attempts = before.attempts + 1;
  const now = new Date();

  let { mastered_at, review_step, next_review } = before;
  let justMastered = false;
  if (!mastered_at && pAfter >= MASTERED_AT && attempts >= MIN_ATTEMPTS_FOR_MASTERY) {
    mastered_at = now.toISOString();
    review_step = 0;
    next_review = nextReviewDate(0, now).toISOString();
    justMastered = true;
  } else if (mastered_at && phase === "review") {
    if (correct) {
      review_step = before.review_step + 1;
      next_review = nextReviewDate(review_step, now).toISOString();
    } else {
      review_step = 0;
      next_review = nextReviewDate(0, now).toISOString();
      if (pAfter < 0.8) mastered_at = null; // slipped: back into regular practice
    }
  }

  await supabase.from("quest_mastery").upsert({
    student_id: studentId, skill_id: item.skill_id, p_known: pAfter, attempts, correct: before.correct + (correct ? 1 : 0),
    streak: correct ? before.streak + 1 : 0, review_step, next_review, mastered_at,
    last_practiced: now.toISOString(), updated_at: now.toISOString(),
  }, { onConflict: "student_id,skill_id" });

  // What this answer changed for streaks and badges
  const { stats, times } = await progressStats(supabase, studentId, tzOffset);
  const mastered = new Set(stats.mastered);
  if (justMastered) mastered.delete(item.skill_id);
  const statsBefore: ProgressStats = { ...stats, answered: stats.answered - 1, streak: streakFrom(times.slice(1), tzOffset), mastered };

  const m = misconception ? MISCONCEPTIONS_BY_ID[misconception] : null;
  return {
    correct,
    correct_answer: correctText,
    explanation: item.explanation,
    mini_lesson: m && m.id !== "computation-slip" ? { name: m.name, text: m.miniLesson } : null,
    status: statusOf(pAfter, attempts),
    p_before: before.p_known,
    p_after: pAfter,
    score_before: row ? scoreOf(before.p_known, before.attempts, before.mastered_at, before.correct) : 0,
    score_after: scoreOf(pAfter, attempts, mastered_at, before.correct + (correct ? 1 : 0)),
    just_mastered: justMastered,
    new_badges: newBadges(statsBefore, stats),
    streak: stats.streak,
  };
}

/**
 * A finished textbook lesson feeds the same skill's mastery in Math Quest, so the topic gets spaced
 * review there (learning engine spec 3, review stage). Only the first try at each graded problem
 * counts, and only the first time the lesson is finished. Records no Quest attempts.
 */
export async function applyTextbookResults(studentId: string, skillId: string, problems: { right: boolean; firstTry: boolean; kind: "multiple_choice" | "numeric" }[]) {
  const supabase = getAdminClient();
  if (!(await questGradeFor(supabase, studentId)) || !SKILLS_BY_ID[skillId] || problems.length === 0) return;
  const { data: row } = await supabase.from("quest_mastery").select("*").eq("student_id", studentId).eq("skill_id", skillId).maybeSingle();
  const before = (row as MasteryRow | null) ?? { skill_id: skillId, p_known: 0.3, attempts: 0, correct: 0, streak: 0, review_step: 0, next_review: null, mastered_at: null };
  let p = before.p_known;
  let streak = before.streak;
  let right = 0;
  for (const pr of problems) {
    const ok = pr.right && pr.firstTry;
    p = updatePKnown(p, ok, pr.kind);
    streak = ok ? streak + 1 : 0;
    if (ok) right += 1;
  }
  const attempts = before.attempts + problems.length;
  const now = new Date();
  let { mastered_at, review_step, next_review } = before;
  if (!mastered_at && p >= MASTERED_AT && attempts >= MIN_ATTEMPTS_FOR_MASTERY) {
    mastered_at = now.toISOString();
    review_step = 0;
    next_review = nextReviewDate(0, now).toISOString();
  }
  const { error } = await supabase.from("quest_mastery").upsert({
    student_id: studentId, skill_id: skillId, p_known: p, attempts, correct: before.correct + right,
    streak, review_step, next_review, mastered_at, last_practiced: now.toISOString(), updated_at: now.toISOString(),
  }, { onConflict: "student_id,skill_id" });
  if (error) console.error("Updating mastery from the textbook failed:", error);
}

// ---------- Student overview ----------

export async function studentOverview(studentId: string, tzOffset = 0) {
  const supabase = getAdminClient();
  const grade = await questGradeFor(supabase, studentId);
  if (!grade) return { eligible: false as const };
  const classId = await currentClassId(supabase, studentId);
  const startOfDay = new Date(dayStart(tzOffset));
  const monday = weekStart(tzOffset);

  const [{ data: assessments }, { data: mastery }, { data: today }, { data: focus }, { data: approved }, progress, classDone] = await Promise.all([
    supabase.from("quest_assessments").select("id, kind, status, results, completed_at").eq("student_id", studentId).order("started_at", { ascending: false }),
    supabase.from("quest_mastery").select("skill_id, p_known, attempts, correct, mastered_at").eq("student_id", studentId),
    supabase.from("quest_attempts").select("correct, seconds").eq("student_id", studentId).in("phase", COUNTED_PHASES).gte("created_at", startOfDay.toISOString()),
    classId ? supabase.from("quest_class_focus").select("skill_ids, post_check_open, weekly_goal, checkin_opened_at").eq("class_id", classId).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("quest_items").select("skill_id").eq("status", "approved"),
    progressStats(supabase, studentId, tzOffset),
    classId ? classQuestionsSince(supabase, classId, monday) : Promise.resolve(0),
  ]);
  const weeklyGoal = (focus as { weekly_goal?: number | null } | null)?.weekly_goal ?? null;
  const ready = new Set((approved ?? []).map((a) => a.skill_id));
  const latest = (kind: string) => (assessments ?? []).find((a) => a.kind === kind) ?? null;
  const masteryById = new Map((mastery ?? []).map((m) => [m.skill_id, m]));
  // The latest finished diagnostic counts even while a check-in retake is in progress
  const diagnostics = (assessments ?? []).filter((a) => a.kind === "diagnostic");
  const lastDone = diagnostics.find((a) => a.status === "completed") ?? null;
  const diagnostic = lastDone ?? diagnostics[0] ?? null;
  const checkinOpened = (focus as { checkin_opened_at?: string | null } | null)?.checkin_opened_at ?? null;
  const checkinDue = !!lastDone && !!checkinOpened && lastDone.completed_at < checkinOpened;

  return {
    eligible: true as const,
    grade,
    diagnostic: diagnostic ? {
      status: diagnostic.status, results: diagnostic.results,
      placement: lastDone ? placementOf(lastDone.results, grade) : null,
      first_placement: lastDone && diagnostics.filter((a) => a.status === "completed").length > 1
        ? placementOf(diagnostics.filter((a) => a.status === "completed").at(-1)!.results, grade) : null,
    } : null,
    checkin: checkinDue ? { in_progress: diagnostics[0]?.status === "in_progress" } : null,
    post: latest("post") ? { status: latest("post")!.status, results: latest("post")!.results } : null,
    post_check_open: !!(focus as { post_check_open?: boolean } | null)?.post_check_open,
    progress: {
      streak: progress.stats.streak,
      answered: progress.stats.answered,
      // Milestones, plus topic badges for Foundations and the student's grade (and any earned elsewhere)
      badges: badgesFor(progress.stats).filter((b) => b.kind === "milestone" || b.earned || b.section === grade || (b.section ?? 0) <= 5),
      week_questions: progress.times.filter((t) => t >= monday).length,
      week_mastered: (mastery ?? []).filter((m) => m.mastered_at && m.mastered_at >= monday).length,
    },
    class_goal: classId && weeklyGoal ? { goal: weeklyGoal, done: classDone } : null,
    today: {
      answered: (today ?? []).length,
      correct: (today ?? []).filter((t) => t.correct).length,
      minutes: Math.round((today ?? []).reduce((s, t) => s + (t.seconds ?? 0), 0) / 60),
      goal: DAILY_GOAL,
    },
    // Every skill, so students can browse other grades too
    skills: SKILLS.map((s) => {
      const m = masteryById.get(s.id);
      return {
        id: s.id, code: SKILL_CODES[s.id], name: s.name, grade: s.grade, section: sectionOf(s), strand: s.strand, nad: s.nad, advanced: !!s.advanced,
        status: m?.mastered_at ? "mastered" : statusOf(m?.p_known, m?.attempts ?? 0),
        score: scoreOf(m?.p_known, m?.attempts ?? 0, m?.mastered_at ?? null, m?.correct ?? 0),
        practiced: (m?.attempts ?? 0) > 0,
        ready: ready.has(s.id),
      };
    }),
  };
}

// ---------- Streaks, badges, goals and certificates ----------

/** Everything badges and streaks are computed from, plus recent practice times (newest first). */
async function progressStats(supabase: SupabaseClient, studentId: string, tzOffset: number): Promise<{ stats: ProgressStats; times: string[] }> {
  const since = new Date(Date.now() - 120 * 86_400_000).toISOString();
  const [{ count }, { data: recent }, { data: mastered }, { data: diagnostic }] = await Promise.all([
    supabase.from("quest_attempts").select("id", { count: "exact", head: true }).eq("student_id", studentId).in("phase", COUNTED_PHASES),
    supabase.from("quest_attempts").select("created_at").eq("student_id", studentId).in("phase", COUNTED_PHASES)
      .gte("created_at", since).order("created_at", { ascending: false }).limit(1000),
    supabase.from("quest_mastery").select("skill_id").eq("student_id", studentId).not("mastered_at", "is", null),
    supabase.from("quest_assessments").select("results").eq("student_id", studentId).eq("kind", "diagnostic").eq("status", "completed")
      .order("completed_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  const times = (recent ?? []).map((r) => r.created_at as string);
  return {
    times,
    stats: {
      answered: count ?? 0,
      streak: streakFrom(times, tzOffset),
      mastered: new Set((mastered ?? []).map((m) => m.skill_id)),
      diagnosticGaps: new Set(((diagnostic?.results as { gaps?: string[] } | null)?.gaps) ?? []),
    },
  };
}

/** Practice questions the whole class has answered since a time (for the weekly class goal). */
export async function classQuestionsSince(supabase: SupabaseClient, classId: string, since: string): Promise<number> {
  const { count } = await supabase.from("quest_attempts").select("id", { count: "exact", head: true })
    .eq("class_id", classId).in("phase", COUNTED_PHASES).gte("created_at", since);
  return count ?? 0;
}

export interface Certificate {
  student_id: string; name: string; grade: number | null;
  week_questions: number; week_mastered: string[]; streak: number; badges: number;
}

/** This week's achievements for certificates, one per student. */
export async function certificatesFor(studentIds: string[], tzOffset = 0): Promise<Certificate[]> {
  if (studentIds.length === 0) return [];
  const supabase = getAdminClient();
  const monday = weekStart(tzOffset);
  const { data: profiles } = await supabase.from("profiles").select("id, display_name, grade_level").in("id", studentIds);
  const certificates = await Promise.all((profiles ?? []).map(async (p) => {
    const [{ stats, times }, { data: masteredRows }] = await Promise.all([
      progressStats(supabase, p.id, tzOffset),
      supabase.from("quest_mastery").select("skill_id").eq("student_id", p.id).gte("mastered_at", monday),
    ]);
    return {
      student_id: p.id,
      name: p.display_name || "Student",
      grade: p.grade_level ? Number(p.grade_level) : null,
      week_questions: times.filter((t) => t >= monday).length,
      week_mastered: (masteredRows ?? []).map((m) => SKILLS_BY_ID[m.skill_id]?.name).filter((n): n is string => !!n),
      streak: stats.streak,
      badges: badgesFor(stats).filter((b) => b.earned).length,
    };
  }));
  return certificates.sort((a, b) => a.name.localeCompare(b.name));
}

// ---------- Teacher reports ----------

/** Everything about one student's Math Quest work, for the teacher's detail view and parent summaries. */
export async function studentReport(studentId: string, tzOffset = 0) {
  const supabase = getAdminClient();
  const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const [{ data: profile }, { data: mastery }, { data: attempts }, { data: diagnostics }, progress, { count: lessonsOpened }] = await Promise.all([
    supabase.from("profiles").select("id, display_name, grade_level").eq("id", studentId).maybeSingle(),
    supabase.from("quest_mastery").select("skill_id, p_known, attempts, correct, mastered_at, last_practiced").eq("student_id", studentId),
    supabase.from("quest_attempts").select("skill_id, phase, correct, misconception, seconds, created_at")
      .eq("student_id", studentId).gte("created_at", since).order("created_at", { ascending: false }).limit(1000),
    supabase.from("quest_assessments").select("results, completed_at").eq("student_id", studentId).eq("kind", "diagnostic").eq("status", "completed")
      .order("completed_at", { ascending: true }),
    progressStats(supabase, studentId, tzOffset),
    supabase.from("quest_lesson_views").select("skill_id", { count: "exact", head: true }).eq("student_id", studentId).gte("last_viewed_at", since),
  ]);
  const diagnostic = diagnostics?.at(-1) ?? null;
  const rows = (mastery ?? []) as { skill_id: string; p_known: number; attempts: number; correct: number; mastered_at: string | null; last_practiced: string | null }[];
  const practice = (attempts ?? []).filter((a) => a.phase === "practice" || a.phase === "review");
  const topics = topicScores(rows);

  // Questions per day for the last 14 days, oldest first
  const days: { date: string; questions: number; correct: number; minutes: number }[] = [];
  for (let i = 13; i >= 0; i--) days.push({ date: localDayKey(Date.now() - i * 86_400_000, tzOffset), questions: 0, correct: 0, minutes: 0 });
  const dayIndex = new Map(days.map((d, i) => [d.date, i]));
  for (const a of practice) {
    const i = dayIndex.get(localDayKey(a.created_at, tzOffset));
    if (i === undefined) continue;
    days[i].questions++;
    if (a.correct) days[i].correct++;
    days[i].minutes += (a.seconds ?? 0) / 60;
  }
  days.forEach((d) => { d.minutes = Math.round(d.minutes); });

  const mistakeCounts = new Map<string, number>();
  for (const a of attempts ?? []) {
    if (a.misconception && a.misconception !== "computation-slip") mistakeCounts.set(a.misconception, (mistakeCounts.get(a.misconception) ?? 0) + 1);
  }

  return {
    student: { id: studentId, name: profile?.display_name || "Student", grade: profile?.grade_level ? Number(profile.grade_level) : null },
    totals: {
      questions_30d: practice.length,
      accuracy_30d: practice.length ? Math.round((practice.filter((a) => a.correct).length / practice.length) * 100) : null,
      minutes_30d: Math.round(practice.reduce((t, a) => t + (a.seconds ?? 0), 0) / 60),
      mastered: rows.filter((r) => r.mastered_at).length,
      streak: progress.stats.streak,
      lessons_30d: lessonsOpened ?? 0,
    },
    badges: badgesFor(progress.stats).filter((b) => b.earned).map((b) => b.name),
    diagnostic: diagnostic ? {
      completed_at: diagnostic.completed_at,
      gaps: ((diagnostic.results as { gaps?: string[] }).gaps ?? []).map((g) => SKILLS_BY_ID[g]?.name ?? g),
    } : null,
    // Placement at each diagnostic and check-in, oldest first
    placements: (diagnostics ?? []).map((d) => ({ completed_at: d.completed_at as string, ...placementOf(d.results, Number(profile?.grade_level) || 6) })),
    topics,
    ...strengthsAndFocus(topics),
    skills: rows
      .filter((r) => SKILLS_BY_ID[r.skill_id])
      .map((r) => ({
        id: r.skill_id, code: SKILL_CODES[r.skill_id], name: SKILLS_BY_ID[r.skill_id].name, section: sectionOf(SKILLS_BY_ID[r.skill_id]),
        score: scoreOf(r.p_known, r.attempts, r.mastered_at, r.correct), attempts: r.attempts, mastered: !!r.mastered_at, last_practiced: r.last_practiced,
      }))
      .sort((a, b) => a.section - b.section || a.code.localeCompare(b.code, undefined, { numeric: true })),
    mistakes: [...mistakeCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)
      .map(([id, count]) => ({ id, name: MISCONCEPTIONS_BY_ID[id]?.name ?? id, count })),
    activity: days,
    recent: practice.slice(0, 15).map((a) => ({ skill: SKILLS_BY_ID[a.skill_id]?.name ?? a.skill_id, correct: a.correct, at: a.created_at })),
  };
}

export type StudentReport = Awaited<ReturnType<typeof studentReport>>;
