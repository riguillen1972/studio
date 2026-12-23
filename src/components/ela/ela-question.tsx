"use client";

import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CheckCircle2, Lightbulb, XCircle } from "lucide-react";
import { feedbackForEla, isRightEla, type ElaQuestion } from "@/lib/ela/lesson";
import { mixChoices } from "@/lib/choice-order";
import { ELA_MAX_TRIES, questionKey } from "@/lib/ela/results";
import { useElaWork } from "./work-context";
import { hintButtonBeforeMiss, hintsUpFront, type SupportLevel } from "@/lib/learning-engine";

export interface ElaAnswerEvent { right: boolean; tries: number; done: boolean; response: string }

/**
 * One auto-checked ELA question. A wrong answer gets feedback that names the mistake when we know
 * it, otherwise the next hint; after 3 tries, the answer and why. Hints fade with `support`.
 * `answerKey` shows the answer, explanation and common wrong answers (teacher preview).
 */
export function ElaQuestionCard({ q, label, support = 1, answerKey, onResult }: {
  q: ElaQuestion;
  label?: string;
  support?: SupportLevel;
  answerKey?: boolean;
  onResult?: (e: ElaAnswerEvent) => void;
}) {
  const work = useElaWork();
  const choices = q.choices ? mixChoices(q.prompt, q.choices) : undefined;
  const [tried, setTried] = useState<string[]>(() => work.saved.answers[questionKey(q)] ?? []);
  const [response, setResponse] = useState(tried.at(-1) ?? "");
  const tries = tried.length;
  const right = tries > 0 && isRightEla(q, tried[tries - 1]);
  const [message, setMessage] = useState<string | null>(tries === 0 ? null : right ? "You got this one." : tries >= ELA_MAX_TRIES ? "Not yet, and that's okay. Here's the answer and why." : "Not yet. Try again.");
  const [askedHints, setAskedHints] = useState(0);
  const supportAtFirstTry = useRef<SupportLevel | null>(null);
  const level = supportAtFirstTry.current ?? support;
  const hintsShown = Math.max(askedHints, hintsUpFront(level, q.hints.length));
  const done = right || tries >= ELA_MAX_TRIES;

  const check = (value: string) => {
    if (!value.trim() || done) return;
    if (supportAtFirstTry.current === null) supportAtFirstTry.current = support;
    const t = tries + 1;
    const all = [...tried, value];
    setTried(all);
    work.setAnswer(questionKey(q), all);
    if (isRightEla(q, value)) {
      setMessage(t === 1 ? "That's right!" : "You stuck with it and got it!");
      onResult?.({ right: true, tries: t, done: true, response: value });
      return;
    }
    const known = feedbackForEla(q, value);
    const hint = q.hints[Math.min(t - 1, q.hints.length - 1)];
    if (!known) setAskedHints((h) => Math.max(h, hintsShown, Math.min(t, q.hints.length)));
    setMessage(t >= ELA_MAX_TRIES ? "Not yet, and that's okay. Here's the answer and why." : `Not yet. ${known ?? `Hint: ${hint}`}`);
    onResult?.({ right: false, tries: t, done: t >= ELA_MAX_TRIES, response: value });
  };

  const box = "space-y-3 rounded-xl border-2 border-black/10 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5";

  if (answerKey) {
    return (
      <div className={box}>
        {label && <p className="text-xs font-bold uppercase tracking-wide text-primary">{label}</p>}
        <p className="text-lg font-medium whitespace-pre-wrap">{q.prompt}</p>
        {choices && <ul className="grid gap-1 text-sm sm:grid-cols-2">{choices.map((c) => <li key={c} className={`rounded-md border px-2 py-1 ${c === q.answer ? "border-green-500 bg-green-500/10 font-medium" : "border-black/10 dark:border-white/15"}`}>{c}</li>)}</ul>}
        <details className="rounded-lg bg-black/[0.03] p-3 text-sm dark:bg-white/5">
          <summary className="cursor-pointer font-semibold">Answer key: {q.answer}{q.accept?.length ? ` (also accepted: ${q.accept.join(", ")})` : ""}</summary>
          <p className="mt-2">{q.explanation}</p>
          {q.wrong.length > 0 && (
            <div className="mt-2">
              <p className="font-semibold">Common wrong answers</p>
              <ul className="space-y-0.5">{q.wrong.map((w) => <li key={w.answer}><b>{w.answer}</b>: {w.feedback}</li>)}</ul>
            </div>
          )}
        </details>
      </div>
    );
  }

  return (
    <div className={box}>
      {label && <p className="text-xs font-bold uppercase tracking-wide text-primary">{label}</p>}
      <p className="text-lg font-medium whitespace-pre-wrap">{q.prompt}</p>

      {q.kind === "multiple_choice" ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {choices?.map((c) => {
            const picked = response === c;
            const state = done && c === q.answer ? "right" : picked && message && !right ? "wrong" : "";
            return (
              <button key={c} type="button" disabled={done} onClick={() => { setResponse(c); check(c); }}
                className={`rounded-lg border-2 px-3 py-2 text-left transition-colors disabled:cursor-default ${
                  state === "right" ? "border-green-500 bg-green-500/10" : state === "wrong" ? "border-amber-500 bg-amber-500/10" : "border-black/10 hover:border-primary dark:border-white/15"}`}>
                {c}
              </button>
            );
          })}
        </div>
      ) : (
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); check(response); }}>
          <Input value={response} onChange={(e) => setResponse(e.target.value)} disabled={done}
            placeholder="Type your answer" aria-label="Your answer" className="max-w-xs bg-background text-lg" />
          <Button type="submit" disabled={!response.trim() || done}>Check</Button>
        </form>
      )}

      {!done && hintsShown < q.hints.length && (hintButtonBeforeMiss(level) || tries > 0) && (
        <Button size="sm" variant="ghost" onClick={() => setAskedHints(hintsShown + 1)}><Lightbulb className="mr-1.5 h-4 w-4" /> Hint</Button>
      )}
      {hintsShown > 0 && !done && (
        <ul className="space-y-1 text-sm">
          {q.hints.slice(0, hintsShown).map((h, i) => <li key={i} className="flex gap-2"><Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" /> {h}</li>)}
        </ul>
      )}

      {message && (
        <motion.div key={tries} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
          className={`flex gap-2 rounded-lg p-3 text-sm ${right ? "bg-green-500/10 text-green-900 dark:text-green-200" : "bg-amber-500/10 text-amber-950 dark:text-amber-100"}`}>
          {right ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-600" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />}
          <span>{message}</span>
        </motion.div>
      )}
      {done && (
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-lg bg-black/[0.03] p-3 text-sm dark:bg-white/5">
          {!right && <b>The answer is {q.answer}. </b>}{q.explanation}
        </motion.p>
      )}
    </div>
  );
}
