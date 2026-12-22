"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ElaQuestionCard } from "./ela-question";
import type { WordQuestion } from "@/lib/ela/words";

export interface WordStats { learned: number; learning: number; due: number; total: number; streak: number }

/** One Word Trainer session. Only the first answer to each question counts; missed words are asked once more at the end. */
export function WordTrainer({ session, stats, onAnswer, onAgain }: {
  session: WordQuestion[];
  stats: WordStats;
  /** Saves a first answer. Left out in the teacher's preview. */
  onAnswer?: (q: WordQuestion, response: string) => Promise<void>;
  onAgain: () => void;
}) {
  const [queue, setQueue] = useState(session);
  const [at, setAt] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [missed, setMissed] = useState<Set<string>>(new Set());
  const [firstTry, setFirstTry] = useState(0);
  const [unsaved, setUnsaved] = useState<{ q: WordQuestion; response: string }[]>([]);
  const current = queue[at];

  const send = async (q: WordQuestion, response: string) => {
    if (!onAnswer) return;
    try { await onAnswer(q, response); } catch { setUnsaved((u) => [...u, { q, response }]); }
  };
  const retry = () => { const waiting = unsaved; setUnsaved([]); for (const u of waiting) void send(u.q, u.response); };

  if (!queue.length) {
    return (
      <div className="space-y-2 rounded-[1.375rem] border border-border bg-card p-8 text-center">
        <p className="text-xl font-semibold">You&apos;re all caught up!</p>
        <p className="text-muted-foreground">No words are ready for review today. Come back tomorrow.</p>
      </div>
    );
  }

  const unsavedNote = unsaved.length > 0 && (
    <p role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-amber-500/10 p-3 text-sm">
      {unsaved.length === 1 ? "1 answer wasn't saved." : `${unsaved.length} answers weren't saved.`}
      <Button size="sm" variant="outline" onClick={retry}>Try again</Button>
    </p>
  );

  if (!current) {
    const words = new Set(session.map((q) => q.word));
    return (
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4 rounded-[1.375rem] border border-border bg-card p-8 text-center">
        <h2 className="text-2xl font-semibold">Nice work!</h2>
        <p className="text-lg">{firstTry} of {session.length} right on the first try</p>
        {missed.size > 0 && <p className="text-muted-foreground">These come back tomorrow: <b>{[...missed].join(", ")}</b></p>}
        <p className="text-sm text-muted-foreground">You practiced {words.size} words. Each one comes back after a longer break, so it stays in your memory.</p>
        {unsavedNote}
        <Button onClick={onAgain}>Practice more</Button>
      </motion.div>
    );
  }

  const isRepeat = at >= session.length;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{isRepeat ? "One more try" : `${at + 1} of ${session.length}`}</span>
        <span className="flex items-center gap-3">
          <span>{stats.learned} learned · {stats.learning} learning</span>
          {stats.streak > 0 && <span className="flex items-center gap-1"><Flame className="h-4 w-4 text-orange-500" /> {stats.streak}-day streak</span>}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(at / queue.length) * 100}%` }} /></div>
      <ElaQuestionCard key={at} q={current.q} label={isRepeat ? "Missed word" : current.isNew ? "New word" : undefined} support={1}
        onResult={(e) => {
          if (e.done) setAnswered(true);
          if (e.tries !== 1 || isRepeat) return;
          void send(current, e.response);
          if (e.right) setFirstTry((n) => n + 1);
          else {
            setMissed((m) => new Set(m).add(current.word));
            if (!missed.has(current.word)) setQueue((q) => [...q, current]);
          }
        }} />
      {unsavedNote}
      <div className="flex justify-end">
        <Button disabled={!answered} onClick={() => { setAnswered(false); setAt(at + 1); }}>{at + 1 === queue.length ? "Finish" : "Next"} <ArrowRight className="ml-1.5 h-4 w-4" /></Button>
      </div>
    </div>
  );
}
