"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useAppState } from "@/components/app-state-provider";
import { questFetch } from "@/components/quest/quest-api";
import { ElaReader } from "@/components/ela/ela-reader";
import { ELA_FOR_STUDENTS } from "@/lib/ela/access";
import { ELA_SKILLS_BY_ID } from "@/lib/ela/skills";
import type { ElaLesson } from "@/lib/ela/lesson";

/** One ELA lesson. */
export default function ElaLessonPage({ params }: { params: Promise<{ skill: string }> }) {
  const { skill: skillId } = use(params);
  const { role } = useAppState();
  const skill = ELA_SKILLS_BY_ID[skillId];
  const allowed = role === "teacher" || (ELA_FOR_STUDENTS && role === "k12");
  const [lesson, setLesson] = useState<ElaLesson | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!allowed || !skill) return;
    questFetch<{ lesson: ElaLesson }>(`/api/ela/lessons/${encodeURIComponent(skillId)}`)
      .then((r) => setLesson(r.lesson))
      .catch((e) => setError(e instanceof Error ? e.message : "Couldn't load this lesson."));
  }, [allowed, skill, skillId]);

  if (role && !allowed) return <p className="text-muted-foreground">The ELA lessons aren&apos;t open to students yet.</p>;
  const back = <Link href="/ela" className="inline-flex items-center gap-1 text-sm text-primary hover:underline"><ArrowLeft className="h-4 w-4" /> All ELA lessons</Link>;
  if (!skill) return <div className="space-y-2"><p className="text-muted-foreground">That lesson wasn&apos;t found.</p>{back}</div>;

  return (
    <div className="space-y-4">
      <div className="mx-auto max-w-3xl">{back}</div>
      {error && <p className="mx-auto max-w-3xl text-muted-foreground">{error}</p>}
      {!lesson && !error && <div className="flex h-64 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin" /></div>}
      {lesson && <ElaReader lesson={lesson} isTeacher={role === "teacher"} grade={skill.grade} />}
    </div>
  );
}
