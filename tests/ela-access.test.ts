import { test } from "node:test";
import assert from "node:assert/strict";
import { ELA_FOR_STUDENTS, ELA_OPEN_TO_STUDENTS, elaOpen } from "../src/lib/ela/access";

test("ELA opens to students on preview builds only", () => {
  const off = { live: false, preview: true };
  assert.equal(elaOpen({ ...off, buildEnv: "preview", runtimeEnv: "preview" }), true);
  assert.equal(elaOpen({ ...off, buildEnv: "preview" }), true, "in the browser there is no runtime value");
  assert.equal(elaOpen({ ...off, buildEnv: "production", runtimeEnv: "production" }), false);
  assert.equal(elaOpen({ ...off, buildEnv: "preview", runtimeEnv: "production" }), false, "a preview build on the live site stays closed");
  for (const buildEnv of [undefined, "", "development"]) assert.equal(elaOpen({ ...off, buildEnv }), false);
  assert.equal(elaOpen({ live: false, preview: false, buildEnv: "preview" }), false, "the preview switch can be turned off");
});

test("the live site's switch is still off", () => {
  assert.equal(ELA_FOR_STUDENTS, false);
  assert.equal(ELA_OPEN_TO_STUDENTS, false);
});
