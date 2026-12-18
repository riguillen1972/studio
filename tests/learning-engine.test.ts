import test from "node:test";
import assert from "node:assert/strict";
import {
  challengeEligible, challengeShare, hintButtonBeforeMiss, hintsUpFront, nextGradeSkills, nextSupport,
  offerChallenge, sessionAllowsChallenge, startSupport,
} from "../src/lib/learning-engine";
import { SKILLS, SKILLS_BY_ID, prerequisiteChain } from "../src/lib/quest/skills";

// ---------- Hint fading ----------

test("support starts at 2 for grades 6–8", () => {
  assert.equal(startSupport().level, 2);
});

test("three right in a row lowers support by one, then the run restarts", () => {
  let s = startSupport(2);
  s = nextSupport(s, true);
  s = nextSupport(s, true);
  assert.equal(s.level, 2);
  s = nextSupport(s, true);
  assert.equal(s.level, 1);
  assert.equal(s.rightRun, 0);
  s = nextSupport(nextSupport(nextSupport(s, true), true), true);
  assert.equal(s.level, 0);
  // Already at 0: stays there
  s = nextSupport(nextSupport(nextSupport(s, true), true), true);
  assert.equal(s.level, 0);
});

test("two misses in a row raise support by one, up to 3", () => {
  let s = startSupport(1);
  s = nextSupport(s, false);
  assert.equal(s.level, 1);
  s = nextSupport(s, false);
  assert.equal(s.level, 2);
  s = nextSupport(nextSupport(s, false), false);
  assert.equal(s.level, 3);
  s = nextSupport(nextSupport(s, false), false);
  assert.equal(s.level, 3);
});

test("a right answer breaks a miss run and a miss breaks a right run", () => {
  let s = startSupport(2);
  s = nextSupport(nextSupport(s, false), true);
  s = nextSupport(s, false);
  assert.equal(s.level, 2, "miss, right, miss is not two misses in a row");
  s = startSupport(2);
  s = nextSupport(nextSupport(nextSupport(s, true), true), false);
  s = nextSupport(s, true);
  assert.equal(s.level, 2, "right, right, miss, right is not three right in a row");
});

test("hints shown up front and the Hint button follow the support level", () => {
  assert.equal(hintsUpFront(3, 3), 3);
  assert.equal(hintsUpFront(2, 3), 1);
  assert.equal(hintsUpFront(2, 0), 0);
  assert.equal(hintsUpFront(1, 3), 0);
  assert.equal(hintsUpFront(0, 3), 0);
  assert.equal(hintButtonBeforeMiss(1), true);
  assert.equal(hintButtonBeforeMiss(0), false);
});

// ---------- Challenge eligibility ----------

const results = (right: number, total: number) => Array.from({ length: total }, (_, i) => i < right);

test("Challenge items need 85%+ over the last 10 answers and a passed spaced review", () => {
  assert.equal(challengeEligible(results(9, 10), true), true);
  assert.equal(challengeEligible(results(8, 10), true), false, "80% is below 85%");
  assert.equal(challengeEligible(results(9, 10), false), false, "no spaced review passed yet");
  assert.equal(challengeEligible(results(9, 9), true), false, "fewer than 10 answers");
  // Only the 10 most recent answers count (newest first)
  assert.equal(challengeEligible([...results(10, 10), false, false, false], true), true);
  assert.equal(challengeEligible([false, false, ...results(8, 8)], true), false);
});

// ---------- Challenge share ----------

test("share starts at 10% and moves 5 points a week, between 5% and 20%", () => {
  assert.equal(challengeShare([]), 0.1);
  assert.equal(challengeShare([{ right: 7, total: 10 }]), 0.15, "70% raises it");
  assert.equal(challengeShare([{ right: 7, total: 10 }, { right: 4, total: 5 }, { right: 3, total: 3 }]), 0.2, "capped at 20%");
  assert.equal(challengeShare([{ right: 3, total: 10 }]), 0.05, "under 40% lowers it");
  assert.equal(challengeShare([{ right: 0, total: 4 }, { right: 0, total: 4 }]), 0.05, "never below 5%");
  assert.equal(challengeShare([{ right: 5, total: 10 }]), 0.1, "40–69% leaves it");
  assert.equal(challengeShare([{ right: 0, total: 0 }]), 0.1, "a week with none leaves it");
});

// ---------- Session guardrail and offering ----------

test("session guardrail: at least 3 answers and 70%+ right", () => {
  assert.equal(sessionAllowsChallenge([true, true]), false);
  assert.equal(sessionAllowsChallenge([true, true, true]), true);
  assert.equal(sessionAllowsChallenge(results(7, 10)), true);
  assert.equal(sessionAllowsChallenge(results(6, 10)), false);
});

test("a Challenge item is offered at the share rate, never two in a row, never below the guardrail", () => {
  const good = results(9, 10);
  assert.equal(offerChallenge({ share: 0.1, lastWasChallenge: false, sessionResults: good, roll: 0.05 }), true);
  assert.equal(offerChallenge({ share: 0.1, lastWasChallenge: false, sessionResults: good, roll: 0.5 }), false);
  assert.equal(offerChallenge({ share: 0.1, lastWasChallenge: true, sessionResults: good, roll: 0 }), false);
  assert.equal(offerChallenge({ share: 0.2, lastWasChallenge: false, sessionResults: results(6, 10), roll: 0 }), false);
});

// ---------- Progressions ----------

test("next-grade skills are one grade up and build on the skill", () => {
  let linked = 0;
  for (const s of SKILLS.filter((k) => k.grade === 6 || k.grade === 7)) {
    const next = nextGradeSkills(s.id, s.grade);
    if (next.length) linked += 1;
    for (const id of next) {
      assert.equal(SKILLS_BY_ID[id].grade, s.grade + 1, `${id} is not one grade above ${s.id}`);
      assert.ok(prerequisiteChain(id).includes(s.id), `${id} doesn't build on ${s.id}`);
    }
    // Direct links come first
    const direct = next.filter((id) => SKILLS_BY_ID[id].prereqs.includes(s.id));
    assert.deepEqual(next.slice(0, direct.length), direct);
  }
  assert.ok(linked > 0);
  assert.deepEqual(nextGradeSkills("6.ratios", 8), [], "nothing above grade 8 in the skill map");
});
