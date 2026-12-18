"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Markdown } from "@/components/markdown";
import { BookOpen, CheckCircle2, Flag, Lightbulb, Loader2, Shuffle, Star, Trophy, X, XCircle } from "lucide-react";
import { CHALLENGE_MISS } from "@/lib/learning-engine";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { LessonView } from "./lesson-view";
import { motion } from "framer-motion";
import { AnimatedBar, ConfettiBurst, CountUp, Pop, Shake, SlideIn } from "./quest-motion";
import { QuestionCard, type QuestQuestion } from "./question-card";
import { questFetch } from "./quest-api";
import type { SkillSummary } from "./skill-list";
import { BadgeIcon, type QuestBadge } from "./progress-card";

interface Next { question: QuestQuestion; phase: "practice" | "review" | "challenge"; reason: string; challenge?: boolean }
interface Feedback {
  correct: boolean;
  correct_answer: string;
  explanation: string;
  mini_lesson: { name: string; text: string } | null;
  status: string;
  p_before: number;
  p_after: number;
  score_before: number;
  score_after: number;
  just_mastered: boolean;
  new_badges: QuestBadge[];
  streak: number;
  challenge?: { stars: number };
}

const MIXING_NOTE_KEY = "studybuddy.quest.mixingNote";

type RunnerProps =
  | { skill?: undefined; answeredToday: number; goal: number; onExit: () => void }
  | { skill: SkillSummary; answeredToday?: undefined; goal?: undefined; onExit: () => void };

/**
 * One question at a time with feedback, mini-lessons and the skill score. Without `skill` it's the
 * daily mix picked by the engine; with `skill` it practices that one skill the student chose.
 */
