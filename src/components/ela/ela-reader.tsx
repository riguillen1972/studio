"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, BookOpen, Eye, Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ElaQuestionCard, type ElaAnswerEvent } from "./ela-question";
import { WrittenTaskCard } from "./written-task";
import { TEXT_STRUCTURES, type ElaLesson, type ElaQuestion, type ReadingLesson, type SentenceLesson, type WordWorkLesson } from "@/lib/ela/lesson";
import { nextSupport, startSupport, type SupportLevel } from "@/lib/learning-engine";

interface Ctx {
  answerKey: boolean;
  support: SupportLevel;
  onAnswer: (e: ElaAnswerEvent) => void;
}

interface Page { id: string; section: string; render: (ctx: Ctx) => React.ReactNode }

const Questions = ({ qs, ctx, label }: { qs: ElaQuestion[]; ctx: Ctx; label: string }) => (
  <div className="space-y-4">
    {qs.map((q, i) => <ElaQuestionCard key={i} q={q} label={qs.length > 1 ? `${label} ${i + 1}` : undefined} support={ctx.support} answerKey={ctx.answerKey} onResult={ctx.onAnswer} />)}
  </div>
);

const H = ({ children }: { children: React.ReactNode }) => <h2 className="text-xl font-bold font-headline">{children}</h2>;

/** Reveals content after the student has thought about it (contrasting cases, worked steps). */
function Reveal({ label, children, open: startOpen = false }: { label: string; children: React.ReactNode; open?: boolean }) {
  const [open, setOpen] = useState(startOpen);
  if (!open) return <Button variant="outline" onClick={() => setOpen(true)}><Eye className="mr-1.5 h-4 w-4" /> {label}</Button>;
  return <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>{children}</motion.div>;
}

function StepByStep({ steps, all }: { steps: { say: string; why: string }[]; all: boolean }) {
  const [shown, setShown] = useState(all ? steps.length : 1);
  return (
    <div className="space-y-3">
      <ol className="space-y-2">
        {steps.slice(0, shown).map((s, i) => (
          <motion.li key={i} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className="rounded-lg border border-black/10 bg-white/60 p-3 dark:border-white/10 dark:bg-white/5">
            <p className="text-base"><b>{i + 1}.</b> {s.say}</p>
            <p className="mt-1 text-sm text-muted-foreground">Why: {s.why}</p>
          </motion.li>
        ))}
      </ol>
      {shown < steps.length && <Button variant="outline" size="sm" onClick={() => setShown(shown + 1)}>Next step</Button>}
    </div>
  );
}

function wordWorkPages(l: WordWorkLesson): Page[] {
  return [
    { id: "prepare", section: "What's different?", render: (ctx) => (
      <div className="space-y-4">
        <H>{l.prepare.words[0]} and {l.prepare.words[1]}</H>
        <p className="text-lg">{l.prepare.question}</p>
        <p className="text-sm text-muted-foreground">Think about it first, then check.</p>
        <Reveal label="Check my thinking" open={ctx.answerKey}><p className="rounded-lg bg-primary/5 p-3 text-base">{l.prepare.answer}</p></Reveal>
      </div>
    ) },
    { id: "parts", section: "Word parts", render: () => (
      <div className="space-y-4">
        <H>Today&apos;s word parts</H>
        <div className="grid gap-3 sm:grid-cols-2">
          {l.morphemes.map((m) => (
            <div key={m.part} className="rounded-xl border-2 border-primary/20 bg-primary/5 p-4">
              <p className="text-2xl font-bold">{m.part}</p>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">{m.type} · {m.origin}</p>
              <p className="mt-1 text-lg">means <b>{m.meaning}</b></p>
              <p className="mt-1 text-sm text-muted-foreground">{m.examples.join(", ")}</p>
            </div>
          ))}
        </div>
      </div>
    ) },
    { id: "model", section: "Watch how", render: (ctx) => (
      <div className="space-y-4">
        <H>Break apart: {l.model.word}</H>
        <StepByStep steps={l.model.steps} all={ctx.answerKey} />
        <p className="rounded-lg bg-green-500/10 p-3 text-base"><b>{l.model.word}</b> means {l.model.meaning}.</p>
      </div>
    ) },
    { id: "practice", section: "Your turn", render: (ctx) => <div className="space-y-4"><H>Figure out the meaning</H><Questions qs={l.practice} ctx={ctx} label="Practice" /></div> },
    { id: "context", section: "In a sentence", render: (ctx) => <div className="space-y-4"><H>Use the words</H><Questions qs={l.in_context} ctx={ctx} label="Sentence" /></div> },
    { id: "explain", section: "Explain", render: (ctx) => <WrittenTaskCard task={l.explain} answerKey={ctx.answerKey} /> },
    { id: "review", section: "Remember", render: (ctx) => (
      <div className="space-y-4">
        <H>From memory</H>
        <p className="text-muted-foreground">Type each meaning without looking back. These come back in later reviews.</p>
        {/* Recall from memory: no hint showing before the first try */}
        <Questions qs={l.review} ctx={{ ...ctx, support: Math.min(ctx.support, 1) as SupportLevel }} label="Recall" />
      </div>
    ) },
  ];
}

