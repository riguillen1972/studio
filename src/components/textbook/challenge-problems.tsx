"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Star } from "lucide-react";
import { BookProblemCard, type ProblemEvent } from "./book-problem";
import { questFetch } from "@/components/quest/quest-api";
import { getSkill } from "@/lib/quest/skills";
import { CHALLENGE_INTRO, CHALLENGE_MISS, nextGradeSkills } from "@/lib/learning-engine";
import type { BookProblem, TextbookLesson } from "@/lib/textbook-lesson";

/**
 * A grade-ahead Challenge ⭐ problem after a strong worksheet (learning engine spec 5A): one
 * problem from next year's lesson that builds on this one. It's a bonus and isn't graded. After a
 * miss the student sees the worked steps, then gets one more like it, and moves on.
 */
export function ChallengeProblems({ skillId, preview }: { skillId: string; preview: boolean }) {
  const [found, setFound] = useState<{ name: string; problems: BookProblem[] } | null>(null);
  const [first, setFirst] = useState<ProblemEvent | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const skill = getSkill(skillId);
      if (!skill) return;
      for (const id of nextGradeSkills(skillId, skill.grade).slice(0, 4)) {
        try {
          const r = await questFetch<{ book?: TextbookLesson | null }>(`/api/quest/lessons/${encodeURIComponent(id)}?peek=1`);
          const ws = r.book?.worksheet ?? [];
          // The easiest problems in next year's lesson
          const pool = [...ws.filter((p) => p.level === "practice"), ...ws.filter((p) => p.level === "apply")];
          if (pool.length) {
            if (!cancelled) setFound({ name: getSkill(id)?.name ?? r.book!.title, problems: pool.slice(0, 2) });
            return;
          }
        } catch { /* try the next lesson */ }
      }
    })();
    return () => { cancelled = true; };
  }, [skillId]);

  if (!found) return null;
  const [main, similar] = found.problems;
  const missed = first?.done && !first.right;

  return (
    <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      className="space-y-3 rounded-xl border-2 border-amber-400/50 bg-amber-400/5 p-4">
      <p className="flex items-center gap-1.5 text-sm font-bold uppercase tracking-wide text-amber-700 dark:text-amber-400">
        <Star className="h-4 w-4 fill-current" /> Challenge · {found.name}
      </p>
      <p className="text-base">
        {preview
          ? "Students who get 85% or more of the worksheet right on the first try see this bonus problem from next year's lesson. It isn't graded."
          : `${CHALLENGE_INTRO} It's a bonus, so it won't change your grade.`}
      </p>
      <BookProblemCard problem={main} answerKey={preview} support={1} onResult={(e) => { if (e.done) setFirst(e); }} />
      {first?.right && !preview && (
        <p className="flex items-center gap-1.5 font-semibold text-amber-800 dark:text-amber-300">
          <Star className="h-4 w-4 fill-amber-400 text-amber-500" /> You solved next year&apos;s math. That&apos;s a star!
        </p>
      )}
      {missed && similar && (
        <>
          <p className="text-base">{CHALLENGE_MISS}</p>
          <BookProblemCard problem={similar} support={2} />
        </>
      )}
    </motion.section>
  );
}
