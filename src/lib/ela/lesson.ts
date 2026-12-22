// The shape of a pre-written ELA lesson (grades 6–8), built to LEARNING_ENGINE_SPEC.md section 7.2.
// Shared by the browser (the reader), the server (grading) and the writing pipeline.
//
// Six kinds of lesson, each taught the way the spec's content router says (writing, literature and language below):
//   word_work  Latin/Greek roots and affixes: morphemes are facts for spaced review, and
//              "break the word into parts and guess the meaning" is a procedure checked by
//              confirming the meaning in a context sentence.
//   reading    One passage in a topic set (5 linked passages on one science, history or arts topic).
//              Vocabulary from the passage is taught first; every passage has a gist check, a
//              comprehension-monitoring prompt, a text-structure question and one short written task.
//   sentence   Sentence combining (grammar taught through combining, never isolated drills).

/** A question the app checks itself. */
export interface ElaQuestion {
  prompt: string;
  /** multiple_choice: pick one. short: type a word or short phrase, checked against `accept`. */
  kind: "multiple_choice" | "short";
  /** Multiple choice only: 3–4 choices, one equal to `answer`. */
  choices?: string[];
  /** The correct choice's text, or for short answers the main accepted answer. */
  answer: string;
  /** Short answers only: other spellings or wordings that also count (checked ignoring case and punctuation). */
  accept?: string[];
  /** Two hints: a gentle nudge, then a more specific one. Shown according to hint fading. */
  hints: string[];
  /** Why the answer is right, shown after the student answers. */
  explanation: string;
  /** Likely wrong answers and feedback naming the exact mistake (never just "Incorrect"). */
  wrong: { answer: string; feedback: string }[];
}

/**
 * A short piece of writing. The app can't score writing reliably (spec 11), so the student checks
 * it against the product goals, sees a model answer, and the teacher can review it.
 */
export interface WrittenTask {
  kind: "gist" | "summary" | "notes" | "response" | "answer" | "combine" | "paragraph" | "essay";
  prompt: string;
  /** Specific product goals the student checks off ("Name the cause and the effect"). */
  goals: string[];
  /** A strong example answer, shown after the student writes. */
  model: string;
  min_words: number;
  max_words: number;
}

export type TextStructure = "description" | "sequence" | "compare_contrast" | "cause_effect" | "problem_solution" | "narrative";

export const TEXT_STRUCTURES: Record<TextStructure, { name: string; signals: string[] }> = {
  description: { name: "Description", signals: ["for example", "such as", "including", "characteristics", "in addition"] },
  sequence: { name: "Sequence", signals: ["first", "next", "then", "after", "finally", "before"] },
  compare_contrast: { name: "Compare and contrast", signals: ["similarly", "however", "unlike", "both", "on the other hand"] },
  cause_effect: { name: "Cause and effect", signals: ["because", "as a result", "therefore", "led to", "so"] },
  problem_solution: { name: "Problem and solution", signals: ["problem", "solved", "solution", "one answer is", "to fix"] },
  narrative: { name: "Narrative", signals: ["once", "later that day", "suddenly", "in the end"] },
};

interface LessonBase {
  version: 1;
  skill_id: string;
  title: string;
  /** One or two sentences that make the student want to read on. */
  hook: string;
  /** "I can…" statement. */
  goal: string;
  /** Optional faith connection, as in the math textbook. */
  faith: string | null;
}

export interface Morpheme {
  part: string;
  type: "prefix" | "root" | "suffix";
  meaning: string;
  origin: "Latin" | "Greek" | "Old English";
  /** 3+ common words built with it. */
  examples: string[];
}

export interface WordWorkLesson extends LessonBase {
  kind: "word_work";
  /** 3–5 new morphemes (spec: 3–5 per week), or 6 when two share a meaning (uni-/mono-). */
  morphemes: Morpheme[];
  /** Two contrasting words to start: "What's different?" (learning loop: prepare). */
  prepare: { words: [string, string]; question: string; answer: string };
  /** Worked example of the procedure, step by step (learning loop: model). */
  model: { word: string; steps: { say: string; why: string }[]; meaning: string; check_sentence: string };
  /** Guided practice: guess a new word's meaning from its parts, check it in a sentence. */
  practice: ElaQuestion[];
  /** Use the words in new sentences, not just matched to definitions (spec 4). */
  in_context: ElaQuestion[];
  /** One short "explain why" (2–3 sentences for grades 6–8). */
  explain: WrittenTask;
  /** Morpheme facts for spaced review: produce the meaning, don't just recognize it. */
  review: ElaQuestion[];
}

