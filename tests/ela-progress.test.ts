import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { elaQuestions, isRightEla, type ElaLesson } from "../src/lib/ela/lesson";
import { cleanWork, elaTextFields, emptyWork, gradeElaWork, mergeWork, questionKey } from "../src/lib/ela/results";
import { ELA_SKILLS_BY_ID } from "../src/lib/ela/skills";
import { LEARNED_BOX, SESSION_WORDS, blankOut, buildSession, isRightWord, nextWordState, pickWords, wordQuestion, wordsFromLessons, type TrainerWord, type WordQuestionKind, type WordState } from "../src/lib/ela/words";

const load = (f: string) => JSON.parse(readFileSync(f, "utf8"));
const LESSONS: ElaLesson[] = readdirSync("content/ela").filter((f) => f.endsWith(".json")).map((f) => load(`content/ela/${f}`));
const reading = LESSONS.find((l) => l.skill_id === "e6.volcanoes-what-is")!;
const academic: TrainerWord[] = load("content/ela-words/academic-6.json").map((w: object) => ({ ...w, grade: 6, lesson: null }));

const allRight = (l: ElaLesson) => ({
  answers: Object.fromEntries(elaQuestions(l).map(({ q }) => [questionKey(q), [q.answer]])),
  texts: Object.fromEntries(elaTextFields(l).filter((f) => f.required).map((f) => [f.key, { text: "My writing", done: true }])),
});

test("every question in a lesson has its own save key, and so does every writing field", () => {
  for (const l of LESSONS) {
    const keys = elaQuestions(l).map(({ q }) => questionKey(q));
    assert.equal(new Set(keys).size, keys.length, l.skill_id);
    const fields = elaTextFields(l).map((f) => f.key);
    assert.equal(new Set(fields).size, fields.length, l.skill_id);
    const g = gradeElaWork(l, cleanWork(l, allRight(l)));
    assert.deepEqual([g.score, g.complete], [100, true], l.skill_id);
  }
});

test("a lesson is finished only when every question is answered and the writing is done", () => {
  const work = allRight(reading);
  assert.equal(gradeElaWork(reading, { ...work, texts: {} }).complete, false);
  const [first] = Object.keys(work.answers);
  const { [first]: _, ...rest } = work.answers;
  assert.equal(gradeElaWork(reading, { ...work, answers: rest }).complete, false);
  // Three misses also counts as answered, for no points
  const g = gradeElaWork(reading, { ...work, answers: { ...rest, [first]: ["x", "y", "z"] } });
  assert.equal(g.complete, true);
  assert.ok(g.score < 100);
});

test("a later try earns half, and a saved wrong answer can't be erased", () => {
  const { q } = elaQuestions(reading)[0];
  const key = questionKey(q), n = elaQuestions(reading).length;
  const saved = { answers: { [key]: ["wrong"] }, texts: {} };
  assert.deepEqual(mergeWork(saved, { answers: { [key]: [q.answer] }, texts: {} }).answers[key], ["wrong"]);
  const later = mergeWork(saved, { answers: { [key]: ["wrong", q.answer] }, texts: {} });
  assert.equal(gradeElaWork(reading, later).score, Math.round(50 / n));
});

test("cleaning drops unknown keys and bad data", () => {
  assert.deepEqual(cleanWork(reading, { answers: { nope: ["a"], __proto__: ["b"] }, texts: { nope: { text: "x", done: true }, gist: 5 } }), emptyWork());
  assert.deepEqual(cleanWork(reading, null), emptyWork());
  assert.deepEqual(cleanWork(reading, { texts: { gist: { text: "  ", done: true } } }).texts.gist.done, false);
});

const words = [...wordsFromLessons(LESSONS.filter((l) => ELA_SKILLS_BY_ID[l.skill_id]?.grade === 6).map((lesson) => ({ lesson, grade: 6 }))), ...academic];

