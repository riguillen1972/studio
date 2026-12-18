// Learning engine rules shared by Math Quest and the math textbook (LEARNING_ENGINE_SPEC.md,
// sections 5 and 5A). Pure functions only, so they can be unit-tested and used in the browser.

import { SKILLS, prerequisiteChain } from "./quest/skills";

// ---------- Hint fading (spec 5) ----------

/** 3 = all hints showing, 2 = first hint showing, 1 = hints when asked, 0 = hints only after a miss. */
export type SupportLevel = 0 | 1 | 2 | 3;

/** Grades 6–8 start at 2 (spec section 6). */
export const START_SUPPORT: SupportLevel = 2;
/** Right answers in a row (first try) that lower support by one. */
export const FADE_AFTER_RIGHT = 3;
/** Misses in a row (first try) that raise support by one. */
export const RAISE_AFTER_MISSES = 2;

export interface SupportState { level: SupportLevel; rightRun: number; missRun: number }

export const startSupport = (level: SupportLevel = START_SUPPORT): SupportState => ({ level, rightRun: 0, missRun: 0 });

/**
 * Updates support after a problem's first answer. Fades per student: down one after 3 right in a
 * row, up one after 2 misses in a row. The run restarts whenever the level changes.
 */
export function nextSupport(s: SupportState, rightFirstTry: boolean): SupportState {
  if (rightFirstTry) {
    const rightRun = s.rightRun + 1;
    if (rightRun >= FADE_AFTER_RIGHT && s.level > 0) return { level: (s.level - 1) as SupportLevel, rightRun: 0, missRun: 0 };
    return { level: s.level, rightRun, missRun: 0 };
  }
  const missRun = s.missRun + 1;
  if (missRun >= RAISE_AFTER_MISSES && s.level < 3) return { level: (s.level + 1) as SupportLevel, rightRun: 0, missRun: 0 };
  return { level: s.level, rightRun: 0, missRun };
}

/** How many hints a problem shows before the student asks, at a support level. */
export function hintsUpFront(level: SupportLevel, hintCount: number): number {
  return level === 3 ? hintCount : level === 2 ? Math.min(1, hintCount) : 0;
}

/** Whether the Hint button shows before the student's first wrong answer. */
export const hintButtonBeforeMiss = (level: SupportLevel) => level > 0;

// ---------- Grade-ahead Challenge ⭐ problems (spec 5A) ----------

export const CHALLENGE_DEFAULT_SHARE = 0.1;
export const CHALLENGE_MIN_SHARE = 0.05;
export const CHALLENGE_MAX_SHARE = 0.2;
export const CHALLENGE_STEP = 0.05;
/** Accuracy over the last 10 on-grade answers on a skill needed before its Challenge items. */
export const CHALLENGE_ELIGIBLE_ACCURACY = 0.85;
export const CHALLENGE_WINDOW = 10;
/** Below this running accuracy in a session, no more Challenge items that session. */
export const SESSION_ACCURACY_FLOOR = 0.7;
/** Answers in a session before the accuracy guardrail can allow a Challenge item. */
export const SESSION_MIN_ANSWERS = 3;

export const CHALLENGE_INTRO = "This is next year's math. Give it a try!";
export const CHALLENGE_MISS = "Mistakes on challenge problems are how your brain stretches. Here's how it works, then try one more like it.";

/**
 * A student can get Challenge items built on a skill once they're solid on it: at least 85% right
 * over their last 10 answers on it, and they've passed at least one spaced review (it stuck).
 */
export function challengeEligible(lastResults: boolean[], passedSpacedReview: boolean): boolean {
  const recent = lastResults.slice(0, CHALLENGE_WINDOW);
  if (recent.length < CHALLENGE_WINDOW || !passedSpacedReview) return false;
  return recent.filter(Boolean).length / recent.length >= CHALLENGE_ELIGIBLE_ACCURACY;
}

/**
 * The student's Challenge share this week, from their Challenge results in each earlier week
 * (oldest first). Starts at 10%; a week at 70%+ right raises it 5 points (max 20%), a week under
 * 40% lowers it 5 points (min 5%). Weeks with no Challenge items leave it unchanged.
 */
export function challengeShare(pastWeeks: { right: number; total: number }[]): number {
  let share = CHALLENGE_DEFAULT_SHARE;
  for (const w of pastWeeks) {
    if (w.total <= 0) continue;
    const rate = w.right / w.total;
    if (rate >= 0.7) share = Math.min(CHALLENGE_MAX_SHARE, share + CHALLENGE_STEP);
    else if (rate < 0.4) share = Math.max(CHALLENGE_MIN_SHARE, share - CHALLENGE_STEP);
  }
  return Math.round(share * 100) / 100;
}

/** Session guardrail: Challenge items only while the session's running accuracy is 70% or better. */
export function sessionAllowsChallenge(sessionResults: boolean[]): boolean {
  if (sessionResults.length < SESSION_MIN_ANSWERS) return false;
  return sessionResults.filter(Boolean).length / sessionResults.length >= SESSION_ACCURACY_FLOOR;
}

/**
 * Next-grade skills in the same progression as a skill: skills one grade up that build on it,
 * directly first, then through other skills. Never random next-grade content.
 */
export function nextGradeSkills(skillId: string, grade: number): string[] {
  const up = SKILLS.filter((s) => s.grade === grade + 1);
  const direct = up.filter((s) => s.prereqs.includes(skillId)).map((s) => s.id);
  const indirect = up.filter((s) => !direct.includes(s.id) && prerequisiteChain(s.id).includes(skillId)).map((s) => s.id);
  return [...direct, ...indirect];
}

/**
 * Whether the next mixed-practice question should be a Challenge item. Never two in a row, never
 * when the session guardrail says no. `roll` is a random number in [0, 1).
 */
export function offerChallenge(opts: { share: number; lastWasChallenge: boolean; sessionResults: boolean[]; roll: number }): boolean {
  if (opts.lastWasChallenge || !sessionAllowsChallenge(opts.sessionResults)) return false;
  return opts.roll < opts.share;
}
