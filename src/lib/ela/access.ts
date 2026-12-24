// Whether students can open the ELA lessons. Teachers always can.

/** The main switch, for the live site and everywhere else. Off until the lessons are ready. */
export const ELA_FOR_STUDENTS = false;

/** Opens ELA to K-12 students on Vercel preview builds only, for testing with a test student. */
export const ELA_FOR_STUDENTS_ON_PREVIEW = true;

/**
 * Preview counts only when the build says "preview", so an unknown or missing value stays closed.
 * `runtimeEnv` is a second lock on the server: the live site stays closed even if a preview build
 * were ever served there.
 */
export function elaOpen(o: { live: boolean; preview: boolean; buildEnv?: string; runtimeEnv?: string }): boolean {
  if (o.live) return true;
  return o.preview && o.buildEnv === "preview" && o.runtimeEnv !== "production";
}

/** What the pages, the sidebar and the server check. NEXT_PUBLIC_DEPLOY_ENV is set in next.config.ts. */
export const ELA_OPEN_TO_STUDENTS = elaOpen({
  live: ELA_FOR_STUDENTS,
  preview: ELA_FOR_STUDENTS_ON_PREVIEW,
  buildEnv: process.env.NEXT_PUBLIC_DEPLOY_ENV,
  runtimeEnv: process.env.VERCEL_ENV,
});
