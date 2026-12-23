// Lesson files usually list the right answer first, so choices are mixed before anyone sees them.
// The order depends only on the question's text: it stays the same when a student comes back.

/** Choices that name each other or only make sense in order ("Option A", "Both options…", "None of these"). */
const KEEP_ORDER = /^(option|choice|plan|answer) [a-d1-4]\b|^(both|neither|either|all|none) (of|options|choices|plans|answers)\b/i;

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  // Final mixing, so similar questions still land on different orders
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

export function mixChoices(question: string, choices: string[]): string[] {
  if (choices.some((c) => KEEP_ORDER.test(c.trim()))) return choices;
  return choices.map((c) => ({ c, key: hash(`${question}\n${c}`) })).sort((a, b) => a.key - b.key || (a.c < b.c ? -1 : 1)).map((x) => x.c);
}
