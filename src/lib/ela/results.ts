// Saving a student's work on an ELA lesson: answers to the auto-checked questions, and writing.
// Used by the browser (to save and restore) and by the server, which grades the answers itself.

import { elaQuestions, elaWrittenTasks, isRightEla, type ElaLesson, type ElaQuestion } from "./lesson";

export const ELA_MAX_TRIES = 3;
/** Longest saved piece of writing, in characters (a long essay is about 6,000). */
export const MAX_TEXT = 15_000;

export interface SavedText { text: string; done: boolean }
export interface ElaWork {
  /** The answers tried for each question, in order, by question key. */
  answers: Record<string, string[]>;
  /** The student's writing, by field key (see elaTextFields). */
  texts: Record<string, SavedText>;
}
export const emptyWork = (): ElaWork => ({ answers: {}, texts: {} });

/** A stable key for a question, so saved answers still match after other questions in the lesson change. */
export function questionKey(q: Pick<ElaQuestion, "prompt" | "answer">): string {
  let h = 5381;
  for (const c of `${q.prompt}|${q.answer}`) h = ((h * 33) ^ c.codePointAt(0)!) >>> 0;
  return `q${h.toString(36)}`;
}

/** Every place in a lesson where the student writes. `required` ones must be done to finish the lesson. */
export function elaTextFields(l: ElaLesson): { key: string; label: string; prompt: string; required: boolean }[] {
  const written = elaWrittenTasks(l).map(({ label, task }) => ({ key: label, label: label === "gist" ? "Gist" : "Writing", prompt: task.prompt, required: true }));
  if (l.kind === "sentence") return [...l.combine.map((c, i) => ({ key: `combine-${i}`, label: `Combined sentence ${i + 1}`, prompt: c.sentences.join(" "), required: false })), ...written];
  if (l.kind === "writing") return [...l.plan.boxes.map((b, i) => ({ key: `plan-${i}`, label: `Plan: ${b.label}`, prompt: b.hint, required: false })), ...written];
  if (l.kind === "language") return [
    { key: "edit", label: "Edited paragraph", prompt: l.edit.intro, required: false },
    ...l.build.map((b, i) => ({ key: `build-${i}`, label: `Own sentence ${i + 1}`, prompt: b.prompt, required: false })),
    ...written,
  ];
  return written;
}

const isRecord = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);

/** Keeps only answers and writing that belong to this lesson, within limits. */
export function cleanWork(l: ElaLesson, raw: unknown): ElaWork {
  const work = emptyWork();
  const src = isRecord(raw) ? raw : {};
  const answers = isRecord(src.answers) ? src.answers : {};
  const texts = isRecord(src.texts) ? src.texts : {};
  for (const { q } of elaQuestions(l)) {
    const key = questionKey(q);
    const given = Object.hasOwn(answers, key) ? answers[key] : null;
    if (!Array.isArray(given)) continue;
    const tried = given.filter((x): x is string => typeof x === "string" && !!x.trim()).map((x) => x.slice(0, 500)).slice(0, ELA_MAX_TRIES);
    const at = tried.findIndex((x) => isRightEla(q, x));
    if (tried.length) work.answers[key] = at >= 0 ? tried.slice(0, at + 1) : tried;
  }
  for (const { key } of elaTextFields(l)) {
    const t = Object.hasOwn(texts, key) ? texts[key] : null;
    if (isRecord(t) && typeof t.text === "string") work.texts[key] = { text: t.text.slice(0, MAX_TEXT), done: t.done === true && !!t.text.trim() };
  }
  return work;
}

/**
 * Adds newly sent work to what's already saved. Tries can only be added to, never replaced, so a
 * wrong first answer can't be erased by sending the lesson again. The newest writing wins.
 */
export function mergeWork(saved: ElaWork, sent: ElaWork): ElaWork {
  const answers = { ...saved.answers };
  for (const [key, tried] of Object.entries(sent.answers)) {
    const before = answers[key] ?? [];
    if (tried.length >= before.length && before.every((x, i) => x === tried[i])) answers[key] = tried;
  }
  const texts = { ...saved.texts };
  // Once a piece is marked done it stays done, even if the student keeps revising it
  for (const [key, t] of Object.entries(sent.texts)) texts[key] = { text: t.text, done: t.done || (!!texts[key]?.done && !!t.text.trim()) };
  return { answers, texts };
}

export interface ElaGrade {
  answered: number;
  total: number;
  /** 0–100 over all the lesson's questions: 1 point right the first time, half on a later try. */
  score: number;
  /** Every question answered and every required piece of writing done. */
  complete: boolean;
}

export function gradeElaWork(l: ElaLesson, work: ElaWork): ElaGrade {
  const qs = elaQuestions(l).map(({ q }) => q);
  let points = 0, answered = 0;
  for (const q of qs) {
    const tried = work.answers[questionKey(q)] ?? [];
    const at = tried.findIndex((x) => isRightEla(q, x));
    if (at >= 0 || tried.length >= ELA_MAX_TRIES) answered++;
    points += at === 0 ? 1 : at > 0 ? 0.5 : 0;
  }
  const wrote = elaTextFields(l).filter((f) => f.required).every((f) => work.texts[f.key]?.done);
  return { answered, total: qs.length, score: qs.length ? Math.round((points / qs.length) * 100) : 0, complete: answered === qs.length && wrote };
}
