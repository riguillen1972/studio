"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { SlidingPill } from "@/components/apple-motion";
import { useAppState } from "@/components/app-state-provider";
import { TextbookLock, useTextbookPlan } from "@/components/textbook/textbook-lock";
import { questFetch } from "@/components/quest/quest-api";
import { WordTrainer, type WordStats } from "@/components/ela/word-trainer";
import { ELA_OPEN_TO_STUDENTS } from "@/lib/ela/access";
import type { WordQuestion } from "@/lib/ela/words";

interface Session { grade: number; session: WordQuestion[]; stats: WordStats }

/** The Word Trainer. Teachers see a sample session for any grade; nothing they do is saved. */
export default function WordTrainerPage() {
  const { role } = useAppState();
  const isTeacher = role === "teacher";
  const open = isTeacher || (ELA_OPEN_TO_STUDENTS && role === "k12");
  const hasPlan = useTextbookPlan();
  const allowed = open && hasPlan;
  const [grade, setGrade] = useState(6);
  const [data, setData] = useState<Session | null>(null);
  const [round, setRound] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setData(null);
    setError(null);
    try {
      setData(await questFetch<Session>(`/api/ela/words?tz=${new Date().getTimezoneOffset()}${isTeacher ? `&grade=${grade}` : ""}`));
      setRound((r) => r + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load your words.");
    }
  }, [isTeacher, grade]);
  useEffect(() => { if (allowed) void load(); }, [allowed, load]);

  const answer = async (q: WordQuestion, response: string) => {
    await questFetch("/api/ela/words", { method: "POST", body: JSON.stringify({ word: q.word, kind: q.kind, sentence: q.sentence, response }) });
  };

  if (role && !open) return <p className="text-muted-foreground">The Word Trainer isn&apos;t open to students yet.</p>;
  if (!hasPlan) return <TextbookLock book="ELA Lessons" />;
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link href="/ela" className="inline-flex items-center gap-1 text-sm text-primary hover:underline"><ArrowLeft className="h-4 w-4" /> All ELA lessons</Link>
      <h1 className="text-3xl font-semibold font-headline tracking-[-0.025em] sm:text-[2.5rem] sm:leading-[1.1]">Word Trainer</h1>
      {isTeacher && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm">
          <span><b>Teacher preview.</b> A sample session{data ? ` from ${data.stats.total} words` : ""}. Nothing is saved.</span>
          <div className="inline-flex rounded-full bg-muted p-1" role="tablist">
            {[6, 7, 8].map((g) => (
              <button key={g} type="button" role="tab" aria-selected={g === grade} onClick={() => setGrade(g)}
                className={`relative rounded-full px-3 py-1 font-medium transition-colors ${g === grade ? "" : "text-muted-foreground"}`}>{g === grade && <SlidingPill id="words-grade" className="bg-card" />}<span className="relative">Grade {g}</span></button>
            ))}
          </div>
        </div>
      )}
      {error && <p className="text-destructive">{error}</p>}
      {!data && !error && <div className="flex h-48 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin" /></div>}
      {data && <WordTrainer key={round} session={data.session} stats={data.stats} onAnswer={isTeacher ? undefined : answer} onAgain={load} />}
    </div>
  );
}
