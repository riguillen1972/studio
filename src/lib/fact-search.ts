// Answers that can look facts up. Claude Haiku 5.5 gets Claude's web search tool, so for fact
// questions (history, science, people, places) it checks reliable sources before answering
// instead of relying on memory, and the answer lists the pages it used.
// Server-only: called from the AI Tutor flow.

import Anthropic from "@anthropic-ai/sdk";

export const FACT_MODEL = "claude-haiku-5-5";
/** Most searches one answer may run (each costs about 1 cent). */
const MAX_SEARCHES = 3;
/** A server-tool turn can pause; it's resumed at most this many times. */
const MAX_CONTINUATIONS = 3;
const MAX_SOURCES = 5;

let client: Anthropic | null = null;
const getClient = () => (client ??= new Anthropic());

export const SEARCH_INSTRUCTIONS = `WEB SEARCH: You have a web_search tool.
- Use it for fact questions: history, science, people, places, events, dates, numbers, quotes, and anything that may have changed recently. Search before answering, and base specific details on what the results say, not on memory.
- Don't search for math problems, homework coaching, or basic ideas you're certain about.
- Prefer reliable sources: encyclopedias, museums, universities, government and science agencies, major news outlets. Ignore unreliable or inappropriate pages, and never send a student to an unsafe site.
- If the results disagree or don't answer the question, say so instead of guessing.
- Write the answer for the student in your own words. Don't paste long passages from the pages.`;

export interface Source { title: string; url: string }
export interface SourcedAnswer { text: string; sources: Source[]; totalTokens: number; searches: number }

/** Runs one request with web search and returns the answer text and the pages it cited. */
export async function answerWithSearch(opts: { system: string; prompt: string; maxTokens?: number }): Promise<SourcedAnswer> {
  const messages: Anthropic.MessageParam[] = [{ role: "user", content: opts.prompt }];
  let totalTokens = 0;
  let searches = 0;
  const content: Anthropic.ContentBlock[] = [];

  for (let i = 0; ; i++) {
    const response = await getClient().messages.create({
      model: FACT_MODEL,
      max_tokens: opts.maxTokens ?? 4000,
      output_config: { effort: "medium" },
      system: opts.system,
      tools: [{ type: "web_search_20250305", name: "web_search", max_uses: MAX_SEARCHES }],
      messages,
    });
    totalTokens += (response.usage.input_tokens ?? 0) + (response.usage.output_tokens ?? 0);
    searches += response.usage.server_tool_use?.web_search_requests ?? 0;
    content.push(...response.content);
    if (response.stop_reason === "refusal") throw new Error("The tutor couldn't answer that question.");
    // A long search turn can pause; send it back unchanged and the server carries on
    if (response.stop_reason !== "pause_turn" || i >= MAX_CONTINUATIONS) break;
    messages.push({ role: "assistant", content: response.content });
  }

  const text = content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim();

  // The pages the answer actually cites, first use first
  const sources: Source[] = [];
  for (const block of content) {
    if (block.type !== "text") continue;
    for (const c of block.citations ?? []) {
      if (c.type !== "web_search_result_location" || sources.some((s) => s.url === c.url)) continue;
      sources.push({ title: c.title || new URL(c.url).hostname, url: c.url });
    }
  }
  return { text, sources: sources.slice(0, MAX_SOURCES), totalTokens, searches };
}

/** The answer with its sources as a short markdown list at the end. */
export function withSourceList(answer: SourcedAnswer): string {
  if (!answer.sources.length) return answer.text;
  const list = answer.sources.map((s) => `- [${s.title.replace(/[[\]]/g, "")}](${s.url})`).join("\n");
  return `${answer.text}\n\n**Sources**\n${list}`;
}
