// The Math Textbook and the ELA lessons are part of the Max plans: Teacher Max for teachers, Max
// for students. This is only the plan rule; whether students can open a book at all is decided by
// TEXTBOOK_FOR_STUDENTS and ELA_OPEN_TO_STUDENTS.

/**
 * What the pages check, from the signed-in user's profile. A teacher on the student Max price has
 * the max tier but not Teacher Max. (An unknown price counts here; the server looks it up in Stripe.)
 */
export function hasTextbookPlan(o: { role: string | null; tier: string; billingPlan: string | null }): boolean {
  if (o.tier !== "max") return false;
  return o.role !== "teacher" || o.billingPlan !== "max";
}

export const textbookPlanMessage = (isTeacher: boolean) =>
  `The Math Textbook and ELA Lessons are part of ${isTeacher ? "Teacher Max" : "the Max plan"}.`;
