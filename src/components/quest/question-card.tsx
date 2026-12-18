"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2 } from "lucide-react";
import { motion } from "framer-motion";

export interface QuestQuestion {
  id: string;
  skill_id: string;
  skill_name: string;
  kind: "multiple_choice" | "numeric";
  stem: string;
  choices: string[] | null;
}

/** "How sure are you?" for grades 6–12 (learning engine spec 5): 1–5. */
export const CONFIDENCE_LABELS = ["Guessing", "Not very", "Kind of", "Pretty sure", "Totally sure"] as const;

/**
 * One question: choice buttons or a number box. Calls onSubmit with the answer, seconds spent and,
 * with `askConfidence`, how sure the student is (1–5), asked before the answer is revealed.
 */
export function QuestionCard({ question, onSubmit, disabled, submitLabel = "Check", askConfidence = false }: {
  question: QuestQuestion;
  onSubmit: (response: string, seconds: number, confidence: number | null) => void;
  disabled?: boolean;
  submitLabel?: string;
  askConfidence?: boolean;
}) {
  const [response, setResponse] = useState("");
  const [confidence, setConfidence] = useState<number | null>(null);
  const shownAt = useRef(Date.now());

  useEffect(() => {
    setResponse("");
    setConfidence(null);
    shownAt.current = Date.now();
  }, [question.id]);

  const ready = !!response.trim() && (!askConfidence || confidence !== null);
  const submit = () => {
    if (!ready || disabled) return;
    onSubmit(response.trim(), Math.round((Date.now() - shownAt.current) / 1000), confidence);
  };

  return (
    <div className="space-y-4">
      <p className="text-lg leading-relaxed whitespace-pre-wrap">{question.stem}</p>
      {question.kind === "multiple_choice" && question.choices ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {question.choices.map((choice, i) => (
            <motion.button
              key={choice}
              type="button"
              disabled={disabled}
              onClick={() => setResponse(choice)}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0, scale: response === choice ? 1.02 : 1 }}
              transition={{ delay: response ? 0 : 0.08 + i * 0.06, type: "spring", stiffness: 380, damping: 24 }}
              whileHover={disabled ? undefined : { y: -2 }}
              whileTap={disabled ? undefined : { scale: 0.97 }}
              className={`rounded-lg border-2 p-3 text-left text-base transition-colors ${
                response === choice ? "border-primary bg-primary/10 shadow-sm" : "border-border hover:border-primary/50"
              }`}
            >
              {choice}
            </motion.button>
          ))}
        </div>
      ) : (
        <div className="space-y-1">
          <Input
            autoFocus
            inputMode="text"
            placeholder="Type your answer, e.g. 3/4, -2, or 1.5"
            value={response}
            onChange={(e) => setResponse(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") submit(); }}
            disabled={disabled}
            className="max-w-xs text-lg"
          />
          <p className="text-xs text-muted-foreground">Fractions, decimals and negative numbers all work.</p>
        </div>
      )}
      {askConfidence && response.trim() && (
        <div className="space-y-1.5" role="radiogroup" aria-label="How sure are you?">
          <p className="text-sm font-medium">How sure are you?</p>
          <div className="flex flex-wrap gap-1.5">
            {CONFIDENCE_LABELS.map((label, i) => (
              <button key={label} type="button" role="radio" aria-checked={confidence === i + 1} disabled={disabled}
                onClick={() => setConfidence(i + 1)}
                className={`rounded-full border px-3 py-1 text-sm transition-colors ${
                  confidence === i + 1 ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary/50"}`}>
                <span className="tabular-nums">{i + 1}</span> · {label}
              </button>
            ))}
          </div>
        </div>
      )}
      <Button onClick={submit} disabled={!ready || disabled} size="lg">
        {disabled ? <Loader2 className="h-4 w-4 animate-spin" /> : submitLabel}
      </Button>
    </div>
  );
}
