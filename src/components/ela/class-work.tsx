"use client";

import { useState } from "react";
import { ChevronDown, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ELA_SKILLS_BY_ID } from "@/lib/ela/skills";

export interface StudentEla {
  id: string;
  name: string;
  lessons: { skill_id: string; answered: number; total: number; best_score: number | null; attempts: number }[];
  words: { learned: number; learning: number };
  week: { answered: number; right: number };
}
export interface WritingPiece { label: string; prompt: string; text: string; done: boolean }

function LessonRow({ lesson, loadWriting }: { lesson: StudentEla["lessons"][number]; loadWriting: () => Promise<WritingPiece[]> }) {
  const [writing, setWriting] = useState<WritingPiece[] | null>(null);
  const [state, setState] = useState<"closed" | "loading" | "open" | "failed">("closed");
  const toggle = async () => {
    if (state === "open") return setState("closed");
    setState("loading");
    try { setWriting(await loadWriting()); setState("open"); } catch { setState("failed"); }
  };
  return (
    <li className="space-y-2 border-t border-border py-2 first:border-t-0">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span>{ELA_SKILLS_BY_ID[lesson.skill_id]?.name ?? lesson.skill_id}</span>
        <span className="flex items-center gap-3">
          <span className="tabular-nums text-muted-foreground">
            {lesson.best_score !== null ? <b className="text-foreground">{lesson.best_score}%</b> : `${lesson.answered} of ${lesson.total} answered`}
            {lesson.attempts > 1 && ` · ${lesson.attempts} tries`}
          </span>
          <Button size="sm" variant="outline" onClick={toggle} disabled={state === "loading"}>
            {state === "loading" ? <Loader2 className="h-4 w-4 animate-spin" /> : state === "open" ? "Hide writing" : "Read writing"}
          </Button>
        </span>
      </div>
      {state === "failed" && <p className="text-sm text-destructive">Couldn&apos;t load the writing. Please try again.</p>}
      {state === "open" && (writing?.length ? writing.map((w, i) => (
        <div key={i} className="space-y-1 rounded-lg bg-muted/60 p-3 text-sm">
          <p className="font-semibold">{w.label}{!w.done && <span className="font-normal text-muted-foreground"> (draft)</span>}</p>
          <p className="line-clamp-3 whitespace-pre-line text-muted-foreground">{w.prompt}</p>
          <p className="whitespace-pre-line text-base">{w.text}</p>
        </div>
      )) : <p className="text-sm text-muted-foreground">Nothing written yet.</p>)}
    </li>
  );
}

/** Each student's ELA lessons, writing and words. */
export function ClassElaWork({ students, loadWriting }: { students: StudentEla[]; loadWriting: (student: string, skill: string) => Promise<WritingPiece[]> }) {
  if (!students.length) return <p className="text-muted-foreground">This class has no students in grades 6–8 yet.</p>;
  return (
    <div className="space-y-3">
      {students.map((s) => {
        const finished = s.lessons.filter((l) => l.best_score !== null);
        const average = finished.length ? Math.round(finished.reduce((t, l) => t + l.best_score!, 0) / finished.length) : null;
        return (
          <details key={s.id} className="group rounded-[1.125rem] border border-border bg-card p-4">
            <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2">
              <span className="text-lg font-semibold">{s.name}</span>
              <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <span>{finished.length} {finished.length === 1 ? "lesson" : "lessons"} finished{average !== null && ` · ${average}% average`}</span>
                <span>{s.words.learned} words learned · {s.words.learning} learning</span>
                <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
              </span>
            </summary>
            <div className="mt-3 space-y-2">
              <p className="text-sm text-muted-foreground">
                {s.week.answered ? `Word Trainer this week: ${s.week.answered} answers, ${Math.round((s.week.right / s.week.answered) * 100)}% right.` : "No Word Trainer practice this week."}
              </p>
              {s.lessons.length
                ? <ul>{s.lessons.map((l) => <LessonRow key={l.skill_id} lesson={l} loadWriting={() => loadWriting(s.id, l.skill_id)} />)}</ul>
                : <p className="text-sm text-muted-foreground">No ELA lessons started yet.</p>}
            </div>
          </details>
        );
      })}
    </div>
  );
}