test("every word makes a fair question of each kind", () => {
  for (const grade of [6, 7, 8]) {
    const pool = [...wordsFromLessons(LESSONS.filter((l) => ELA_SKILLS_BY_ID[l.skill_id]?.grade === grade).map((lesson) => ({ lesson, grade }))), ...(grade === 6 ? academic : [])];
    assert.ok(pool.length > 50);
    for (const w of pool) {
      for (const kind of ["meaning", "pick", "type"] as WordQuestionKind[]) {
        const { q, sentence } = wordQuestion(w, kind, pool);
        if (kind !== "type") {
          assert.equal(new Set(q.choices).size, 4, `${w.word} ${kind}: 4 different choices`);
          assert.equal(q.choices!.filter((c) => isRightEla(q, c)).length, 1, `${w.word} ${kind}: one right choice`);
        } else {
          assert.ok(isRightEla(q, w.word), `${w.word}: the basic word is accepted`);
          assert.ok(!new RegExp(`\\b${w.word}\\b`, "i").test(q.prompt), `${w.word}: the prompt gives it away: ${q.prompt}`);
        }
        assert.ok(isRightWord(w, kind, sentence, q.answer), `${w.word} ${kind}: the server agrees`);
        assert.ok(!isRightWord(w, kind, sentence, "zzz"));
      }
    }
  }
});

test("words that share a meaning never show the same choice twice", () => {
  const make = (word: string, meaning: string) => ({ word, meaning, sentences: [`We saw the ${word}.`], grade: 6, lesson: null });
  const pool = [make("alpha", "a tall tree"), make("bravo", "a loud noise"), make("carol", "A loud noise"), make("delta", "a warm coat"), make("ember", "a deep hole")];
  for (let i = 0; i < 200; i++) assert.equal(new Set(wordQuestion(pool[0], "meaning", pool).q.choices!.map((c) => c.toLowerCase())).size, 4);
});

test("academic words all fit their sentences", () => {
  assert.equal(academic.length, 40);
  assert.equal(new Set(academic.map((w) => w.word)).size, 40);
  for (const w of academic) for (const s of w.sentences) assert.equal(blankOut(s, w.word)?.form.toLowerCase(), w.word, s);
});

test("blanks find word forms and skip repeats", () => {
  assert.deepEqual(blankOut("The lava solidified fast.", "solidify"), { text: "The lava _____ fast.", form: "solidified" });
  assert.equal(blankOut("Vary what you vary.", "vary"), null);
  assert.equal(blankOut("No match here.", "vary"), null);
});

test("the schedule: 1, 2, 4, 8, 16 days, and only reviews that were due move up", () => {
  let now = new Date("2026-01-01T12:00:00Z");
  let s: WordState | null = null;
  for (const days of [1, 2, 4, 8, 16]) {
    s = nextWordState(s, "infer", true, now);
    assert.equal((Date.parse(s.next_review) - now.getTime()) / 86_400_000, days);
    assert.deepEqual(nextWordState(s, "infer", true, now), s, "again the same day changes nothing");
    now = new Date(s.next_review);
  }
  assert.equal(s!.box, LEARNED_BOX);
  assert.equal(nextWordState(s, "infer", true, now).box, LEARNED_BOX);
  const missed = nextWordState(s, "infer", false, now);
  assert.equal(missed.box, LEARNED_BOX - 2);
  assert.equal(Date.parse(missed.next_review) - now.getTime(), 86_400_000);
});

test("sessions: due words first, then new words from finished lessons", () => {
  const now = new Date("2026-01-10T00:00:00Z");
  const lessonWord = words.find((w) => w.lesson)!;
  const fresh = pickWords(words, [], new Set([lessonWord.lesson!]), now);
  assert.equal(fresh.length, 5);
  assert.equal(fresh[0].word.lesson, lessonWord.lesson);
  const states = words.slice(-12).map((w) => ({ word: w.word, box: 2, next_review: "2026-01-09T00:00:00Z" }));
  const due = pickWords(words, states, new Set(), now);
  assert.equal(due.length, SESSION_WORDS);
  assert.ok(due.every((p) => !p.isNew));
  const session = buildSession(fresh, words);
  assert.equal(session.length, 10);
  assert.ok(session.slice(0, 5).every((q) => q.kind === "meaning" && q.isNew));
  assert.deepEqual(pickWords(words, words.map((w) => ({ word: w.word, box: 3, next_review: "2026-02-01T00:00:00Z" })), new Set(), now), []);
});
