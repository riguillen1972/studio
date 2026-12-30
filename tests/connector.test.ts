import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { fingerprint, keyFrom, makeKey, ownerOfKey } from "../src/lib/connector/key";
import { answer } from "../src/lib/connector/rpc";

type Row = Record<string, unknown>;
const OWNER = "00000000-0000-4000-8000-000000000001", ANA = "00000000-0000-4000-8000-000000000002";
const KID = "00000000-0000-4000-8000-000000000003", EX = "00000000-0000-4000-8000-000000000004";

function world() {
  const now = new Date().toISOString();
  const tables: Record<string, Row[]> = {
    app_admins: [{ user_id: OWNER }], connector_keys: [], classes: [{ id: "c" }], enrollments: [{ id: "e", student_id: KID }],
    quest_attempts: [{ created_at: now }], ela_results: [], teacher_approvals: [],
    profiles: [
      { id: ANA, role: "teacher", display_name: "Ana Ruiz", created_at: now, grade_level: null, career_field: null, billing_plan: null },
      { id: EX, role: "teacher", display_name: "Former Student", created_at: now, grade_level: "8", career_field: null, billing_plan: null },
      { id: KID, role: "k12", display_name: "SECRETKID", email: "secretkid@example.com", created_at: now, grade_level: "6", billing_plan: "pro" },
    ],
  };
  const emails: Record<string, string> = { [ANA]: "ana@oak.org", [EX]: "ex@gmail.com", [KID]: "secretkid@example.com", [OWNER]: "owner@example.com" };
  const from = (name: string) => {
    let rows = tables[name], change: Row | null = null;
    const done = () => { if (change) rows.forEach((r) => Object.assign(r, change)); return { data: rows, count: rows.length, error: null }; };
    const q = {
      select: () => q, order: () => q, limit: () => q,
      eq: (k: string, v: unknown) => { rows = rows.filter((r) => r[k] === v); return q; },
      gte: (k: string, v: string) => { rows = rows.filter((r) => String(r[k] ?? "") >= v); return q; },
      not: (k: string) => { rows = rows.filter((r) => r[k] != null); return q; },
      update: (v: Row) => { change = v; return q; },
      upsert: async (v: Row) => { const old = tables[name].find((r) => r.teacher_id === v.teacher_id); if (old) Object.assign(old, v); else tables[name].push(v); return { error: null }; },
      maybeSingle: async () => ({ data: done().data[0] ?? null, error: null }),
      then: (ok: (v: unknown) => unknown) => Promise.resolve(done()).then(ok),
    };
    return q;
  };
  const db = { from, auth: { admin: { getUserById: async (id: string) => ({ data: { user: emails[id] ? { id, email: emails[id], identities: [], user_metadata: {} } : null } }) } } };
  return { tables, db: db as unknown as SupabaseClient };
}
const call = async (db: SupabaseClient, name: string, args: object = {}) => {
  const r = await answer(db, OWNER, { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }) as { result: { content: { text: string }[]; isError: boolean } };
  return { text: r.result.content[0].text, isError: r.result.isError };
};

test("only the owner's key opens the connector", async () => {
  const { db, tables } = world();
  const key = makeKey();
  tables.connector_keys.push({ user_id: OWNER, key_hash: fingerprint(key) });
  assert.equal(keyFrom(new Headers({ "x-api-key": key })), key);
  assert.equal(keyFrom(new Headers({ authorization: `Bearer ${key}` })), key);
  for (const h of [{}, { "x-api-key": "" }, { "x-api-key": "sc_short" }, { authorization: "Bearer eyJhbGciOi" }]) assert.equal(keyFrom(new Headers(h as Record<string, string>)), null);
  assert.equal(await ownerOfKey(db, key), OWNER);
  assert.equal(await ownerOfKey(db, makeKey()), null);
  assert.equal(await ownerOfKey(db, null), null);
  assert.ok(!JSON.stringify(tables.connector_keys).includes(key), "the key itself is never stored");
  tables.app_admins.length = 0;
  assert.equal(await ownerOfKey(db, key), null, "no longer an owner");
});

test("students only ever appear as totals", async () => {
  const { db } = world();
  const all = (await Promise.all([call(db, "studychalk_overview"), call(db, "list_unconfirmed_teachers"), call(db, "find_teacher", { sign_in_email: "secretkid@example.com" }),
    call(db, "confirm_teacher", { teacher_id: KID, sign_in_email: "secretkid@example.com" })])).map((r) => r.text);
  assert.doesNotMatch(all.join("\n"), /SECRETKID|secretkid/);
  assert.equal(JSON.parse(all[0]).accounts.k12_students, 1);
  assert.equal(JSON.parse(all[1]).total, 2);
});

test("confirming needs the right teacher, and never works for a student", async () => {
  const { db, tables } = world();
  assert.ok((await call(db, "confirm_teacher", { teacher_id: ANA, sign_in_email: "ex@gmail.com" })).isError);
  assert.ok((await call(db, "confirm_teacher", { teacher_id: ANA })).isError);
  assert.ok((await call(db, "confirm_teacher", { teacher_id: KID, sign_in_email: "secretkid@example.com" })).isError);
  assert.ok((await call(db, "confirm_teacher", { teacher_id: EX, sign_in_email: "ex@gmail.com" })).isError);
  assert.equal(tables.teacher_approvals.length, 0);
  assert.ok(!(await call(db, "confirm_teacher", { teacher_id: ANA, sign_in_email: "Ana@oak.org" })).isError);
  assert.deepEqual([tables.teacher_approvals[0].status, tables.teacher_approvals[0].decided_by], ["approved", OWNER]);
  await call(db, "remove_teacher_confirmation", { teacher_id: ANA, sign_in_email: "ana@oak.org" });
  assert.equal(tables.teacher_approvals[0].status, "declined");
});

test("a real connector client can connect, list the tools and use one", async () => {
  const { db } = world();
  const server = createServer(async (req, res) => {
    if (req.method !== "POST") return void res.writeHead(405).end();
    let body = ""; for await (const c of req) body += c;
    const reply = await answer(db, OWNER, JSON.parse(body));
    if (!reply) return void res.writeHead(202).end();
    res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(reply));
  }).listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  const client = new Client({ name: "test", version: "1" });
  try {
    await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${(server.address() as { port: number }).port}/`)));
    const { tools } = await client.listTools();
    assert.equal(tools.length, 5);
    for (const t of tools) assert.ok(typeof t.annotations?.readOnlyHint === "boolean" && typeof t.annotations.destructiveHint === "boolean", t.name);
    const r = await client.callTool({ name: "studychalk_overview", arguments: { days: 30 } }) as { content: { text: string }[] };
    assert.equal(JSON.parse(r.content[0].text).accounts.teachers, 2);
    assert.ok((await client.callTool({ name: "studychalk_overview", arguments: { days: 9999 } })).isError);
  } finally {
    await client.close(); server.closeAllConnections(); server.close();
  }
});

test("broken messages get an error, not a crash", async () => {
  const { db } = world();
  for (const m of [null, [], "x", { method: "ping" }]) assert.ok("error" in (await answer(db, OWNER, m))!);
  assert.equal(await answer(db, OWNER, { jsonrpc: "2.0", method: "notifications/initialized" }), null);
  assert.ok("error" in (await answer(db, OWNER, { jsonrpc: "2.0", id: 1, method: "nope" }))!);
});
