import { test } from "node:test";
import assert from "node:assert/strict";
import type { SupabaseClient } from "@supabase/supabase-js";
import { judge, mentions } from "../src/lib/school-lookup";
import { reviewSchool } from "../src/lib/school-review";

const yes = (page = "https://www.niche.com/k12/oak-hill/") => ({ type: "text", text: `The page lists the site.\n{"official_site_of_k12_school": true, "school": "Oak Hill Academy", "directory_page": "${page}"}`, citations: null });
const fetched = (url: string, data: string) => ({ type: "web_fetch_tool_result", content: { type: "web_fetch_result", url, content: { source: { type: "text", data } } } });
const j = (blocks: object[], domain = "oakhillacademy.org") => judge(blocks as never, domain).isSchool;

test("an address only matches itself, never a lookalike", () => {
  for (const t of ["oakhill.org", "Website: www.oakhill.org", "https://oakhill.org/about", "(OakHill.org)", "Visit oakhill.org."]) assert.ok(mentions(t, "oakhill.org"), t);
  for (const t of ["oakhill.org.evil.com", "myoakhill.org", "my-oakhill.org", "oakhill.organic", "news.oakhill.org", "oakhillxorg", "info@oakhill.org", ""]) assert.ok(!mentions(t, "oakhill.org"), t);
});

test("Claude's yes counts only if a school directory page has the exact address", () => {
  const page = "https://www.niche.com/k12/oak-hill/";
  assert.ok(j([fetched(page, "Oak Hill Academy. Website: oakhillacademy.org"), yes()]));
  assert.ok(!j([yes()]), "no page opened");
  assert.ok(!j([fetched(page, "Website: oakhillacademy.org"), yes()], "oakhill-academy.com"), "lookalike");
  assert.ok(!j([fetched("https://oakhillacademy.org/", "Website: oakhillacademy.org"), yes()]), "the site itself");
  assert.ok(!j([fetched("https://niche.com.evil.com/x", "oakhillacademy.org"), yes()]), "fake directory");
  const quoted = (url: string) => ({ ...yes(), citations: [{ type: "web_search_result_location", url, cited_text: "Website oakhillacademy.org", title: null }] });
  assert.ok(j([quoted("https://www.greatschools.org/x")]));
  assert.ok(!j([quoted("https://blog.example.com/x")]));
});

test("a no, or an answer that can't be read, is a no", () => {
  const f = fetched("https://www.niche.com/x", "oakhillacademy.org");
  for (const text of ['{"official_site_of_k12_school": false}', '{"official_site_of_k12_school": "true"}', "Yes, it is a school.", "null", ""]) assert.ok(!j([f, { type: "text", text }]), text);
});

type Row = Record<string, unknown>;
function world(email: string, over: { verified?: boolean; role?: string; reviews?: Row[]; approvals?: Row[] } = {}) {
  const t: Record<string, Row[]> = { teacher_approvals: over.approvals ?? [], school_domains: [], school_reviews: over.reviews ?? [], enrollments: [], profiles: [{ id: "t" }] };
  const from = (name: string) => {
    let rows = t[name], change: Row | null = null;
    const done = () => { if (change) rows.forEach((r) => Object.assign(r, change)); return { data: rows, count: rows.length, error: null }; };
    const q = {
      select: () => q,
      eq: (k: string, v: unknown) => { rows = rows.filter((r) => r[k] === v); return q; },
      gte: (k: string, v: string) => { rows = rows.filter((r) => String(r[k]) >= v); return q; },
      update: (v: Row) => { change = v; return q; },
      insert: (v: Row) => { t[name].push(v); rows = [v]; return q; },
      upsert: async (v: Row, o: { onConflict: string }) => { if (!t[name].some((r) => r[o.onConflict] === v[o.onConflict])) t[name].push(v); return { error: null }; },
      maybeSingle: async () => ({ data: done().data[0] ?? null, error: null }),
      then: (ok: (v: unknown) => unknown) => Promise.resolve(done()).then(ok),
    };
    return q;
  };
  const user = { id: "t", email, user_metadata: { role: over.role ?? "teacher" }, identities: [{ provider: "google", identity_data: { email, email_verified: over.verified ?? true } }] };
  let looked = 0;
  const db = { from, auth: { admin: { getUserById: async () => ({ data: { user } }) } } } as unknown as SupabaseClient;
  const run = (isSchool: boolean | "down") => reviewSchool(db, "t", async () => { looked++; if (isSchool === "down") throw new Error("down"); return { isSchool, school: null, page: null }; });
  return { t, run, looked: () => looked };
}

test("a real school is confirmed with nobody approving it, and its other teachers are too", async () => {
  const w = world("ana@tiny-private.org");
  assert.deepEqual(await w.run(true), { status: "approved", outcome: "confirmed" });
  assert.equal(w.t.school_domains[0].domain, "tiny-private.org");
  assert.equal(w.t.teacher_approvals[0].method, "school_email");
});

test("a school that isn't found stays locked, and isn't paid for twice", async () => {
  const w = world("ana@tiny-private.org");
  assert.deepEqual(await w.run(false), { status: "none", outcome: "not_found" });
  assert.equal((await w.run(true)).outcome, "not_found");
  assert.equal(w.looked(), 1);
  assert.equal(w.t.school_domains.length, 0);
});

test("nothing is looked up without a proven address that could be a school's", async () => {
  for (const [email, over] of [["ana@gmail.com", {}], ["ana@college.edu", {}], ["ana@students.tiny.org", {}], ["ana2031@tiny.org", {}], ["ana@tiny.org", { verified: false }], ["ana@tiny.org", { role: "k12" }],
    ["ana@tiny.org", { approvals: [{ teacher_id: "t", status: "declined" }] }]] as const) {
    const w = world(email, over as never);
    assert.notEqual((await w.run(true)).status, "approved", email);
    assert.equal(w.looked(), 0, email);
  }
});

test("if Claude can't be reached nobody is confirmed, and it can be tried again", async () => {
  const w = world("ana@tiny.org");
  assert.deepEqual(await w.run("down"), { status: "none", outcome: "busy" });
  assert.equal((await w.run(true)).outcome, "busy", "not twice in a row");
  w.t.school_reviews[0].checked_at = new Date(Date.now() - 6 * 60_000).toISOString();
  assert.equal((await w.run(true)).outcome, "confirmed");
});

test("lookups stop at the daily limit", async () => {
  const now = new Date().toISOString();
  const w = world("ana@tiny.org", { reviews: Array.from({ length: 50 }, (_, i) => ({ domain: `s${i}.org`, status: "school", checked_at: now })) });
  assert.equal((await w.run(true)).outcome, "busy");
  assert.equal(w.looked(), 0);
});