function MonitoringCheck({ l, answerKey }: { l: ReadingLesson; answerKey: boolean }) {
  const [picked, setPicked] = useState<number | null>(answerKey ? l.monitoring.odd_sentence : null);
  const right = picked === l.monitoring.odd_sentence;
  return (
    <div className="space-y-3">
      <H>Which sentence doesn&apos;t make sense?</H>
      <p className="text-muted-foreground">Good readers notice when something doesn&apos;t fit. Tap the sentence that doesn&apos;t make sense.</p>
      <div className="space-y-2">
        {l.monitoring.paragraph.map((s, i) => (
          <button key={i} type="button" disabled={right} onClick={() => setPicked(i)}
            className={`block w-full rounded-lg border-2 p-3 text-left text-base transition-colors ${
              picked === i ? (right ? "border-green-500 bg-green-500/10" : "border-amber-500 bg-amber-500/10") : "border-black/10 hover:border-primary dark:border-white/15"}`}>
            {s}
          </button>
        ))}
      </div>
      {picked !== null && (
        <p className={`rounded-lg p-3 text-sm ${right ? "bg-green-500/10" : "bg-amber-500/10"}`}>
          {right ? l.monitoring.explanation : "That one fits with the passage. Read each sentence again and look for one that disagrees with what you learned."}
        </p>
      )}
    </div>
  );
}

function readingPages(l: ReadingLesson): Page[] {
  const structure = TEXT_STRUCTURES[l.passage.structure];
  return [
    { id: "words", section: "Words first", render: (ctx) => (
      <div className="space-y-4">
        <H>Words you&apos;ll meet</H>
        <div className="grid gap-3 sm:grid-cols-2">
          {l.vocabulary.map((v) => (
            <div key={v.word} className="rounded-xl border-2 border-primary/20 bg-primary/5 p-4">
              <p className="text-xl font-bold">{v.word}</p>
              <p className="text-base">{v.meaning}</p>
              <p className="mt-1 text-sm italic text-muted-foreground">{v.example}</p>
            </div>
          ))}
        </div>
        <Questions qs={l.vocab_check} ctx={ctx} label="Word check" />
      </div>
    ) },
    { id: "read", section: "Read", render: () => (
      <article className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{l.topic_set.title} · Passage {l.topic_set.order} of {l.topic_set.of}</Badge>
          {l.passage.is_stretch && <Badge className="bg-amber-400/20 text-amber-900 hover:bg-amber-400/20 dark:text-amber-200">Stretch passage</Badge>}
        </div>
        <h2 className="text-2xl font-bold font-headline">{l.passage.title}</h2>
        <div className="space-y-4 text-lg leading-relaxed">
          {l.passage.paragraphs.map((p, i) => <p key={i}>{highlight(p, l.vocabulary.map((v) => v.word))}</p>)}
        </div>
      </article>
    ) },
    { id: "gist", section: "Gist", render: (ctx) => <WrittenTaskCard task={l.gist} answerKey={ctx.answerKey} /> },
    { id: "monitor", section: "Does it make sense?", render: (ctx) => <MonitoringCheck l={l} answerKey={ctx.answerKey} /> },
    { id: "structure", section: "Structure", render: (ctx) => (
      <div className="space-y-4">
        <H>How is it built?</H>
        <ElaQuestionCard q={l.structure_check} support={ctx.support} answerKey={ctx.answerKey} onResult={ctx.onAnswer} />
        <Reveal label="Show the signal words" open={ctx.answerKey}>
          <p className="rounded-lg bg-primary/5 p-3 text-sm"><b>{structure.name}</b> signal words: {structure.signals.join(", ")}</p>
        </Reveal>
      </div>
    ) },
    { id: "questions", section: "Questions", render: (ctx) => (
      <div className="space-y-4">
        <H>Show what you understood</H>
        <details className="rounded-lg border border-black/10 p-3 text-sm dark:border-white/10">
          <summary className="cursor-pointer font-semibold"><BookOpen className="mr-1 inline h-4 w-4" /> Look back at the passage</summary>
          <div className="mt-2 space-y-2">{l.passage.paragraphs.map((p, i) => <p key={i}>{p}</p>)}</div>
        </details>
        <Questions qs={l.questions} ctx={ctx} label="Question" />
      </div>
    ) },
    { id: "write", section: "Write", render: (ctx) => <WrittenTaskCard task={l.written} answerKey={ctx.answerKey} /> },
  ];
}

