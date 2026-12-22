"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CheckSquare, PenLine, Square } from "lucide-react";
import { useElaWork } from "./work-context";
import { wordCount, type WrittenTask } from "@/lib/ela/lesson";

const KIND_LABEL: Record<WrittenTask["kind"], string> = {
  gist: "Gist", summary: "Summary", notes: "Notes", response: "Response", answer: "Written answer", combine: "Combine", paragraph: "Paragraph", essay: "Essay",
};

/**
 * A short piece of writing. The app doesn't score writing (spec 11): the student writes, checks off
 * the product goals, then compares with a model answer. `answerKey` shows the model up front.
 */
export function WrittenTaskCard({ task, saveKey, answerKey }: { task: WrittenTask; saveKey: string; answerKey?: boolean }) {
  const work = useElaWork();
  const before = work.saved.texts[saveKey];
  const [text, setText] = useState(before?.text ?? "");
  const [checked, setChecked] = useState<Set<number>>(new Set());
  const [compared, setCompared] = useState(before?.done ?? false);
  const n = wordCount(text);
  const tooShort = n < task.min_words;
  const tooLong = n > task.max_words;

  const toggle = (i: number) => setChecked((c) => { const next = new Set(c); if (next.has(i)) next.delete(i); else next.add(i); return next; });

  return (
    <div className="space-y-3 rounded-xl border-2 border-sky-500/30 bg-sky-500/5 p-4">
      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-sky-800 dark:text-sky-300"><PenLine className="h-3.5 w-3.5" /> {KIND_LABEL[task.kind]}</p>
      <p className="whitespace-pre-line text-lg font-medium">{task.prompt}</p>
      {!answerKey && (
        <>
          <Textarea value={text} onChange={(e) => { setText(e.target.value); work.setText(saveKey, e.target.value, compared); }} rows={task.max_words <= 12 ? 2 : task.max_words > 200 ? 14 : 5}
            placeholder="Type your writing here" aria-label="Your writing" className="bg-background text-base" />
          <p className={`text-xs tabular-nums ${tooLong ? "font-semibold text-destructive" : "text-muted-foreground"}`}>
            {n} {n === 1 ? "word" : "words"} · aim for {task.min_words === task.max_words ? task.min_words : `${task.min_words}–${task.max_words}`}
          </p>
        </>
      )}
      <div>
        <p className="text-sm font-semibold">{answerKey ? "Goals" : "Check your writing. Did you…"}</p>
        <ul className="mt-1 space-y-1">
          {task.goals.map((g, i) => (
            <li key={g}>
              <button type="button" disabled={answerKey} onClick={() => toggle(i)} className="flex items-start gap-2 text-left text-sm disabled:cursor-default">
                {checked.has(i) ? <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-sky-700 dark:text-sky-300" /> : <Square className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />}
                {g}
              </button>
            </li>
          ))}
        </ul>
      </div>
      {!answerKey && !compared && (
        <Button size="sm" disabled={tooShort || tooLong} onClick={() => { setCompared(true); work.setText(saveKey, text, true); }}>
          Done: compare with an example
        </Button>
      )}
      {(compared || answerKey) && (
        <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="rounded-lg bg-white/70 p-3 text-sm dark:bg-white/5">
          <p className="font-semibold">{answerKey ? "Model answer" : "One strong answer"}</p>
          <p className="mt-1 whitespace-pre-line">{task.model}</p>
          {!answerKey && <p className="mt-2 text-muted-foreground">Yours doesn&apos;t have to match. Does it do everything on the checklist? You can keep changing yours above.</p>}
        </motion.div>
      )}
    </div>
  );
}
