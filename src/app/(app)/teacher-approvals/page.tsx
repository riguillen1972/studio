"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { questFetch } from "@/components/quest/quest-api";

interface TeacherRequest {
  teacher_id: string;
  status: "pending" | "approved" | "declined";
  method: "school_email" | "owner" | "coworker" | null;
  email_domain: string | null;
  school_name: string | null;
  school_email: string | null;
  message: string | null;
  requested_at: string;
  name: string | null;
  email: string | null;
  email_proven: boolean;
  /** The school domain the owner may trust from now on, if this email can be used for that. */
  can_trust: string | null;
}

/** For the app's owner: approve or decline people who signed up as teachers. */
export default function TeacherApprovalsPage() {
  const [requests, setRequests] = useState<TeacherRequest[] | null>(null);
  const [domains, setDomains] = useState<string[]>([]);
  const [trust, setTrust] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);

  const load = useCallback(() =>
    questFetch<{ requests: TeacherRequest[]; domains: string[] }>("/api/teacher-approval/requests")
      .then((r) => { setRequests(r.requests); setDomains(r.domains); setError(null); })
      .catch((e) => setError(e instanceof Error ? e.message : "Couldn't load the requests.")), []);
  useEffect(() => { load(); }, [load]);

  const decide = async (r: TeacherRequest, decision: "approved" | "declined") => {
    const id = r.teacher_id;
    if (r.status === "approved" && !window.confirm(
      `Remove approval for ${r.name ?? "this teacher"}? No new students can join their class. Students already in it stay, and the teacher can still see their work.`)) return;
    setSaving(id);
    setError(null);
    try {
      await questFetch("/api/teacher-approval/requests", {
        method: "PATCH",
        body: JSON.stringify({ teacher_id: id, decision, trust_domain: decision === "approved" && !!r.can_trust && !!trust[id] }),
      });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save that.");
    } finally {
      setSaving(null);
    }
  };

  const stopTrusting = async (domain: string) => {
    setSaving(domain);
    setError(null);
    try {
      await questFetch(`/api/teacher-approval/requests?domain=${encodeURIComponent(domain)}`, { method: "DELETE" });
      setDomains((ds) => ds.filter((d) => d !== domain));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save that.");
    } finally {
      setSaving(null);
    }
  };

  const waiting = requests?.filter((r) => r.status === "pending") ?? [];
  const decided = requests?.filter((r) => r.status !== "pending") ?? [];

  const card = (r: TeacherRequest) => (
    <Card key={r.teacher_id}>
      <CardContent className="flex flex-wrap items-start justify-between gap-4 pt-6">
        <div className="min-w-0 space-y-1 text-sm">
          <p className="text-base font-semibold">{r.name ?? "No name given"}</p>
          {r.school_name && <p>{r.school_name}</p>}
          <p className="break-all text-muted-foreground">
            Signs in with {r.email ?? "an unknown email"} ({r.email_proven ? "they proved it's theirs" : "not checked"})
          </p>
          {r.school_email && <p className="break-all text-muted-foreground">School email they typed: {r.school_email} (not checked)</p>}
          {r.message && <p className="whitespace-pre-wrap break-words pt-1">{r.message}</p>}
          {r.status === "approved" && r.method === "school_email" && (
            <p className="text-muted-foreground">Approved automatically by school email (@{r.email_domain})</p>
          )}
          {r.status === "approved" && r.method === "coworker" && (
            <p className="text-muted-foreground">Confirmed by another teacher&apos;s invite</p>
          )}
          {r.status !== "approved" && r.can_trust && !domains.includes(r.can_trust) && (
            <label className="flex items-start gap-2 pt-1">
              <Checkbox className="mt-0.5" checked={!!trust[r.teacher_id]}
                onCheckedChange={(on) => setTrust((t) => ({ ...t, [r.teacher_id]: on === true }))} />
              <span>From now on, also approve other teachers with an @{r.can_trust} email. Only do this if students there use a different address.</span>
            </label>
          )}
          <p className="text-xs text-muted-foreground">Asked {new Date(r.requested_at).toLocaleDateString()}</p>
        </div>
        <div className="flex items-center gap-2">
          {r.status !== "pending" && <Badge variant="secondary">{r.status === "approved" ? "Approved" : "Declined"}</Badge>}
          {r.status === "pending" && (
            <Button variant="outline" size="sm" disabled={saving !== null} onClick={() => decide(r, "declined")}>Decline</Button>
          )}
          {r.status === "approved" && (
            <Button variant="outline" size="sm" disabled={saving !== null} onClick={() => decide(r, "declined")}>Remove approval</Button>
          )}
          {r.status !== "approved" && (
            <Button size="sm" disabled={saving !== null} onClick={() => decide(r, "approved")}>
              {saving === r.teacher_id && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Approve
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold font-headline tracking-tight">Teacher Approvals</h1>
        <p className="text-muted-foreground">
          An approved teacher can make a class code, and their class code lets children under 13 sign up. Teachers who sign in with
          a school email we recognize are approved automatically. Before you approve anyone else, look them up on their school&apos;s
          website, or write to them at the school&apos;s own email address.
        </p>
      </div>
      {error && <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
      {!requests && !error && <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />}
      {requests && (
        <>
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Waiting for you ({waiting.length})</h2>
            {waiting.length ? waiting.map(card) : <p className="text-sm text-muted-foreground">No one is waiting.</p>}
          </section>
          {decided.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold">Already decided</h2>
              {decided.map(card)}
            </section>
          )}
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">School emails approved automatically</h2>
            <p className="text-sm text-muted-foreground">
              US public school districts on the Department of Education&apos;s list, addresses ending in k12 and a state, like @oak.k12.tx.us,
              any school Claude found in an independent school directory, and any you add when you approve a teacher. Addresses that look like a student&apos;s always wait for you.
            </p>
            {domains.map((d) => (
              <div key={d} className="flex items-center justify-between gap-3 rounded-xl border px-4 py-2 text-sm">
                <span className="break-all">@{d}</span>
                <Button variant="ghost" size="sm" disabled={saving !== null} onClick={() => stopTrusting(d)}>Remove</Button>
              </div>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
