"use client";

import { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookText, Brain, CheckCircle2, SpellCheck, Users, Feather, Loader2, NotebookPen, PenLine, Puzzle } from "lucide-react";
import { SlidingPill } from "@/components/apple-motion";
import { useAppState } from "@/components/app-state-provider";
import { TextbookLock, useTextbookPlan } from "@/components/textbook/textbook-lock";
import { questFetch } from "@/components/quest/quest-api";
import { ELA_OPEN_TO_STUDENTS } from "@/lib/ela/access";
import { ELA_SKILLS, type ElaSkill } from "@/lib/ela/skills";

const GRADES = [6, 7, 8] as const;

interface MyResult { skill_id: string; answered: number; total: number; best_score: number | null }
const MyResults = createContext<Map<string, MyResult>>(new Map());

function LessonLink({ s, written }: { s: ElaSkill; written: boolean }) {
  const mine = useContext(MyResults).get(s.id);
  const inner = (
    <span className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
      written ? "border-border bg-card hover:border-primary" : "border-dashed border-border text-muted-foreground"}`}>
      <span>{s.set ? `${s.set.order}. ` : s.unit ? `${s.unit.order}. ` : ""}{s.name}</span>
      {!written && <span className="shrink-0 text-xs">Coming soon</span>}
      {written && mine && (mine.best_score !== null
        ? <span className="flex shrink-0 items-center gap-1 text-xs font-medium"><CheckCircle2 className="h-3.5 w-3.5 text-green-600" /> {mine.best_score}%</span>
        : <span className="shrink-0 text-xs text-muted-foreground">Started</span>)}
    </span>
  );
  return written ? <Link href={`/ela/${s.id}`}>{inner}</Link> : inner;
}

/** The ELA lessons for grades 6–8: word work, reading topic sets and sentence combining. */
export default function ElaPage() {
  const { role } = useAppState();
  const [grade, setGrade] = useState<6 | 7 | 8>(6);
  const [written, setWritten] = useState<Set<string> | null>(null);
  const [results, setResults] = useState<Map<string, MyResult>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const open = role === "teacher" || (ELA_OPEN_TO_STUDENTS && role === "k12");
  const hasPlan = useTextbookPlan();
  const allowed = open && hasPlan;

  useEffect(() => {
    if (!allowed) return;
    questFetch<{ ids: string[] }>("/api/ela/lessons")
      .then((r) => setWritten(new Set(r.ids)))
      .catch((e) => setError(e instanceof Error ? e.message : "Couldn't load the lessons."));
    if (role !== "teacher") {
      questFetch<{ results: MyResult[] }>("/api/ela/results")
        .then((r) => setResults(new Map(r.results.map((x) => [x.skill_id, x]))))
        .catch(() => {});
    }
  }, [allowed, role]);

  if (role && !open) return <p className="text-muted-foreground">The ELA lessons aren&apos;t open to students yet.</p>;
  if (!hasPlan) return <TextbookLock book="ELA Lessons" />;

  const inGrade = ELA_SKILLS.filter((s) => s.grade === grade);
  const sets = [...new Map(inGrade.filter((s) => s.set).map((s) => [s.set!.id, s.set!])).values()];
  const units = [...new Map(inGrade.filter((s) => s.unit).map((s) => [s.unit!.id, s.unit!.title])).entries()];
  const done = written ? inGrade.filter((s) => written.has(s.id)).length : 0;

  return (
    <MyResults.Provider value={results}>
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-3xl font-semibold font-headline tracking-[-0.025em] sm:text-[2.5rem] sm:leading-[1.1]">ELA Lessons</h1>
        <p className="mt-2 text-muted-foreground">
          Reading in topic sets, literature, writing, grammar, word work and sentence combining for grades 6–8.
          {role === "teacher" && (ELA_OPEN_TO_STUDENTS ? " Students can open these on this site." : " Students can't see these yet; you're previewing them.")}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Link href="/ela/words" className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary">
          <Brain className="h-6 w-6 shrink-0 text-primary" />
          <span className="flex-1"><b className="block">Word Trainer</b><span className="text-sm text-muted-foreground">Practice words from the lessons until they stick.</span></span>
          <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
        </Link>
        {role === "teacher" && (
          <Link href="/ela/class" className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary">
            <Users className="h-6 w-6 shrink-0 text-primary" />
            <span className="flex-1"><b className="block">Student work</b><span className="text-sm text-muted-foreground">Scores, writing and words for each class.</span></span>
            <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
          </Link>
        )}
      </div>

      <div className="inline-flex rounded-full bg-muted p-1" role="tablist">
        {GRADES.map((g) => (
          <button key={g} type="button" role="tab" aria-selected={g === grade} onClick={() => setGrade(g)}
            className={`relative rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${g === grade ? "" : "text-muted-foreground"}`}>
            {g === grade && <SlidingPill id="ela-grade" className="bg-card" />}<span className="relative">Grade {g}</span>
          </button>
        ))}
      </div>

      {error && <p className="text-destructive">{error}</p>}
      {!written && !error && <div className="flex h-32 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin" /></div>}
      {written && (
        <>
          <p className="text-sm text-muted-foreground">{done} of {inGrade.length} grade {grade} lessons are written.</p>
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-xl font-semibold"><BookText className="h-5 w-5 text-primary" /> Reading</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {sets.map((set) => (
                <div key={set.id} className="space-y-2 rounded-xl border border-border bg-card/50 p-4">
                  <p className="font-semibold">{set.title}</p>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">{set.subject} · 5 linked passages</p>
                  <div className="space-y-1.5">{inGrade.filter((s) => s.set?.id === set.id).map((s) => <LessonLink key={s.id} s={s} written={written.has(s.id)} />)}</div>
                </div>
              ))}
            </div>
          </section>
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-xl font-semibold"><Feather className="h-5 w-5 text-primary" /> Literature</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {units.map(([id, title]) => (
                <div key={id} className="space-y-2 rounded-xl border border-border bg-card/50 p-4">
                  <p className="font-semibold">{title}</p>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">5 original texts</p>
                  <div className="space-y-1.5">{inGrade.filter((s) => s.unit?.id === id).map((s) => <LessonLink key={s.id} s={s} written={written.has(s.id)} />)}</div>
                </div>
              ))}
            </div>
          </section>
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-xl font-semibold"><PenLine className="h-5 w-5 text-primary" /> Writing</h2>
            <div className="grid gap-1.5 sm:grid-cols-2">{inGrade.filter((s) => s.kind === "writing").map((s) => <LessonLink key={s.id} s={s} written={written.has(s.id)} />)}</div>
          </section>
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-xl font-semibold"><SpellCheck className="h-5 w-5 text-primary" /> Grammar and usage</h2>
            {inGrade.some((s) => s.kind === "language")
              ? <div className="grid gap-1.5 sm:grid-cols-2">{inGrade.filter((s) => s.kind === "language").map((s) => <LessonLink key={s.id} s={s} written={written.has(s.id)} />)}</div>
              : <p className="text-sm text-muted-foreground">Coming soon for grade {grade}.</p>}
          </section>
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-xl font-semibold"><Puzzle className="h-5 w-5 text-primary" /> Word work</h2>
            <div className="grid gap-1.5 sm:grid-cols-2">{inGrade.filter((s) => s.kind === "word_work").map((s) => <LessonLink key={s.id} s={s} written={written.has(s.id)} />)}</div>
          </section>
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-xl font-semibold"><NotebookPen className="h-5 w-5 text-primary" /> Sentence combining</h2>
            <div className="grid gap-1.5 sm:grid-cols-2">{inGrade.filter((s) => s.kind === "sentence").map((s) => <LessonLink key={s.id} s={s} written={written.has(s.id)} />)}</div>
          </section>
        </>
      )}
    </div>
    </MyResults.Provider>
  );
}
