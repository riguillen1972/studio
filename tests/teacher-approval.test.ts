import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { SupabaseClient } from "@supabase/supabase-js";
import { approvalStatus, approveBySchoolEmail, isAppAdmin, readApprovalRequest } from "../src/lib/teacher-approval";
import { createInvite, mayInvite, readInviteCode, redeemInvite } from "../src/lib/teacher-invites";
import { domainToTrust, provenEmail, provenEmails, schoolDomainFor } from "../src/lib/school-email";

/** A pretend database whose one lookup gives this answer. */
const db = (answer: { data: unknown; error: unknown }) => {
  const q = { select: () => q, eq: () => q, maybeSingle: async () => answer };
  return { from: () => q } as unknown as SupabaseClient;
};
const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("a teacher's standing is read from the database", async () => {
  assert.equal(await approvalStatus(db({ data: null, error: null }), "t"), "none");
  for (const s of ["pending", "declined", "approved"] as const)
    assert.equal(await approvalStatus(db({ data: { status: s }, error: null }), "t"), s);
});

test("a database error never counts as approved, or as being an owner", async () => {
  const broken = db({ data: null, error: { message: "down" } });
  await assert.rejects(approvalStatus(broken, "t"));
  assert.equal(await isAppAdmin(broken, "t"), false);
  assert.equal(await isAppAdmin(db({ data: null, error: null }), "t"), false);
  assert.equal(await isAppAdmin(db({ data: { user_id: "t" }, error: null }), "t"), true);
});

test("the request form needs a school, and trims what was typed", () => {
  assert.ok("error" in readApprovalRequest(null));
  assert.ok("error" in readApprovalRequest({ school_name: "  " }));
  assert.ok("error" in readApprovalRequest({ school_name: "Oak Middle", school_email: "not an email" }));
  assert.deepEqual(readApprovalRequest({ school_name: " Oak Middle ", school_email: "", message: "x".repeat(900), status: "approved" }),
    { request: { school_name: "Oak Middle", school_email: null, message: "x".repeat(500) } });
});

test("students can only join a confirmed teacher's class, and ownership is checked before every decision", () => {
  assert.equal(src("src/app/api/teacher-approval/requests/route.ts").match(/await requireAdmin\(req\)/g)?.length, 3);
  // Anyone can set up a class, so every way in must check its teacher
  assert.match(src("supabase/migrations/20261230_teacher_approval.sql"), /JOIN public\.teacher_approvals a ON a\.teacher_id = c\.teacher_id AND a\.status = 'approved'/);
  assert.match(src("src/app/api/enroll/route.ts"), /approvalStatus\(supabase, target\.teacher_id\)\) !== "approved"/);
  assert.match(src("src/app/api/classes/validate/route.ts"), /=== "approved"/);
  // Asking again must never overwrite a decision
  assert.match(src("src/app/api/teacher-approval/route.ts"), /ignoreDuplicates: true/);
});

// ---------- Automatic approval by school email ----------

const login = (email: string, verified: boolean, identityEmail = email, role?: string) => ({
  id: "t", email, email_confirmed_at: "2026-12-30", user_metadata: { role },
  identities: [{ identity_data: { email: identityEmail, email_verified: verified } }],
}) as never;

test("an email only counts if the person proved it's theirs", () => {
  assert.equal(provenEmail(login("Ana@Oak.k12.tx.us", true)), "ana@oak.k12.tx.us");
  // Supabase marks every email confirmed while confirmation emails are off, so that isn't proof
  assert.equal(provenEmail(login("ana@oak.k12.tx.us", false)), null);
  // Proved one address, then changed to another
  assert.equal(provenEmail(login("ana@oak.k12.tx.us", true, "ana@gmail.com")), null);
  assert.equal(provenEmail(null), null);
});

test("school emails are recognized, and look-alikes and students are not", () => {
  assert.equal(schoolDomainFor("ana.ruiz@oak.k12.tx.us", []), "oak.k12.tx.us");
  assert.equal(schoolDomainFor("ana@oakisd.org", ["oakisd.org"]), "oakisd.org");
  for (const e of ["ana@oakisd.org", "ana@gmail.com", "ana@college.edu", "ana@oak.k12.tx.us.evil.com", "ana@fakek12.tx.us", "ana@k12.com"])
    assert.equal(schoolDomainFor(e, []), null, e);
  assert.equal(schoolDomainFor("ana@evil-oakisd.org", ["oakisd.org"]), null);
  for (const e of ["ana@students.oak.k12.tx.us", "ana@stu.oak.k12.tx.us", "ruiz.ana2031@oak.k12.tx.us", "28aruiz@oak.k12.tx.us", "ana.student@oak.k12.tx.us"])
    assert.equal(schoolDomainFor(e, []), null, e);
  assert.equal(schoolDomainFor("stuart.little@oak.k12.tx.us", []), "oak.k12.tx.us");
});