export interface ReadingLesson extends LessonBase {
  kind: "reading";
  topic_set: { id: string; title: string; subject: "science" | "history" | "arts"; order: number; of: number };
  /** Words from this passage, taught just before reading (8–10 across the set). */
  vocabulary: { word: string; meaning: string; example: string; from_passage: string }[];
  /** Each vocabulary word used in a new sentence. */
  vocab_check: ElaQuestion[];
  passage: {
    title: string;
    structure: TextStructure;
    paragraphs: string[];
    /** Above the grade's usual level, with extra support (spec: stretch passages). */
    is_stretch: boolean;
  };
  /** "In 10 words or fewer, what is this passage about?" */
  gist: WrittenTask;
  /** Comprehension monitoring: a paragraph with one sentence that doesn't make sense. */
  monitoring: { paragraph: string[]; odd_sentence: number; explanation: string };
  /** Which text structure, and the signal words that show it. */
  structure_check: ElaQuestion;
  /** Text-dependent questions answered from the passage. */
  questions: ElaQuestion[];
  /** One short written task, rotating among summary, notes, response and written answers. */
  written: WrittenTask;
}

export interface SentenceLesson extends LessonBase {
  kind: "sentence";
  /** The combining move: join with because, embed a who/which clause, use an appositive… */
  move: { name: string; explain: string[]; signals: string[] };
  /** Worked examples: separate sentences, the combined sentence, and why it works. */
  examples: { sentences: string[]; combined: string; why: string }[];
  /** Pick the best combination, or find the mistake in one. */
  practice: ElaQuestion[];
  /** Combine these yourself. Any of `strong` is a model; the student compares and checks the goals. */
  combine: { sentences: string[]; strong: string[]; hint: string }[];
  /** Use the move in your own short paragraph. */
  written: WrittenTask;
}

/**
 * Writing, taught the SRSD way (spec 7.2): a strategy with a memory aid, specific product goals,
 * a modeled essay with think-aloud notes, practice spotting the parts, a planning organizer, then
 * the student's own draft checked against the goals. Drafts are compared, not scored (spec 11).
 */
export interface WritingLesson extends LessonBase {
  kind: "writing";
  genre: "argument" | "informational" | "narrative" | "summary" | "literary_analysis" | "revision";
  /** The strategy and its memory aid, e.g. TREE: Topic sentence, Reasons, Explain, Ending. */
  strategy: { name: string; why: string; steps: { letter: string; meaning: string; tip: string }[] };
  /** Specific product goals ("A claim, 2 reasons each with evidence, and an ending"). */
  goals: string[];
  /** A model piece and the writer's think-aloud note for each paragraph (learning loop: model). */
  model: { prompt: string; paragraphs: string[]; notes: string[] };
  /** Spot the parts, pick the strongest evidence, choose a transition… */
  practice: ElaQuestion[];
  /** A planning organizer: one box per strategy step. */
  plan: { prompt: string; boxes: { label: string; hint: string }[] };
  /** The student's own piece, from the plan. */
  draft: WrittenTask;
  /** Revision questions the student asks about their draft. */
  revise: string[];
}

/**
 * A story, poem, play scene, myth or fable (original writing), with one literary focus taught
 * first (character, theme, figurative language…). Five linked texts make a unit.
 */
export interface LiteratureLesson extends LessonBase {
  kind: "literature";
  unit: { id: string; title: string; order: number; of: number };
  focus: "character" | "theme" | "figurative_language" | "point_of_view" | "plot" | "setting" | "mood_tone" | "poetic_form" | "dialogue";
  /** A short lesson on the focus before reading, with a small example. */
  focus_lesson: { name: string; explain: string[]; example: string };
  vocabulary: { word: string; meaning: string; example: string; from_passage: string }[];
  vocab_check: ElaQuestion[];
  text: {
    title: string;
    form: "story" | "poem" | "drama" | "myth" | "fable";
    /** Paragraphs for prose; for poems and drama, one line per entry with "" between stanzas or scenes. */
    lines: string[];
  };
  gist: WrittenTask;
  /** Text-dependent questions: inference, the focus, word choice, theme. */
  questions: ElaQuestion[];
  /** A short written response that makes a claim about the text and backs it with a quotation. */
  written: WrittenTask;
}

