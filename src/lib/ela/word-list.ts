// Server-only: every word the Word Trainer can ask about, by grade.

import academic6 from "../../../content/ela-words/academic-6.json";
import { elaLesson } from "./content";
import type { ElaLesson } from "./lesson";
import { ELA_SKILLS } from "./skills";
import { wordsFromLessons, type TrainerWord } from "./words";

const ACADEMIC: Record<number, { word: string; meaning: string; sentences: string[] }[]> = { 6: academic6 };

const cache = new Map<number, Promise<TrainerWord[]>>();

async function build(grade: number): Promise<TrainerWord[]> {
  const skills = ELA_SKILLS.filter((s) => s.grade === grade && (s.kind === "reading" || s.kind === "literature"));
  const lessons = await Promise.all(skills.map((s) => elaLesson(s.id)));
  const taught = wordsFromLessons(lessons.filter((l): l is ElaLesson => !!l).map((lesson) => ({ lesson, grade })));
  const have = new Set(taught.map((w) => w.word));
  return [...taught, ...(ACADEMIC[grade] ?? []).filter((w) => !have.has(w.word)).map((w) => ({ ...w, grade, lesson: null }))];
}

/** Lesson words first (in lesson order), then academic words. */
export function gradeWords(grade: number): Promise<TrainerWord[]> {
  const hit = cache.get(grade);
  if (hit) return hit;
  const words = build(grade);
  cache.set(grade, words);
  words.catch(() => cache.delete(grade));
  return words;
}