/** Bolds the taught vocabulary words where they appear in the passage. */
function highlight(text: string, words: string[]): React.ReactNode {
  if (!words.length) return text;
  const re = new RegExp(`\\b(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\b`, "gi");
  return text.split(re).map((part, i) => (i % 2 ? <b key={i} className="text-primary">{part}</b> : part));
}

function CombineTask({ c, answerKey }: { c: SentenceLesson["combine"][number]; answerKey: boolean }) {
  const [text, setText] = useState("");
  const [shown, setShown] = useState(answerKey);
  return (
    <div className="space-y-2 rounded-xl border-2 border-black/10 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5">
      <ul className="space-y-1 text-lg">{c.sentences.map((s) => <li key={s}>• {s}</li>)}</ul>
      {!answerKey && (
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} placeholder="Write one combined sentence"
          className="w-full rounded-xl border border-input bg-background p-3 text-base" aria-label="Your combined sentence" />
      )}
      {!shown && <p className="flex gap-2 text-sm text-muted-foreground"><Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" /> {c.hint}</p>}
      {!shown && <Button size="sm" disabled={text.trim().split(/\s+/).length < 4} onClick={() => setShown(true)}>Compare</Button>}
      {shown && (
        <div className="rounded-lg bg-green-500/10 p-3 text-sm">
          <p className="font-semibold">{c.strong.length > 1 ? "Strong ways to combine them" : "A strong way to combine them"}</p>
          <ul className="mt-1 space-y-0.5">{c.strong.map((s) => <li key={s}>{s}</li>)}</ul>
          {!answerKey && <p className="mt-1 text-muted-foreground">Other combinations can work too. Check: is it one complete sentence, and does it show how the ideas connect?</p>}
        </div>
      )}
    </div>
  );
}

function sentencePages(l: SentenceLesson): Page[] {
  return [
    { id: "move", section: "The move", render: () => (
      <div className="space-y-4">
        <H>{l.move.name}</H>
        <div className="space-y-3 text-lg leading-relaxed">{l.move.explain.map((p, i) => <p key={i}>{p}</p>)}</div>
        <ul className="flex flex-wrap gap-2">{l.move.signals.map((s) => <li key={s} className="rounded-full bg-primary/10 px-3 py-1 text-sm">{s}</li>)}</ul>
      </div>
    ) },
    { id: "examples", section: "Watch how", render: (ctx) => (
      <div className="space-y-4">
        <H>Before and after</H>
        {l.examples.map((e, i) => (
          <div key={i} className="space-y-2 rounded-xl border border-black/10 p-4 dark:border-white/10">
            <ul className="space-y-1 text-base text-muted-foreground">{e.sentences.map((s) => <li key={s}>• {s}</li>)}</ul>
            <Reveal label="Combine them" open={ctx.answerKey || i > 0}>
              <p className="text-lg font-medium">{e.combined}</p>
              <p className="mt-1 text-sm text-muted-foreground">Why: {e.why}</p>
            </Reveal>
          </div>
        ))}
      </div>
    ) },
    { id: "practice", section: "Your turn", render: (ctx) => <div className="space-y-4"><H>Pick the best</H><Questions qs={l.practice} ctx={ctx} label="Practice" /></div> },
    { id: "combine", section: "Combine", render: (ctx) => (
      <div className="space-y-4">
        <H>Combine them yourself</H>
        {l.combine.map((c, i) => <CombineTask key={i} c={c} answerKey={ctx.answerKey} />)}
      </div>
    ) },
    { id: "write", section: "Write", render: (ctx) => <WrittenTaskCard task={l.written} answerKey={ctx.answerKey} /> },
  ];
}

