import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { mixChoices } from "../src/lib/choice-order";

/** Every multiple-choice question in a folder of lessons: its text, choices and answer. */
function questions(dir: string) {
  const out: { text: string; choices: string[]; answer: string }[] = [];
  const walk = (x: unknown) => {
    if (Array.isArray(x)) return x.forEach(walk);
    if (!x || typeof x !== "object") return;
    const q = x as { prompt?: string; question?: string; choices?: string[]; answer?: string };
    if (q.choices && q.answer) out.push({ text: q.prompt ?? q.question ?? "", choices: q.choices, answer: q.answer });
    Object.values(x).forEach(walk);
  };
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".json"))) walk(JSON.parse(readFileSync(`${dir}/${f}`, "utf8")));
  return out;
}

for (const dir of ["content/ela", "content/textbook"]) {
  test(`${dir}: the right answer lands evenly among the four choices`, () => {
    const qs = questions(dir).filter((q) => q.choices.length === 4 && q.choices.includes(q.answer));
    assert.ok(qs.length > 1000);
    const at = [0, 0, 0, 0];
    for (const q of qs) at[mixChoices(q.text, q.choices).indexOf(q.answer)]++;
    for (const n of at) assert.ok(n / qs.length > 0.2 && n / qs.length < 0.3, `positions: ${at.join(", ")}`);
  });
}

test("mixing keeps every choice, never changes between visits, and leaves ordered choices alone", () => {
  const c = ["red", "blue", "green", "gold"];
  assert.deepEqual([...mixChoices("Which color?", c)].sort(), [...c].sort());
  assert.deepEqual(mixChoices("Which color?", c), mixChoices("Which color?", [...c].reverse()));
  assert.deepEqual(c, ["red", "blue", "green", "gold"], "the lesson itself isn't changed");
  const ordered = ["Option A (-24 ÷ 0.5)", "Option B (-24 × 0.5)", "Both options give the same balance"];
  assert.deepEqual(mixChoices("Which is better?", ordered), ordered);
});
