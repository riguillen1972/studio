// Server-only: the pre-written ELA lessons in content/ela/<skill id>.json.

import type { ElaLesson } from "./lesson";
import { ELA_SKILLS, ELA_SKILLS_BY_ID } from "./skills";

/** The lesson for an ELA skill, or null if it hasn't been written yet. */
export async function elaLesson(skillId: string): Promise<ElaLesson | null> {
  if (!ELA_SKILLS_BY_ID[skillId]) return null;
  try {
    const mod = await import(`../../../content/ela/${skillId}.json`);
    return (mod.default ?? mod) as ElaLesson;
  } catch {
    return null;
  }
}

/** IDs of the ELA lessons that have been written. */
export async function writtenElaLessons(): Promise<string[]> {
  const found = await Promise.all(ELA_SKILLS.map(async (s) => ((await elaLesson(s.id)) ? s.id : null)));
  return found.filter((id): id is string => !!id);
}
