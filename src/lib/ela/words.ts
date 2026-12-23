// The Word Trainer: practices the words taught in ELA lessons plus academic words. Questions get
// harder as a word sticks (know the meaning → pick the word → type the word) and come back on the
// learning spec's schedule: 1, 2, 4, 8 and 16 days. Pure functions, shared by server and browser.

import { isRightEla, type ElaLesson, type ElaQuestion } from "./lesson";

export const WORD_INTERVAL_DAYS = [1, 2, 4, 8, 16];
/** A word is learned after it's been right on 5 separate reviews. */
export const LEARNED_BOX = WORD_INTERVAL_DAYS.length;
export const SESSION_WORDS = 10;
export const MAX_NEW_PER_SESSION = 5;

export interface TrainerWord {
  word: string;
  meaning: string;
  sentences: string[];
  grade: number;
  /** The lesson that teaches it, or null for academic words. */
  lesson: string | null;
}
export interface WordState { word: string; box: number; next_review: string }

/** "check" questions name the word's meaning, "pick" chooses the word, "type" spells it from memory. */
export type WordQuestionKind = "meaning" | "pick" | "type";
export interface WordQuestion { word: string; kind: WordQuestionKind; sentence: number; isNew: boolean; q: ElaQuestion }

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Splits a sentence around the word (or a form of it, like "solidified"). Null if it isn't there exactly once. */
export function blankOut(sentence: string, word: string): { text: string; form: string } | null {
  const stem = word.length > 4 ? word.replace(/(e|y)$/i, "") : word;
  for (const re of [new RegExp(`\\b${escape(word)}\\b`, "gi"), new RegExp(`\\b${escape(stem)}(?:e|es|ed|d|s|ing|y|ies|ied|ly)?\\b`, "gi")]) {
    const found = sentence.match(re);
    if (found?.length === 1) return { text: sentence.replace(re, "_____"), form: found[0] };
  }
  return null;
}

