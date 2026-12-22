import test from "node:test";
import assert from "node:assert/strict";
import { BROWSER_VOICES, DEFAULT_BROWSER_VOICE, browserUtterance, browserVoiceHint } from "../src/lib/browser-voice";

test("built-in voice IDs map to their kind; ElevenLabs IDs and blanks don't", () => {
  assert.equal(browserVoiceHint(DEFAULT_BROWSER_VOICE), "female");
  assert.equal(browserVoiceHint("browser:male"), "male");
  for (const id of ["hpp4J3VqNfWAUOO0d1Us", "", null, undefined]) assert.equal(browserVoiceHint(id), null);
  for (const v of BROWSER_VOICES) assert.ok(v.id.length <= 60, "fits the voice_id limit in the avatar API");
});

test("the built-in voice follows the teacher's voice and speed settings", () => {
  const g = globalThis as Record<string, unknown>;
  g.window = { speechSynthesis: { getVoices: () => [{ name: "Samantha", lang: "en-US" }, { name: "Daniel", lang: "en-GB" }] } };
  g.SpeechSynthesisUtterance = class { rate = 1; voice = null; lang = ""; constructor(public text: string) {} };
  try {
    const u = browserUtterance("Hello", "male", 0.8);
    assert.equal(u.rate, 0.8);
    assert.equal(u.voice?.name, "Daniel");
    assert.equal(browserUtterance("Hello", "female", 1.2).voice?.name, "Samantha");
  } finally { delete g.window; delete g.SpeechSynthesisUtterance; }
});