/**
 * Grammar, usage, punctuation and vocabulary skills. The spec rules out isolated drills (7.2), so
 * each rule is taught for a reason a reader would notice, then used right away: students fix a real
 * paragraph, build their own sentences and use the rule in a short piece of writing.
 */
export interface LanguageLesson extends LessonBase {
  kind: "language";
  /** The rule, and what goes wrong for a reader when it's broken. */
  rule: { name: string; explain: string[]; why_it_matters: string };
  /** Contrasting pairs: a weak or wrong version, a better one, and why. */
  examples: { before: string; after: string; why: string }[];
  practice: ElaQuestion[];
  /** A paragraph with mistakes to fix. Each `wrong` appears once in the paragraph; `right` replaces it. */
  edit: { intro: string; paragraph: string; errors: { wrong: string; right: string; also?: string[]; why: string }[] };
  /** Build a sentence that uses the skill; the student compares with strong versions. */
  build: { prompt: string; strong: string[]; hint: string }[];
  written: WrittenTask;
}

export type ElaLesson = WordWorkLesson | ReadingLesson | SentenceLesson | WritingLesson | LiteratureLesson | LanguageLesson;

// ---------- Checking answers ----------

const norm = (s: string) => s.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();

/** Is this response right? Multiple choice must match exactly; short answers ignore case, spacing and punctuation. */
export function isRightEla(q: Pick<ElaQuestion, "kind" | "answer" | "accept">, response: string): boolean {
  if (q.kind === "multiple_choice") return response.trim() === q.answer.trim();
  const r = norm(response);
  return !!r && [q.answer, ...(q.accept ?? [])].some((a) => norm(a) === r);
}

/** Feedback for a known wrong answer, if this is one. */
export function feedbackForEla(q: ElaQuestion, response: string): string | null {
  const r = q.kind === "multiple_choice" ? response.trim() : norm(response);
  return q.wrong.find((w) => (q.kind === "multiple_choice" ? w.answer.trim() : norm(w.answer)) === r)?.feedback ?? null;
}

export const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

const plain = (s: string) => s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim();

/** For each mistake in an edit paragraph, whether the student's version fixes it. */
export function editFixes(edit: LanguageLesson["edit"], text: string): boolean[] {
  const t = plain(text);
  return edit.errors.map((e) => [e.right, ...(e.also ?? [])].some((r) => t.includes(plain(r))));
}

/** The edit paragraph with every mistake fixed. */
export const editCorrected = (edit: LanguageLesson["edit"]): string => edit.errors.reduce((p, e) => p.replace(e.wrong, () => e.right), edit.paragraph);

/** Every auto-checked question in a lesson, labeled. */
export function elaQuestions(l: ElaLesson): { label: string; q: ElaQuestion }[] {
  const tag = (name: string, qs: ElaQuestion[]) => qs.map((q, i) => ({ label: `${name} ${i + 1}`, q }));
  if (l.kind === "word_work") return [...tag("practice", l.practice), ...tag("in context", l.in_context), ...tag("review", l.review)];
  if (l.kind === "reading") return [...tag("vocab", l.vocab_check), { label: "structure", q: l.structure_check }, ...tag("question", l.questions)];
  if (l.kind === "literature") return [...tag("vocab", l.vocab_check), ...tag("question", l.questions)];
  return tag("practice", l.practice);
}

/** The written tasks in a lesson. */
export function elaWrittenTasks(l: ElaLesson): { label: string; task: WrittenTask }[] {
  if (l.kind === "word_work") return [{ label: "explain", task: l.explain }];
  if (l.kind === "reading" || l.kind === "literature") return [{ label: "gist", task: l.gist }, { label: "written", task: l.written }];
  if (l.kind === "writing") return [{ label: "draft", task: l.draft }];
  return [{ label: "written", task: l.written }];
}

