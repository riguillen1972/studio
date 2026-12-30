"use client";

import { useEffect, useRef, useState } from "react";
import { Copy, Loader2, School, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { questFetch } from "@/components/quest/quest-api";
import { createClient } from "@/lib/supabase/client";

export type TeacherStatus = "none" | "pending" | "approved" | "declined";

const Mail = () => <a className="text-primary hover:underline" href="mailto:studychalk@icloud.com">studychalk@icloud.com</a>;

/** Shown to a teacher until they're confirmed. They can set up their class; only its code is locked. */
export function TeacherApprovalCard({ status, linkFailed, onStatus }: {
  status: TeacherStatus;
  /** They just came back from Google without connecting an account. */
  linkFailed?: boolean;
  onStatus: (s: TeacherStatus) => void;
}) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<"google" | "code" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [outcome, setOutcome] = useState<string | null>(null);

  // Check their school automatically, once each time the card appears
  const asked = useRef(false);
  const open = status === "none" || status === "pending";
  useEffect(() => {
    if (!open || asked.current) return;
    asked.current = true;
    setChecking(true);
    questFetch<{ status: TeacherStatus; outcome: string }>("/api/teacher-approval/review", { method: "POST" })
      .then((r) => { setOutcome(r.outcome); onStatus(r.status); })
      .catch(() => setOutcome("busy"))
      .finally(() => setChecking(false));
  }, [open, onStatus]);

  if (status === "approved") return null;
  if (status === "declined") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>We couldn&apos;t confirm your teacher account</CardTitle>
          <CardDescription>If this is a mistake, write to <Mail /> from your school email.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const connectGoogle = async () => {
    setBusy("google");
    setError(null);
    const { error } = await createClient().auth.linkIdentity({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent("/dashboard?school=google")}`,
        queryParams: { prompt: "select_account" },
      },
    });
    // On success the browser is already on its way to Google
    if (error) {
      setError("Couldn't open Google. You can sign out instead, then sign in with your school Google account.");
      setBusy(null);
    }
  };

  const redeemCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy("code");
    setError(null);
    try {
      const r = await questFetch<{ status: TeacherStatus }>("/api/teacher-approval/invites", { method: "PUT", body: JSON.stringify({ code }) });
      onStatus(r.status);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't check that code.");
    } finally {
      setBusy(null);
    }
  };

  const message = error ?? (checking ? null
    : outcome === "not_found" ? "We couldn't confirm that your email belongs to a K-12 school. Try another way below."
    : linkFailed && outcome === "no_school_email" ? "That Google account didn't work. It may be a personal or student account, or already have its own StudyChalk account. Try another way below."
    : linkFailed && outcome === "busy" ? "We couldn't finish checking your school just now. Come back to this page in a few minutes."
    : null);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><School className="h-5 w-5 text-primary" /> Unlock your class code</CardTitle>
        <CardDescription>
          You can set up your class now. To keep students safe, its code starts working once you confirm you&apos;re a teacher.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {checking && (
          <p role="status" className="flex items-center gap-2 rounded-xl bg-muted p-3 text-sm">
            <Loader2 className="h-4 w-4 animate-spin" /> Checking your school. This can take up to a minute.
          </p>
        )}
        {message && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{message}</p>}
        <div className="space-y-2">
          <Button onClick={connectGoogle} disabled={busy !== null}>
            {busy === "google" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Confirm with school Google account
          </Button>
          <p className="text-sm text-muted-foreground">
            We check your school automatically. Most teachers are confirmed right away. After this, you can also sign in with that Google account.
          </p>
        </div>
        <form onSubmit={redeemCode} className="space-y-2">
          <Label htmlFor="teacher-invite">Or enter a teacher code from a coworker</Label>
          <div className="flex max-w-sm gap-2">
            <Input id="teacher-invite" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={12}
              autoComplete="off" placeholder="ABCD-2345" className="font-mono" />
            <Button type="submit" variant="outline" disabled={busy !== null || code.trim().length < 8}>
              {busy === "code" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Unlock
            </Button>
          </div>
        </form>
        <p className="text-sm text-muted-foreground">Neither one works? Write to <Mail /> from your school email.</p>
      </CardContent>
    </Card>
  );
}

/** A confirmed teacher makes a one-time code that confirms a coworker. */
export function InviteTeacherCard() {
  const [invite, setInvite] = useState<{ code: string; expires_at: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const make = async () => {
    setBusy(true);
    setError(null);
    setCopied(false);
    try {
      setInvite(await questFetch<{ code: string; expires_at: string }>("/api/teacher-approval/invites", { method: "POST" }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't make an invite.");
    } finally {
      setBusy(false);
    }
  };

  const shown = invite && `${invite.code.slice(0, 4)}-${invite.code.slice(4)}`;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg"><UserPlus className="h-5 w-5 text-primary" /> Invite another teacher</CardTitle>
        <CardDescription>
          Give a teacher you work with a code to unlock their class. Never share it with a student: whoever uses it can have students of their own.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {shown && (
          <div className="space-y-1">
            <div className="flex max-w-sm items-center justify-between rounded-xl bg-muted p-3">
              <span className="font-mono font-medium">{shown}</span>
              <Button variant="ghost" size="sm" title="Copy teacher code"
                onClick={() => navigator.clipboard.writeText(shown).then(() => setCopied(true), () => setError("Couldn't copy. Select the code instead."))}>
                <Copy className="mr-1 h-4 w-4" /> {copied ? "Copied" : "Copy"}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">Works once, until {new Date(invite.expires_at).toLocaleDateString()}. They enter it on their dashboard.</p>
          </div>
        )}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button variant="outline" onClick={make} disabled={busy}>
          {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} {invite ? "Make another code" : "Make a teacher code"}
        </Button>
      </CardContent>
    </Card>
  );
}
