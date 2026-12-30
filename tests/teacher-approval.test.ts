import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { SupabaseClient } from "@supabase/supabase-js";
import { approvalMessage, approvalStatus, approveBySchoolEmail, isAppAdmin, readApprovalRequest } from "../src/lib/teacher-approval";
import { domainToTrust, provenEmail, schoolDomainFor } from "../src/lib/school-email";

/** A pretend database whose one lookup gives this answer. */
const db = (answer: { data: unknown; error: unknown }) => {
  const q = { select: () => q, eq: () => q, maybeSingle: async () => answer };
  return { from: () => q } as unknown as SupabaseClient;
};
const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("only an approved teacher may make a class", async () => {
  assert.equal(await approvalStatus(db({ data: null, error: null }), "t"), "none");
  for (const s of ["pending", "declined", "approved"] as const)
    assert.equal(await approvalStatus(db({ data: { status: s }, error: null }), "t"), s);
  assert.equal(approvalMessage("approved"), null);
  for (const s of ["none", "pending", "declined"] as const) assert.ok(approvalMessage(s));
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

test("the server checks approval before making a class, and ownership before every decision", () => {
  const classes = src("src/app/api/classes/route.ts");
  assert.ok(classes.indexOf("await approveBySchoolEmail(") > 0 && classes.indexOf("await approveBySchoolEmail(") < classes.indexOf(".insert("));
  assert.equal(src("src/app/api/teacher-approval/requests/route.ts").match(/await requireAdmin\(req\)/g)?.length, 3);
  // Joining a class needs an approved teacher too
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
  // The list stays on the server
  assert.doesNotMatch(src("src/components/dashboard/teacher-approval-card.tsx") + src("src/app/(app)/teacher-approvals/page.tsx"), /school-(email|domains)/);
});