/** Problems with a lesson's structure and answer keys. Empty when it's fine. */
export function elaLessonIssues(l: ElaLesson): string[] {
  const issues: string[] = [];
  const need = (ok: boolean, msg: string) => { if (!ok) issues.push(msg); };
  need(l.version === 1, "version must be 1");
  need(!!l.title && !!l.hook && /^I can /.test(l.goal), "title, hook and an \"I can…\" goal are required");

  for (const { label, q } of elaQuestions(l)) {
    need(!!q.prompt.trim(), `${label}: empty prompt`);
    need(q.hints.length >= 1 && q.hints.length <= 3, `${label}: needs 1–3 hints`);
    need(!!q.explanation.trim(), `${label}: no explanation`);
    if (q.kind === "multiple_choice") {
      const c = q.choices ?? [];
      need(c.length >= 3 && c.length <= 4, `${label}: needs 3–4 choices`);
      need(c.includes(q.answer), `${label}: answer isn't one of the choices`);
      // Exact text: choices that differ only in punctuation are allowed (punctuation questions)
      need(new Set(c.map((x) => x.trim().toLowerCase())).size === c.length, `${label}: duplicate choices`);
      need(!q.accept, `${label}: multiple choice can't have accepted alternatives`);
    } else {
      need(!q.choices, `${label}: short answers have no choices`);
      need(wordCount(q.answer) <= 4, `${label}: short answers must be 4 words or fewer, so typing them is fair`);
    }
    for (const w of q.wrong) need(!isRightEla(q, w.answer), `${label}: wrong answer "${w.answer}" is graded as right`);
    if (q.kind === "multiple_choice") for (const w of q.wrong) need(q.choices!.includes(w.answer), `${label}: feedback for "${w.answer}", which isn't a choice`);
  }
  for (const { label, task } of elaWrittenTasks(l)) {
    need(task.goals.length >= 1, `${label}: needs product goals`);
    need(task.min_words >= 1 && task.max_words >= task.min_words, `${label}: bad word limits`);
    const n = wordCount(task.model);
    need(n >= task.min_words && n <= task.max_words, `${label}: model answer has ${n} words, outside ${task.min_words}–${task.max_words}`);
  }

  if (l.kind === "word_work") {
    const meanings = new Set(l.morphemes.map((m) => m.meaning.toLowerCase()));
    need(l.morphemes.length >= 3 && meanings.size <= 5 && l.morphemes.length <= 6, "word work teaches 3–5 morphemes (6 only when two share a meaning)");
    for (const m of l.morphemes) need(m.examples.length >= 3, `morpheme ${m.part}: needs 3+ example words`);
    need(l.model.steps.length >= 2, "model needs 2+ steps");
    need(l.practice.length >= 4, "word work needs 4+ practice questions");
    need(l.in_context.length >= 3, "word work needs 3+ in-context questions");
    need(l.review.length >= l.morphemes.length, "every morpheme needs a review question");
    need(l.review.every((q) => q.kind === "short"), "review questions must be typed (produce, don't recognize)");
  }
  if (l.kind === "reading") {
    const words = l.passage.paragraphs.join(" ");
    need(l.vocabulary.length >= 2 && l.vocabulary.length <= 4, "a passage pre-teaches 2–4 words");
    for (const v of l.vocabulary) {
      need(words.toLowerCase().includes(v.word.toLowerCase()), `vocabulary "${v.word}" isn't in the passage`);
      need(words.includes(v.from_passage), `vocabulary "${v.word}": from_passage isn't quoted exactly from the passage`);
    }
    need(l.vocab_check.length >= l.vocabulary.length, "every vocabulary word needs a check");
    const n = wordCount(words);
    need(n >= 250 && n <= 700, `passage has ${n} words; grades 6–8 passages are 250–700`);
    need(l.gist.kind === "gist" && l.gist.max_words <= 10, "gist is 10 words or fewer");
    need(l.monitoring.paragraph.length >= 4, "monitoring paragraph needs 4+ sentences");
    need(l.monitoring.odd_sentence >= 0 && l.monitoring.odd_sentence < l.monitoring.paragraph.length, "monitoring odd_sentence out of range");
    need(l.questions.length >= 4, "a passage needs 4+ comprehension questions");
    need(["summary", "notes", "response", "answer"].includes(l.written.kind), "written task must be a summary, notes, response or answer");
    need(l.topic_set.order >= 1 && l.topic_set.order <= l.topic_set.of && l.topic_set.of >= 5, "topic sets have 5+ passages");
  }
  if (l.kind === "sentence") {
    need(l.examples.length >= 2, "sentence combining needs 2+ worked examples");
    need(l.practice.length >= 4, "sentence combining needs 4+ practice questions");
    need(l.combine.length >= 3, "sentence combining needs 3+ combine tasks");
    for (const c of l.combine) need(c.sentences.length >= 2 && c.strong.length >= 1, "each combine task needs 2+ sentences and a strong answer");
  }
  if (l.kind === "language") {
    need(l.rule.explain.length >= 2 && !!l.rule.why_it_matters, "the rule needs 2+ explanation paragraphs and why it matters");
    need(l.examples.length >= 3, "a language lesson needs 3+ before-and-after examples");
    need(l.practice.length >= 6, "a language lesson needs 6+ practice questions");
    need(l.edit.errors.length >= 3, "the edit paragraph needs 3+ mistakes");
    need(!editFixes(l.edit, l.edit.paragraph).some(Boolean), "a mistake in the edit paragraph already counts as fixed (make right and also longer phrases)");
    let p = l.edit.paragraph;
    for (const e of l.edit.errors) {
      need(l.edit.paragraph.split(e.wrong).length === 2, `edit: "${e.wrong}" must appear exactly once in the paragraph`);
      need(p.includes(e.wrong), `edit: "${e.wrong}" overlaps another mistake`);
      p = p.replace(e.wrong, () => e.right);
    }
    need(editFixes(l.edit, p).every(Boolean), "fixing every mistake must give a fully corrected paragraph");
    need(l.build.length >= 2 && l.build.every((b) => b.strong.length >= 1), "a language lesson needs 2+ build tasks with strong answers");
  }
  if (l.kind === "writing") {
    need(l.strategy.steps.length >= 3 && l.strategy.steps.length <= 6, "a writing strategy has 3–6 steps");
    need(l.goals.length >= 3, "a writing lesson has 3+ product goals");
    need(l.model.paragraphs.length >= 1 && l.model.notes.length === l.model.paragraphs.length, "the model needs one think-aloud note per paragraph");
    need(l.practice.length >= 4, "a writing lesson needs 4+ practice questions");
    need(l.plan.boxes.length >= 3, "the planning organizer needs 3+ boxes");
    need(l.draft.kind === "paragraph" || l.draft.kind === "essay" || l.draft.kind === "summary", "the draft is a paragraph, essay or summary");
    need(l.revise.length >= 3, "a writing lesson has 3+ revision questions");
    const modelWords = wordCount(l.model.paragraphs.join(" "));
    need(modelWords >= l.draft.min_words && modelWords <= l.draft.max_words * 1.2, `model piece has ${modelWords} words; keep it near the draft length (${l.draft.min_words}–${l.draft.max_words})`);
  }
  if (l.kind === "literature") {
    const text = l.text.lines.join(" ");
    need(l.vocabulary.length >= 2 && l.vocabulary.length <= 4, "a text pre-teaches 2–4 words");
    for (const v of l.vocabulary) {
      need(text.toLowerCase().includes(v.word.toLowerCase()), `vocabulary "${v.word}" isn't in the text`);
      need(text.includes(v.from_passage), `vocabulary "${v.word}": from_passage isn't quoted exactly from the text`);
    }
    need(l.vocab_check.length >= l.vocabulary.length, "every vocabulary word needs a check");
    const n = wordCount(text);
    const [lo, hi] = l.text.form === "poem" ? [60, 400] : [300, 1100];
    need(n >= lo && n <= hi, `${l.text.form} has ${n} words; expected ${lo}–${hi}`);
    need(l.gist.kind === "gist" && l.gist.max_words <= 12, "gist is 12 words or fewer");
    need(l.questions.length >= 5, "a literature lesson needs 5+ questions");
    need(l.focus_lesson.explain.length >= 1 && !!l.focus_lesson.example, "the focus lesson needs an explanation and an example");
    need(l.written.kind === "response" || l.written.kind === "answer", "the written task is a response or answer");
    need(l.unit.order >= 1 && l.unit.order <= l.unit.of && l.unit.of >= 5, "literature units have 5+ texts");
  }
  return issues;
}
