// The browser's built-in voices (free): used when a teacher picks one for their AI Teacher, and as
// the fallback whenever the ElevenLabs voice can't be used.

export type VoiceHint = "female" | "male";

/** Built-in voices a teacher can pick. Saved in avatar_configs.voice_id like an ElevenLabs voice ID. */
export const BROWSER_VOICES: { id: string; hint: VoiceHint; label: string }[] = [
  { id: "browser:female", hint: "female", label: "Built-in voice (female)" },
  { id: "browser:male", hint: "male", label: "Built-in voice (male)" },
];
export const DEFAULT_BROWSER_VOICE = BROWSER_VOICES[0].id;

/** Which built-in voice a saved voice ID means, or null when it's an ElevenLabs voice. */
export function browserVoiceHint(voiceId: string | null | undefined): VoiceHint | null {
  return BROWSER_VOICES.find((v) => v.id === voiceId)?.hint ?? null;
}

// Natural-sounding English voices by kind, best first (names differ by device and browser)
const VOICES_BY_HINT = {
  female: ["Samantha", "Google US English", "Microsoft Aria", "Microsoft Jenny", "Karen", "Moira", "Google UK English Female"],
  male: ["Daniel", "Alex", "Microsoft Guy", "Microsoft Davis", "Google UK English Male", "Fred"],
} as const;

export function pickVoice(hint?: VoiceHint | null): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("en"));
  const preferred = hint ? [...VOICES_BY_HINT[hint], ...VOICES_BY_HINT[hint === "male" ? "female" : "male"]] : VOICES_BY_HINT.female;
  return preferred.map((n) => voices.find((v) => v.name.includes(n))).find(Boolean)
    ?? voices.find((v) => v.lang === "en-US") ?? voices[0] ?? null;
}

/** An utterance in the chosen built-in voice, at the teacher's speaking speed. */
export function browserUtterance(text: string, hint: VoiceHint | null, speed: number): SpeechSynthesisUtterance {
  const u = new SpeechSynthesisUtterance(text);
  const voice = pickVoice(hint);
  if (voice) u.voice = voice;
  u.lang = voice?.lang ?? "en-US";
  u.rate = speed;
  return u;
}