const KIND_LABEL: Record<ElaLesson["kind"], string> = { word_work: "Word work", reading: "Reading", sentence: "Sentence combining" };

/** An ELA lesson, one page at a time. Teachers can switch between the student view and the answer key. */
export function ElaReader({ lesson, isTeacher, grade }: { lesson: ElaLesson; isTeacher: boolean; grade: number }) {
  const [page, setPage] = useState(0);
  const [answerKey, setAnswerKey] = useState(isTeacher);
  const [support, setSupport] = useState(startSupport);

  const pages = useMemo(() => {
    const start: Page = { id: "start", section: "Start", render: () => (
      <div className="space-y-4">
        <p className="text-sm font-semibold uppercase tracking-wide text-primary">Grade {grade} · {KIND_LABEL[lesson.kind]}</p>
        <h1 className="text-3xl font-semibold font-headline tracking-[-0.025em] sm:text-[2.5rem] sm:leading-[1.1]">{lesson.title}</h1>
        <p className="text-lg leading-relaxed">{lesson.hook}</p>
        <p className="rounded-lg bg-primary/5 p-3 text-base"><b>Goal:</b> {lesson.goal}</p>
      </div>
    ) };
    const body = lesson.kind === "word_work" ? wordWorkPages(lesson) : lesson.kind === "reading" ? readingPages(lesson) : sentencePages(lesson);
    const end: Page[] = lesson.faith ? [{ id: "faith", section: "Think about it", render: () => <p className="rounded-xl bg-amber-400/10 p-4 text-lg">{lesson.faith}</p> }] : [];
    return [start, ...body, ...end];
  }, [lesson, grade]);

  const ctx: Ctx = { answerKey, support: support.level, onAnswer: (e) => { if (e.tries === 1) setSupport((s) => nextSupport(s, e.right)); } };
  const go = (to: number) => { if (to >= 0 && to < pages.length) { setPage(to); window.scrollTo({ top: 0, behavior: "smooth" }); } };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {isTeacher && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm">
          <span><b>Teacher preview.</b> {answerKey ? "Showing answer keys and model answers." : "Showing what students see."}</span>
          <Button size="sm" variant="outline" onClick={() => setAnswerKey((a) => !a)}>{answerKey ? "Try it as a student" : "Show answer key"}</Button>
        </div>
      )}
      <nav className="flex flex-wrap gap-1.5" aria-label="Lesson sections">
        {pages.map((p, i) => (
          <button key={p.id} type="button" onClick={() => go(i)}
            className={`rounded-full px-3 py-1 text-xs transition-colors ${i === page ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"}`}>
            {p.section}
          </button>
        ))}
      </nav>
      {/* Every page stays mounted (hidden), so answers aren't lost when going back */}
      {pages.map((p, i) => (
        <motion.section key={`${p.id}-${answerKey}`} hidden={i !== page} aria-label={p.section}
          initial={false} animate={i === page ? { opacity: [0, 1], y: [8, 0] } : undefined}
          className="rounded-[1.375rem] border border-border bg-card p-5 shadow-sm sm:p-8">
          {p.render(ctx)}
        </motion.section>
      ))}
      <div className="flex justify-between">
        <Button variant="outline" onClick={() => go(page - 1)} disabled={page === 0}><ArrowLeft className="mr-1.5 h-4 w-4" /> Back</Button>
        <Button onClick={() => go(page + 1)} disabled={page === pages.length - 1}>Next <ArrowRight className="ml-1.5 h-4 w-4" /></Button>
      </div>
    </div>
  );
}
