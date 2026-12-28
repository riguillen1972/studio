import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hasTextbookPlan } from "../src/lib/textbook-plan";

test("students need Max for the textbooks", () => {
  for (const tier of ["free", "pro"]) assert.equal(hasTextbookPlan({ role: "k12", tier, billingPlan: null }), false);
  assert.equal(hasTextbookPlan({ role: "k12", tier: "max", billingPlan: null }), true);
  assert.equal(hasTextbookPlan({ role: "k12", tier: "max", billingPlan: "max" }), true);
});

test("teachers need Teacher Max, not the student Max price", () => {
  assert.equal(hasTextbookPlan({ role: "teacher", tier: "free", billingPlan: null }), false);
  assert.equal(hasTextbookPlan({ role: "teacher", tier: "max", billingPlan: "max" }), false);
  assert.equal(hasTextbookPlan({ role: "teacher", tier: "max", billingPlan: "max_teacher" }), true);
});

test("every server route that gives out textbook content checks the plan", () => {
  const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
  assert.match(src("app/api/ela/access.ts"), /planHasTextbooks\(/);
  assert.match(src("app/api/ela/class/[id]/route.ts"), /elaAccessError\(req\)/);
  for (const p of ["app/api/quest/lessons/[skill]/route.ts", "app/api/textbook/results/route.ts", "app/api/classes/[id]/route.ts", "lib/actions.ts"])
    assert.match(src(p), /await canOpenMathTextbook\(|canOpenMathTextbook\(who\.userId\)/, p);
  for (const p of ["lessons", "lessons/[skill]", "results", "words"])
    assert.match(src(`app/api/ela/${p}/route.ts`), /elaAccess(Error)?\(req\)/, p);
});
