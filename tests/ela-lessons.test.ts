import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { editCorrected, editFixes, elaLessonIssues, feedbackForEla, isRightEla, type ElaLesson, type ElaQuestion, type LanguageLesson } from "../src/lib/ela/lesson";
import { ELA_SKILLS, ELA_SKILLS_BY_ID, elaNextGrade } from "../src/lib/ela/skills";

const DIR = path.join(process.cwd(), "content/ela");
const files = readdirSync(DIR).filter((f) => f.endsWith(".json")).sort();

test("there are ELA lessons to check", () => {
  assert.ok(files.length >= 3);
});

for (const f of files) {
  test(`ELA lesson ${f} is well formed and matches the lesson map`, () => {
    const l = JSON.parse(readFileSync(path.join(DIR, f), "utf8")) as ElaLesson;
    assert.equal(l.skill_id, f.slice(0, -5), "skill_id matches the file name");
    const skill = ELA_SKILLS_BY_ID[l.skill_id];
    assert.ok(skill, "the lesson is in the ELA lesson map");
    assert.equal(l.kind, skill.kind, "lesson kind matches the map");
    if (l.kind === "reading") {
      assert.equal(l.topic_set.id, skill.set!.id);
      assert.equal(l.topic_set.order, skill.set!.order);
      assert.equal(l.passage.structure, skill.set!.structure);
    }
    if (l.kind === "literature") {
      assert.equal(l.unit.id, skill.unit!.id);
      assert.equal(l.unit.order, skill.unit!.order);
      assert.equal(l.text.form, skill.unit!.form);
      assert.equal(l.focus, skill.unit!.focus);
    }
    assert.deepEqual(elaLessonIssues(l), []);
  });
}

// ---------- Answer checking ----------

const short: ElaQuestion = {
  prompt: "What does port mean?", kind: "short", answer: "carry", accept: ["to carry"],
  hints: ["x"], explanation: "x", wrong: [{ answer: "throw", feedback: "Throw is ject." }],
};

test("short answers ignore case, spacing and punctuation", () => {
  assert.equal(isRightEla(short, "Carry"), true);
  assert.equal(isRightEla(short, "  to   carry. "), true);
  assert.equal(isRightEla(short, "carries"), false);
  assert.equal(isRightEla(short, ""), false);
  assert.equal(feedbackForEla(short, "THROW!"), "Throw is ject.");
});

test("multiple choice needs the exact choice", () => {
  const mc: ElaQuestion = { ...short, kind: "multiple_choice", choices: ["carry", "throw", "pull"], accept: undefined };
  assert.equal(isRightEla(mc, "carry"), true);
  assert.equal(isRightEla(mc, "Carry"), false);
});

test("the checker catches a broken lesson", () => {
  const l = JSON.parse(readFileSync(path.join(DIR, "e6.roots-carry-throw-pull.json"), "utf8")) as ElaLesson;
  if (l.kind !== "word_work") throw new Error("expected word work");
  const broken = { ...l, goal: "Learn roots", review: [{ ...l.review[0], wrong: [{ answer: "Carry", feedback: "x" }] }] };
  const issues = elaLessonIssues(broken);
  assert.ok(issues.some((i) => /I can/.test(i)));
  assert.ok(issues.some((i) => /graded as right/.test(i)));
  assert.ok(issues.some((i) => /every morpheme needs a review/.test(i)));
});

// ---------- Lesson map ----------

test("the ELA map covers every kind of lesson in each grade, with valid links", () => {
  const count = (grade: number, kind?: string) => ELA_SKILLS.filter((s) => s.grade === grade && (!kind || s.kind === kind)).length;
  assert.equal(count(6), 128);
  assert.equal(count(6, "language"), 46);
  assert.equal(count(7), 118);
  assert.equal(count(8), 118);
  for (const g of [6, 7, 8]) for (const kind of ["word_work", "reading", "sentence", "writing", "literature", "language"]) assert.ok(count(g, kind) > 0, `grade ${g} ${kind}`);
  assert.equal(new Set(ELA_SKILLS.map((s) => s.id)).size, ELA_SKILLS.length, "ids are unique");
  for (const s of ELA_SKILLS) {
    for (const p of s.prereqs) assert.ok(ELA_SKILLS_BY_ID[p], `${s.id}: unknown prereq ${p}`);
    if (s.kind === "reading") assert.ok(s.set, `${s.id}: reading lessons belong to a topic set`);
  }
  // Every topic set has 5 passages in order
  const sets = new Map<string, number[]>();
  for (const s of ELA_SKILLS) if (s.set) sets.set(s.set.id, [...(sets.get(s.set.id) ?? []), s.set.order]);
  for (const [id, orders] of sets) assert.deepEqual(orders, [1, 2, 3, 4, 5], `${id} passages in order`);
  const units = new Map<string, number[]>();
  for (const s of ELA_SKILLS) if (s.unit) units.set(s.unit.id, [...(units.get(s.unit.id) ?? []), s.unit.order]);
  for (const [id, orders] of units) assert.deepEqual(orders, [1, 2, 3, 4, 5], `${id} texts in order`);
  assert.ok(elaNextGrade("e6.roots-see-say-write").includes("e7.roots-hear-call-turn"));
});

// ---------- Editing a paragraph ----------

test("editing: each fix counts on its own, other correct fixes count, curly quotes don't matter", () => {
  const edit: LanguageLesson["edit"] = {
    intro: "Fix it.", paragraph: "It rained we ran. The dogs bowl isnt here.",
    errors: [
      { wrong: "rained we", right: "rained, so we", also: ["rained. We"], why: "x" },
      { wrong: "dogs bowl", right: "dog's bowl", why: "x" },
      { wrong: "isnt here", right: "isn't here", why: "x" },
    ],
  };
  assert.deepEqual(editFixes(edit, edit.paragraph), [false, false, false]);
  assert.deepEqual(editFixes(edit, "It rained. We ran. The dog’s bowl isnt here."), [true, true, false]);
  assert.deepEqual(editFixes(edit, editCorrected(edit)), [true, true, true]);
});
