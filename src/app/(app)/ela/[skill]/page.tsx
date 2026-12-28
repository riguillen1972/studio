"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useAppState } from "@/components/app-state-provider";
import { TextbookLock, useTextbookPlan } from "@/components/textbook/textbook-lock";
import { questFetch } from "@/components/quest/quest-api";
import { ElaReader, type ElaResult } from "@/components/ela/ela-reader";
import { ELA_OPEN_TO_STUDENTS } from "@/lib/ela/access";
import { ELA_SKILLS_BY_ID } from "@/lib/ela/skills";
import type { ElaLesson } from "@/lib/ela/lesson";
import type { ElaWork } from "@/lib/ela/results";

/** One ELA lesson. */
export default function ElaLessonPage({ params }: { params: Promise<{ skill: string }> }) {
  const { skill: skillId } = use(params);
  const { role } = useAppState();
  const skill = ELA_SKILLS_BY_ID[skillId];
  const open = role === "teacher" || (ELA_OPEN_TO_STUDENTS && role === "k12");
  const hasPlan = useTextbookPlan();
  const allowed = open && hasPlan;
  const [lesson, setLesson] = useState<ElaLesson | null>(null);
  const [mine, setMine] = useState<{ work: ElaWork; result: ElaResult | null } | null>(null);
  const [round, setRound] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!allowed || !skill) return;
    const id = encodeURIComponent(skillId);
    Promise.all([
      questFetch<{ lesson: ElaLesson }>(`/api/ela/lessons/${id}`),
      role === "teacher" ? null : questFetch<{ work: ElaWork; result: ElaResult | null }>(`/api/ela/results?skill=${id}`),
    ])
      .then(([l, mine]) => { setMine(mine); setLesson(l.lesson); })
      .catch((e) => setError(e instanceof Error ? e.message : "Couldn't load this lesson."));
  }, [allowed, skill, skillId, role]);

  const save = useCallback(async (work: ElaWork) =>
    (await questFetch<{ result: ElaResult }>("/api/ela/results", { method: "PUT", body: JSON.stringify({ skill_id: skillId, work }) })).result, [skillId]);
  const restart = async () => {
    try {
      await questFetch("/api/ela/results", { method: "PUT", body: JSON.stringify({ skill_id: skillId, restart: true }) });
      setMine(await questFetch<{ work: ElaWork; result: ElaResult | null }>(`/api/ela/results?skill=${encodeURIComponent(skillId)}`));
      setRound((r) => r + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't start over. Please try again.");
    }
  };

  if (role && !open) return <p className="text-muted-foreground">The ELA lessons aren&apos;t open to students yet.</p>;
  if (!hasPlan) return <TextbookLock book="ELA Lessons" />;
  const back = <Link href="/ela" className="inline-flex items-center gap-1 text-sm text-primary hover:underline"><ArrowLeft className="h-4 w-4" /> All ELA lessons</Link>;
  if (!skill) return <div className="space-y-2"><p className="text-muted-foreground">That lesson wasn&apos;t found.</p>{back}</div>;

  return (
    <div className="space-y-4">
      <div className="mx-auto max-w-3xl">{back}</div>
      {error && <p className="mx-auto max-w-3xl text-muted-foreground">{error}</p>}
      {!lesson && !error && <div className="flex h-64 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin" /></div>}
      {lesson && <ElaReader key={round} lesson={lesson} isTeacher={role === "teacher"} grade={skill.grade}
        saved={mine?.work} result={mine?.result} onSave={mine ? save : undefined} onRestart={mine ? restart : undefined} />}
    </div>
  );
}