test("an owner can't trust public mail, colleges or student addresses", () => {
  assert.equal(domainToTrust("ana@oakisd.org"), "oakisd.org");
  for (const e of [null, "ana@gmail.com", "ana@hotmail.com", "ana@yahoo.co.uk", "ana@state.edu", "ana@students.oakisd.org"]) assert.equal(domainToTrust(e), null);
});

/** A pretend database that remembers one teacher's approval. */
function pretendDb({ user, status, enrolled = 0, trusted = [] as string[], grade = null as string | null }: { user: unknown; status?: string; enrolled?: number; trusted?: string[]; grade?: string | null }) {
  let row = status ? { status } : null;
  const db = {
    auth: { admin: { getUserById: async () => ({ data: { user } }) } },
    from: (table: string) => {
      if (table === "school_domains") return { select: async () => ({ data: trusted.map((domain) => ({ domain })), error: null }) };
      if (table === "enrollments") return { select: () => ({ eq: async () => ({ count: enrolled, error: null }) }) };
      if (table === "profiles") return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { grade_level: grade, career_field: null }, error: null }) }) }) };
      return {
        select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: row, error: null }) }) }),
        upsert: async (v: { status: string }) => { row ??= v; return { error: null }; },
        update: (v: { status: string }) => ({ eq: () => ({ eq: async (_: string, s: string) => { if (row?.status === s) row = v; return { error: null }; } }) }),
      };
    },
  };
  return db as unknown as SupabaseClient;
}

test("a proven school email approves a teacher; everyone else waits for an owner", async () => {
  const teacher = login("ana@oak.k12.tx.us", true);
  assert.equal(await approveBySchoolEmail(pretendDb({ user: teacher }), "t"), "approved");
  assert.equal(await approveBySchoolEmail(pretendDb({ user: teacher, status: "pending" }), "t"), "approved");
  assert.equal(await approveBySchoolEmail(pretendDb({ user: login("ana@oakisd.org", true), trusted: ["oakisd.org"] }), "t"), "approved");
  // An owner's "no" is final
  assert.equal(await approveBySchoolEmail(pretendDb({ user: teacher, status: "declined" }), "t"), "declined");
  // Not proven, not a school, or has been a student
  assert.equal(await approveBySchoolEmail(pretendDb({ user: login("ana@oak.k12.tx.us", false) }), "t"), "none");
  assert.equal(await approveBySchoolEmail(pretendDb({ user: login("ana@gmail.com", true), status: "pending" }), "t"), "pending");
  assert.equal(await approveBySchoolEmail(pretendDb({ user: teacher, enrolled: 1 }), "t"), "none");
  assert.equal(await approveBySchoolEmail(pretendDb({ user: teacher, grade: "8" }), "t"), "none");
  assert.equal(await approveBySchoolEmail(pretendDb({ user: login("ana@oak.k12.tx.us", true, undefined, "k12") }), "t"), "none");
});

test("the official district list approves real districts only", async () => {
  assert.equal(schoolDomainFor("ana.ruiz@houstonisd.org", []), "houstonisd.org");
  assert.equal(await approveBySchoolEmail(pretendDb({ user: login("ana.ruiz@houstonisd.org", true) }), "t"), "approved");
  assert.equal(await approveBySchoolEmail(pretendDb({ user: login("ana.ruiz@houstonisd.org", false) }), "t"), "none");
  for (const e of ["ana@houstonisd.org.evil.com", "ana@evilhoustonisd.org", "ana.ruiz2031@houstonisd.org", "ana@students.houstonisd.org"])
    assert.equal(schoolDomainFor(e, []), null, e);
  const listed: string[] = JSON.parse(src("src/lib/school-domains.json"));
  assert.ok(listed.length > 10_000);
  for (const d of listed) assert.match(d, /^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/);
  // Nothing anyone can get an address at
  for (const d of listed) assert.doesNotMatch(d, /\.(edu|gov)$|^(gmail|hotmail|outlook|yahoo|icloud|aol|facebook|sites\.google|k12)\.com$/);
  // Schools with mascot addresses count; internet companies and county governments in the same directory don't
  assert.equal(schoolDomainFor("ana@gblions.org", []), "gblions.org");
  for (const d of ["users.ameritech.net", "myweb.cableone.net", "scottcounty.net", "applitrack.com", "cherokee.org"]) assert.ok(!listed.includes(d), d);
  // The list stays on the server
  assert.doesNotMatch(src("src/components/dashboard/teacher-approval-card.tsx") + src("src/app/(app)/teacher-approvals/page.tsx"), /school-(email|domains)/);
});

// ---------- Connecting a school Google account, and coworker invites ----------