/** Some quotes, mostly from poems, are only part of a sentence; those make confusing questions. */
const FULL_SENTENCE = /^["“'‘]?[A-Z][^]*[.!?]["”'’]?$/;

/** Words taught in a set of lessons, in lesson order. A word taught twice is kept once. */
export function wordsFromLessons(lessons: { lesson: ElaLesson; grade: number }[]): TrainerWord[] {
  const out = new Map<string, TrainerWord>();
  for (const { lesson, grade } of lessons) {
    if (lesson.kind !== "reading" && lesson.kind !== "literature") continue;
    for (const v of lesson.vocabulary) {
      const word = v.word.toLowerCase();
      if (!out.has(word)) out.set(word, { word, meaning: v.meaning, sentences: [v.example, ...(FULL_SENTENCE.test(v.from_passage) ? [v.from_passage] : [])], grade, lesson: lesson.skill_id });
    }
  }
  return [...out.values()];
}

type Pos = "verb" | "noun" | "other";
const posOf = (meaning: string): Pos => (/^to /i.test(meaning) ? "verb" : /^(a|an|the|one|some|something|someone|people)\b/i.test(meaning) ? "noun" : "other");
const SMALL = new Set("a an and the or of to in on for with that this from by as is it at be are not very something someone used which who when into than your you how other".split(" "));
const content = (s: string) => new Set(s.toLowerCase().match(/[a-z]+/g)?.filter((w) => w.length > 2 && !SMALL.has(w)) ?? []);
/** Two words too close in meaning to be fair choices against each other. */
function tooClose(a: TrainerWord, b: TrainerWord): boolean {
  if (a.word.slice(0, 5) === b.word.slice(0, 5)) return true;
  const mine = content(`${a.word} ${a.meaning}`);
  return [...content(`${b.word} ${b.meaning}`)].some((w) => mine.has(w));
}

function shuffle<T>(xs: T[], random: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Three other words to choose against: the same kind of word (verb, noun…) when possible, never a near-synonym. */
function distractors(w: TrainerWord, pool: TrainerWord[], random: () => number): TrainerWord[] {
  const fair = shuffle(pool.filter((p) => p.word !== w.word && !tooClose(w, p)), random);
  const same = fair.filter((p) => posOf(p.meaning) === posOf(w.meaning));
  // Two words can share a meaning, and the same choice must never show twice
  const picked: TrainerWord[] = [];
  for (const p of [...same, ...fair.filter((p) => !same.includes(p))]) {
    if (picked.length === 3) break;
    if (!picked.some((x) => x.word === p.word || x.meaning.toLowerCase() === p.meaning.toLowerCase())) picked.push(p);
  }
  return picked;
}

/** How a word is asked at each stage. */
export const kindForBox = (box: number): WordQuestionKind => (box <= 0 ? "meaning" : box <= 2 ? "pick" : "type");

/** The accepted answer for a question, rebuilt from the word itself so the server can check answers. */
export function wordAnswer(w: TrainerWord, kind: WordQuestionKind, sentence: number): Pick<ElaQuestion, "kind" | "answer" | "accept"> {
  if (kind === "meaning") return { kind: "multiple_choice", answer: w.meaning };
  if (kind === "pick") return { kind: "multiple_choice", answer: w.word };
  const form = blankOut(w.sentences[sentence] ?? "", w.word)?.form.toLowerCase();
  return { kind: "short", answer: form ?? w.word, accept: [w.word] };
}
export const isRightWord = (w: TrainerWord, kind: WordQuestionKind, sentence: number, response: string) => isRightEla(wordAnswer(w, kind, sentence), response);

export function wordQuestion(w: TrainerWord, kind: WordQuestionKind, pool: TrainerWord[], isNew = false, random: () => number = Math.random): WordQuestion {
  const usable = w.sentences.map((s, i) => ({ i, blank: blankOut(s, w.word) })).filter((x) => x.blank);
  // Choosing the word needs a sentence with its exact form, or the choices wouldn't fit the blank
  const fits = kind === "pick" ? usable.filter((x) => x.blank!.form.toLowerCase() === w.word) : usable;
  const chosen = fits.length ? fits[Math.floor(random() * fits.length)] : null;
  const base = wordAnswer(w, kind, chosen?.i ?? -1);
  const example = w.sentences[0];
  const explanation = `${w.word[0].toUpperCase()}${w.word.slice(1)} means ${w.meaning}. For example: ${example}`;
  const others = kind === "type" ? [] : distractors(w, pool, random);

  if (kind === "meaning") {
    return { word: w.word, kind, sentence: -1, isNew, q: {
      ...base, prompt: `What does "${w.word}" mean?`, choices: shuffle([w.meaning, ...others.map((o) => o.meaning)], random),
      hints: [blankOut(example, w.word) ? `See it in a sentence: ${example}` : "Think about where you've seen this word."], explanation,
      wrong: others.map((o) => ({ answer: o.meaning, feedback: `That's what "${o.word}" means. See it in a sentence: ${example}` })),
    } };
  }
  if (kind === "pick") {
    return { word: w.word, kind, sentence: chosen?.i ?? -1, isNew, q: {
      ...base, prompt: chosen ? `Which word fits? It means "${w.meaning}."\n\n${chosen.blank!.text}` : `Which word means "${w.meaning}"?`,
      choices: shuffle([w.word, ...others.map((o) => o.word)], random),
      hints: [`The word starts with "${w.word[0]}."`], explanation,
      wrong: others.map((o) => ({ answer: o.word, feedback: `"${o.word}" means ${o.meaning}.` })),
    } };
  }
  return { word: w.word, kind, sentence: chosen?.i ?? -1, isNew, q: {
    ...base, prompt: chosen ? `Type the missing word. It means "${w.meaning}."\n\n${chosen.blank!.text}` : `Type the word that means "${w.meaning}."`,
    hints: [`It starts with "${w.word[0]}" and the basic word has ${w.word.length} letters.`, `It starts with "${w.word.slice(0, Math.ceil(w.word.length / 2))}."`], explanation, wrong: [],
  } };
}

/**
 * A word's new place in the schedule after its first answer in a session. Right moves it up one step
 * only when it was due (practicing the same day doesn't count as remembering). Wrong moves it back
 * two steps and brings it back tomorrow.
 */
export function nextWordState(before: WordState | null, word: string, right: boolean, now = new Date()): WordState {
  const box = before?.box ?? 0;
  const due = !before || Date.parse(before.next_review) <= now.getTime();
  const after = (days: number) => new Date(now.getTime() + days * 86_400_000).toISOString();
  if (!right) return { word, box: Math.max(0, box - 2), next_review: after(WORD_INTERVAL_DAYS[0]) };
  if (!due) return before!;
  const next = Math.min(LEARNED_BOX, box + 1);
  return { word, box: next, next_review: after(WORD_INTERVAL_DAYS[next - 1]) };
}

/** Which words to practice: due reviews first (most overdue first), then new words, lessons the student finished first. */
export function pickWords(words: TrainerWord[], states: WordState[], finished: Set<string>, now = new Date()): { word: TrainerWord; box: number; isNew: boolean }[] {
  const byWord = new Map(words.map((w) => [w.word, w]));
  const seen = new Set(states.map((s) => s.word));
  const due = states.filter((s) => byWord.has(s.word) && Date.parse(s.next_review) <= now.getTime())
    .sort((a, b) => Date.parse(a.next_review) - Date.parse(b.next_review))
    .slice(0, SESSION_WORDS).map((s) => ({ word: byWord.get(s.word)!, box: s.box, isNew: false }));
  const unseen = words.filter((w) => !seen.has(w.word));
  const met = unseen.filter((w) => w.lesson && finished.has(w.lesson));
  const academic = unseen.filter((w) => !w.lesson);
  const rest = unseen.filter((w) => w.lesson && !finished.has(w.lesson));
  // After the words from finished lessons, take turns between academic words and lessons to come
  const later = Array.from({ length: Math.max(academic.length, rest.length) }, (_, i) => [academic[i], rest[i]]).flat().filter(Boolean);
  const fresh = [...met, ...later].slice(0, Math.min(MAX_NEW_PER_SESSION, SESSION_WORDS - due.length));
  return [...due, ...fresh.map((word) => ({ word, box: 0, isNew: true }))];
}

/** A practice session. New words are asked twice: first the meaning, then again after the other words. */
export function buildSession(picked: ReturnType<typeof pickWords>, pool: TrainerWord[], random: () => number = Math.random): WordQuestion[] {
  const first = shuffle(picked, random).map((p) => wordQuestion(p.word, kindForBox(p.box), pool, p.isNew, random));
  const again = picked.filter((p) => p.isNew).map((p) => wordQuestion(p.word, "pick", pool, false, random));
  return [...first, ...again];
}