export function PracticeRunner({ skill, answeredToday = 0, goal = 0, onExit }: RunnerProps) {
  const [current, setCurrent] = useState<Next | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [count, setCount] = useState(answeredToday);
  const [score, setScore] = useState(skill?.score ?? 0);
  // A skill the student hasn't practiced yet opens with its lesson
  const [showLesson, setShowLesson] = useState(!!skill && !skill.practiced);
  const lastItem = useRef<string | null>(null);
  // One-time note on why the daily mix jumps between topics (students tend to doubt it works)
  const [mixingNote, setMixingNote] = useState(false);
  useEffect(() => {
    if (skill) return;
    try { setMixingNote(!localStorage.getItem(MIXING_NOTE_KEY)); } catch { /* storage unavailable */ }
  }, [skill]);
  const closeMixingNote = () => {
    setMixingNote(false);
    try { localStorage.setItem(MIXING_NOTE_KEY, "1"); } catch { /* storage unavailable */ }
  };

  const loadNext = useCallback(async () => {
    setFeedback(null);
    setCurrent(null);
    setError(null);
    try {
      const path = skill
        ? `/api/quest/practice?skill=${encodeURIComponent(skill.id)}${lastItem.current ? `&last=${encodeURIComponent(lastItem.current)}` : ""}`
        : "/api/quest/practice";
      setCurrent(await questFetch<Next>(path));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    }
  }, [skill]);

  useEffect(() => { loadNext(); }, [loadNext]);

  const answer = async (response: string, seconds: number, confidence: number | null) => {
    if (!current) return;
    setIsSending(true);
    try {
      const fb = await questFetch<Feedback>("/api/quest/practice", {
        method: "POST",
        body: JSON.stringify({ item_id: current.question.id, response, phase: current.phase, seconds, confidence, tz: new Date().getTimezoneOffset() }),
      });
      setFeedback(fb);
      setCount((c) => c + 1);
      if (!fb.challenge) setScore(fb.score_after);
      lastItem.current = current.question.id;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setIsSending(false);
    }
  };

  const goalReached = count >= goal;

  return (
    <div className="space-y-4">
      {skill ? (
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <p className="text-xs text-muted-foreground">{skill.code} · {skill.section <= 5 ? "Foundations" : `Grade ${skill.section}`}</p>
            <p className="font-semibold">{skill.name}{skill.advanced && <span className="ml-1 text-amber-500">★</span>}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Score</p>
            <p className="text-2xl font-bold tabular-nums"><CountUp value={score} /></p>
          </div>
          <Button variant="outline" size="sm" onClick={() => setShowLesson((v) => !v)}>
            <BookOpen className="mr-1.5 h-4 w-4" /> {showLesson ? "Practice" : "Lesson"}
          </Button>
          <Button variant="outline" size="sm" onClick={onExit}>Back to skills</Button>
        </div>
      ) : (
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <Progress value={Math.min(100, (count / goal) * 100)} />
            <p className="mt-1 text-xs text-muted-foreground">
              {goalReached ? `Daily goal reached (${count} today). Keep going if you like!` : `${count} of ${goal} for today`}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={onExit}>Done for now</Button>
        </div>
      )}

      {mixingNote && (
        <div className="flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm">
          <Shuffle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p className="flex-1">
            <b>Why the questions mix topics:</b> switching between kinds of problems feels harder than doing ten of the same,
            but it&apos;s how math sticks. In one study, classes that practiced mixed problems scored 61% on a test a month later,
            compared with 38% for classes that practiced one kind at a time.
          </p>
          <button type="button" onClick={closeMixingNote} aria-label="Close" className="text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
        </div>
      )}

      {skill && showLesson && (
        <Card><CardContent className="pt-6"><LessonView skillId={skill.id} onPractice={() => setShowLesson(false)} /></CardContent></Card>
      )}

      {!showLesson && error && (
        <Card><CardContent className="space-y-3 py-8 text-center">
          <p>{error}</p>
          <Button variant="outline" onClick={onExit}>Back</Button>
        </CardContent></Card>
      )}

      {!showLesson && !error && !current && <div className="flex h-40 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin" /></div>}

      {!showLesson && current && (
        <Card>
          <CardHeader className="space-y-2">
            {!skill && (
              <div className="flex flex-wrap items-center gap-2">
                {current.challenge && (
                  <Badge className="gap-1 border-amber-400/60 bg-amber-400/15 text-amber-800 hover:bg-amber-400/15 dark:text-amber-300">
                    <Star className="h-3 w-3 fill-current" /> Challenge
                  </Badge>
                )}
                <Badge variant="secondary">{current.question.skill_name}</Badge>
                <span className="text-xs text-muted-foreground">{current.challenge ? current.reason.replace(/^Challenge ⭐\s*/, "") : current.reason}</span>
              </div>
            )}
            <CardTitle className="sr-only">Practice question</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {!feedback ? (
              <SlideIn key={current.question.id}><QuestionCard question={current.question} onSubmit={answer} disabled={isSending} askConfidence /></SlideIn>
            ) : (
              <FeedbackPanel question={current.question} feedback={feedback} onNext={loadNext} onExit={skill && feedback.just_mastered ? onExit : undefined}
                onLesson={skill ? () => setShowLesson(true) : undefined} />
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function FeedbackPanel({ question, feedback, onNext, onExit, onLesson }: {
  question: QuestQuestion; feedback: Feedback; onNext: () => void; onExit?: () => void;
  /** Opens the skill's lesson in place (single-skill practice); otherwise it opens in a dialog. */
  onLesson?: () => void;
}) {
  const [lessonOpen, setLessonOpen] = useState(false);
  const before = feedback.score_before;
  const after = feedback.score_after;
  const Result = feedback.correct ? Pop : Shake;
  return (
    <div className="space-y-4">
      <p className="text-lg whitespace-pre-wrap text-muted-foreground">{question.stem}</p>
      <Result>
        <div className={`relative flex items-start gap-3 rounded-lg p-4 ${feedback.correct ? "bg-green-500/10" : "bg-amber-500/10"}`}>
          {feedback.correct && !feedback.just_mastered && <ConfettiBurst />}
          <motion.span className="mt-0.5 shrink-0" initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 14, delay: 0.1 }}>
            {feedback.correct ? <CheckCircle2 className="h-5 w-5 text-green-600" /> : <XCircle className="h-5 w-5 text-amber-600" />}
          </motion.span>
          <div className="space-y-1 text-sm">
            <p className="font-semibold">
              {feedback.challenge
                ? feedback.correct ? "You solved next year's math! You earned a star." : `The answer is ${feedback.correct_answer}.`
                : feedback.correct ? "Correct!" : `Not quite. The answer is ${feedback.correct_answer}.`}
            </p>
            {feedback.challenge && !feedback.correct && <p>{CHALLENGE_MISS}</p>}
            <Markdown>{feedback.explanation}</Markdown>
          </div>
        </div>
      </Result>

      {feedback.mini_lesson && (
        <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-sm">
          <p className="mb-1 flex items-center gap-2 font-semibold"><Lightbulb className="h-4 w-4 text-primary" /> Quick tip: {feedback.mini_lesson.name}</p>
          <Markdown>{feedback.mini_lesson.text}</Markdown>
        </div>
      )}

      {feedback.challenge ? (
        <div className="flex items-center gap-2 rounded-lg border border-amber-400/50 bg-amber-400/10 p-3 text-sm">
          <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
          <span>
            {feedback.challenge.stars} challenge {feedback.challenge.stars === 1 ? "star" : "stars"} so far.
            Challenge questions are a bonus: they never lower your scores.
          </span>
        </div>
      ) : feedback.just_mastered ? (
        <Pop delay={0.25}>
          <div className="flex items-center gap-3 rounded-lg bg-primary/10 p-4">
            <ConfettiBurst big />
            <motion.span animate={{ rotate: [0, -16, 16, -10, 10, 0], scale: [1, 1.35, 1] }} transition={{ duration: 0.9, delay: 0.4 }}>
              <Trophy className="h-6 w-6 text-primary" />
            </motion.span>
            <p className="font-semibold">You mastered {question.skill_name}! It&apos;ll come back now and then so it sticks.</p>
          </div>
        </Pop>
      ) : (
        <div>
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{question.skill_name}</span>
            <span className="tabular-nums">
              Score {before} → <CountUp from={before} value={after} className="font-semibold text-foreground" />
              {after > before && (
                <motion.span className="ml-1.5 font-semibold text-green-600 dark:text-green-400" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
                  +{after - before}
                </motion.span>
              )}
            </span>
          </div>
          <AnimatedBar from={before} to={after} />
        </div>
      )}

      {feedback.new_badges.map((b, i) => (
        <Pop key={b.id} delay={0.5 + i * 0.2}>
          <div className="flex items-center gap-3 rounded-lg border border-amber-400/50 bg-amber-400/10 p-4">
            <motion.span initial={{ rotate: -180, scale: 0.3 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: "spring", stiffness: 200, damping: 12, delay: 0.6 + i * 0.2 }}>
              <BadgeIcon icon={b.icon} size="lg" />
            </motion.span>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-amber-700 dark:text-amber-400">New badge</p>
              <p className="font-semibold">{b.name}</p>
              <p className="text-sm text-muted-foreground">{b.description}</p>
            </div>
          </div>
        </Pop>
      ))}

      {!feedback.correct && !feedback.challenge && (
        <Button variant="outline" size="sm" onClick={() => (onLesson ? onLesson() : setLessonOpen(true))}>
          <BookOpen className="mr-1.5 h-4 w-4" /> Review the lesson on {question.skill_name}
        </Button>
      )}
      {!onLesson && (
        <Dialog open={lessonOpen} onOpenChange={setLessonOpen}>
          <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
            <DialogTitle className="sr-only">Lesson: {question.skill_name}</DialogTitle>
            {lessonOpen && <LessonView skillId={question.skill_id} onPractice={() => setLessonOpen(false)} practiceLabel="Back to practice" />}
          </DialogContent>
        </Dialog>
      )}

      <ReportProblem itemId={question.id} />

      <div className="flex flex-wrap gap-2">
        {onExit && <Button size="lg" onClick={onExit} autoFocus>Pick another skill</Button>}
        <Button size="lg" variant={onExit ? "outline" : "default"} onClick={onNext} autoFocus={!onExit}>
          {onExit ? "Keep practicing" : "Next question"}
        </Button>
      </div>
    </div>
  );
}

const REPORT_REASONS = [
  { id: "wrong_answer", label: "The answer is wrong" },
  { id: "confusing", label: "It's confusing" },
  { id: "typo", label: "Typo or missing info" },
  { id: "other", label: "Something else" },
] as const;

/** Lets a student flag a bad question. Reports from two students take it back to the teacher. */
function ReportProblem({ itemId }: { itemId: string }) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  const send = async (reason: string) => {
    setState("sending");
    try {
      await questFetch(`/api/quest/items/${itemId}/report`, { method: "POST", body: JSON.stringify({ reason }) });
      setState("sent");
    } catch {
      setState("error");
    }
  };

  if (state === "sent") return <p className="text-xs text-muted-foreground">Thanks! Your teacher will take a look.</p>;
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
        <Flag className="h-3 w-3" /> Report a problem with this question
      </button>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span className="text-muted-foreground">What&apos;s wrong?</span>
      {REPORT_REASONS.map((r) => (
        <Button key={r.id} size="sm" variant="outline" className="h-7 text-xs" disabled={state === "sending"} onClick={() => send(r.id)}>{r.label}</Button>
      ))}
      {state === "error" && <span className="text-destructive">Couldn&apos;t send. Try again.</span>}
    </div>
  );
}
