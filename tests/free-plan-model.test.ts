// Runs real AI features against a pretend Anthropic server on this computer, to check what is sent.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";

/* eslint-disable @typescript-eslint/no-explicit-any */
let server: Server;
let reply = "Hello";
const sent: any[] = [];

before(async () => {
  server = createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      sent.push(JSON.parse(body));
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ id: "msg_1", type: "message", role: "assistant", model: "claude-haiku-5-5", content: [{ type: "text", text: reply }], stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: 10, output_tokens: 5 } }));
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  process.env.ANTHROPIC_API_KEY = "test";
});
after(() => { server.closeAllConnections(); server.close(); });

const last = () => sent[sent.length - 1];

test("every plan runs on Claude, and only paid plans get web search", async () => {
  const { getModel, includesWebSearch } = await import("../src/ai/genkit");
  for (const m of [undefined, "gemma3", "free", "flash", "pro", "max", "haiku"] as const) assert.equal(getModel(m), "anthropic/claude-haiku-5-5");
  for (const m of [undefined, "gemma3", "free"] as const) assert.equal(includesWebSearch(m), false);
  assert.equal(includesWebSearch("haiku"), true);
});

test("the free tutor uses Claude with the safety rules and no paid web search", async () => {
  const { generateExplanation } = await import("../src/ai/flows/generate-explanation");
  reply = "Plants use **light**.";
  const free = await generateExplanation({ concept: "photosynthesis", model: "gemma3" } as any);
  assert.equal(free.explanation, "Plants use **light**.");
  assert.equal(free.totalTokens, 15);
  assert.match(last().model, /^claude-haiku-5-5/);
  assert.ok(!last().tools?.length);
  assert.match(JSON.stringify(last()), /STUDENT SAFETY[\s\S]*AGE-APPROPRIATE[\s\S]*BEING AN AI/);
  await generateExplanation({ concept: "photosynthesis", model: "haiku" } as any);
  assert.equal(last().tools[0].name, "web_search");
});

test("a quiz from a photo sends the photo as a picture, not as text", async () => {
  const { generateQuizFromScan } = await import("../src/ai/flows/generate-quiz-from-scan");
  const pixel = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
  reply = "{}";
  await generateQuizFromScan({ photoDataUri: `data:image/png;base64,${pixel}`, subject: "Science", gradeLevel: "6", numQuestions: 3, model: "gemma3" } as any).catch(() => {});
  const blocks = last().messages[0].content;
  assert.ok(blocks.some((b: any) => b.type === "image"));
  assert.ok(!blocks.some((b: any) => b.type === "text" && b.text.includes(pixel)));
});

test("mini-apps and the Web Tutor follow the shared safety rules", async () => {
  const { interactWithMiniApp } = await import("../src/ai/flows/interact-with-mini-app");
  reply = '{"appResponse": "Try step 1"}';
  const r = await interactWithMiniApp({ appDescription: "a quiz game", conversationHistory: [], userInput: "hi", model: "gemma3", allowLLM: false });
  assert.equal(r.appResponse, "Try step 1");
  assert.match(JSON.stringify(last()), /STUDENT SAFETY/);
  const { webTutor } = await import("../src/ai/flows/web-tutor") as any;
  reply = "It is about plants.";
  const w = await webTutor({ url: "https://example.com", pageContent: "Plants", question: "What is this about?", model: "gemma3" });
  assert.equal(w.answer, "It is about plants.");
  assert.match(JSON.stringify(last()), /STUDENT SAFETY/);
});