test("a connected Google account counts, but only if Google verified it", () => {
  const user = (provider: string, verified: boolean) => ({ email: "ana@gmail.com", identities: [
    { provider: "email", identity_data: { email: "ana@gmail.com", email_verified: false } },
    { provider, identity_data: { email: "Ana.Ruiz@houstonisd.org", email_verified: verified } },
  ] }) as never;
  assert.deepEqual(provenEmails(user("google", true)), ["ana.ruiz@houstonisd.org"]);
  assert.deepEqual(provenEmails(user("google", false)), []);
  assert.deepEqual(provenEmails(user("email", true)), []);
  assert.deepEqual(provenEmails(null), []);
});

test("teacher codes ignore spaces, dashes and small letters", () => {
  assert.equal(readInviteCode(" abcd-2345 "), "ABCD2345");
  for (const c of ["ABCD234", "ABCD23456", "ABCD-234O", "", null, 12345678]) assert.equal(readInviteCode(c), null);
});

type Row = Record<string, unknown>;
/** A tiny pretend database with real rows, for the few operations invites use. */
function rowsDb(tables: Record<string, Row[]>, roles: Record<string, string> = {}) {
  const from = (name: string) => {
    let rows = (tables[name] ??= []), change: Row | null = null, added: Row | null = null;
    const run = () => { if (change) rows.forEach((r) => Object.assign(r, change)); return { data: added ? [added] : rows, count: rows.length, error: null }; };
    const q = {
      select: () => q,
      eq: (k: string, v: unknown) => { rows = rows.filter((r) => r[k] === v); return q; },
      is: (k: string, v: unknown) => { rows = rows.filter((r) => (r[k] ?? null) === v); return q; },
      gt: (k: string, v: string) => { rows = rows.filter((r) => String(r[k]) > v); return q; },
      gte: (k: string, v: string) => { rows = rows.filter((r) => String(r[k]) >= v); return q; },
      update: (v: Row) => { change = v; return q; },
      insert: (v: Row) => { added = { created_at: new Date().toISOString(), expires_at: new Date(Date.now() + 1e9).toISOString(), ...v }; tables[name].push(added); return q; },
      upsert: async (v: Row) => { if (!tables[name].some((r) => r.teacher_id === v.teacher_id)) tables[name].push(v); return { error: null }; },
      maybeSingle: async () => ({ data: run().data[0] ?? null, error: null }),
      single: async () => ({ data: run().data[0] ?? null, error: null }),
      then: (ok: (v: unknown) => unknown) => Promise.resolve(run()).then(ok),
    };
    return q;
  };
  return { from, auth: { admin: { getUserById: async (id: string) => ({ data: { user: { id, user_metadata: { role: roles[id] ?? "teacher" } } } }) } } } as unknown as SupabaseClient;
}
const school = () => ({
  teacher_approvals: [{ teacher_id: "ana", status: "approved", method: "school_email" }] as Row[],
  teacher_invites: [] as Row[], enrollments: [] as Row[],
  profiles: ["bo", "cy", "kid"].map((id) => ({ id })) as Row[],
});

test("a coworker's code confirms one teacher, once, and doesn't spread", async () => {
  const t = school(), d = rowsDb(t, { kid: "k12" });
  const made = await createInvite(d, "ana");
  assert.ok("code" in made);
  // A student can't use it, and trying doesn't use it up
  assert.ok("error" in await redeemInvite(d, "kid", made.code));
  assert.deepEqual(await redeemInvite(d, "bo", made.code.toLowerCase()), { status: "approved" });
  assert.ok("error" in await redeemInvite(d, "cy", made.code), "used twice");
  assert.equal(await mayInvite(d, "bo"), false);
  assert.ok("error" in await createInvite(d, "bo"));
  assert.ok("error" in await createInvite(d, "cy"), "not confirmed");
});

test("old codes, and codes from a teacher who lost approval, don't work", async () => {
  const t = school(), d = rowsDb(t);
  t.teacher_invites.push({ code: "ABCD2345", created_by: "ana", expires_at: "2020-01-01T00:00:00Z" });
  assert.ok("error" in await redeemInvite(d, "bo", "ABCD2345"));
  t.teacher_invites[0].expires_at = "2999-01-01T00:00:00Z";
  t.teacher_approvals[0].status = "declined";
  assert.ok("error" in await redeemInvite(d, "bo", "ABCD2345"));
  t.teacher_approvals[0].status = "approved";
  t.teacher_approvals.push({ teacher_id: "bo", status: "declined" });
  assert.ok("error" in await redeemInvite(d, "bo", "ABCD2345"), "declined stays declined");
  assert.deepEqual(await redeemInvite(d, "cy", "ABCD2345"), { status: "approved" });
});

test("a teacher can make only 10 codes in 30 days", async () => {
  const d = rowsDb(school());
  for (let i = 0; i < 10; i++) assert.ok("code" in await createInvite(d, "ana"));
  assert.ok("error" in await createInvite(d, "ana"));
});
