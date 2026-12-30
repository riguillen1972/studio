// The small part of the Model Context Protocol the connector needs (Streamable HTTP, no sessions).

import type { SupabaseClient } from "@supabase/supabase-js";
import { TOOLS, ToolProblem } from "@/lib/connector/tools";

const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26"];

type Message = { jsonrpc?: unknown; id?: unknown; method?: unknown; params?: Record<string, unknown> };

/** The reply to one message, or null when none is due (a notification). */
export async function answer(db: SupabaseClient, ownerId: string, message: unknown): Promise<object | null> {
  const m = (message && typeof message === "object" && !Array.isArray(message) ? message : {}) as Message;
  const id = typeof m.id === "string" || typeof m.id === "number" ? m.id : null;
  const fail = (code: number, text: string) => ({ jsonrpc: "2.0", id, error: { code, message: text } });
  if (m.jsonrpc !== "2.0" || typeof m.method !== "string") return fail(-32600, "Invalid request");
  if (id === null) return null;
  const ok = (result: object) => ({ jsonrpc: "2.0", id, result });

  switch (m.method) {
    case "initialize": {
      const asked = String(m.params?.protocolVersion);
      return ok({
        protocolVersion: VERSIONS.includes(asked) ? asked : VERSIONS[0],
        capabilities: { tools: {} },
        serverInfo: { name: "studychalk", title: "StudyChalk", version: "1.0.0" },
        instructions: "Tools for the owner of StudyChalk, a study app for students and teachers. Student information is only available as totals. Ask the owner before confirming a teacher or removing a confirmation.",
      });
    }
    case "ping":
      return ok({});
    case "tools/list":
      return ok({ tools: TOOLS.map(({ run: _run, ...tool }) => tool) });
    case "tools/call": {
      const tool = TOOLS.find((t) => t.name === m.params?.name);
      if (!tool) return fail(-32602, "Unknown tool");
      const args = m.params?.arguments;
      const text = (t: string, isError = false) => ok({ content: [{ type: "text", text: t }], isError });
      try {
        return text(JSON.stringify(await tool.run(db, ownerId, args && typeof args === "object" ? args as Record<string, unknown> : {}), null, 1));
      } catch (e) {
        if (e instanceof ToolProblem) return text(e.message, true);
        console.error(`Connector tool ${tool.name} failed:`, e);
        return text("StudyChalk couldn't do that right now. Please try again.", true);
      }
    }
    default:
      return fail(-32601, "Method not found");
  }
}
