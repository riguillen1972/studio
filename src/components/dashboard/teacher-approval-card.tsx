"use client";

import { useState } from "react";
import { Clock, Loader2, School } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { questFetch } from "@/components/quest/quest-api";

export type TeacherStatus = "none" | "pending" | "approved" | "declined";

/** Shown to a new teacher in place of "Create New Class" until their account is approved. */
export function TeacherApprovalCard({ status, onStatus }: { status: TeacherStatus; onStatus: (s: TeacherStatus) => void }) {
  const [school, setSchool] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (status === "approved") return null;

  if (status !== "none") {
    const waiting = status === "pending";
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {waiting && <Clock className="h-5 w-5 text-primary" />}
            {waiting ? "One more step to confirm you're a teacher" : "We couldn't confirm your teacher account"}
          </CardTitle>
          <CardDescription>
            {waiting
              ? <>We have your details. Now write to <a className="text-primary hover:underline" href="mailto:studychalk@icloud.com">studychalk@icloud.com</a> from your school email so we can confirm it&apos;s you. Or sign out and sign in with your school Google account, which can approve you right away.</>
              : <>If this is a mistake, write to <a className="text-primary hover:underline" href="mailto:studychalk@icloud.com">studychalk@icloud.com</a> from your school email.</>}
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      const r = await questFetch<{ status: TeacherStatus }>("/api/teacher-approval", {
        method: "POST",
        body: JSON.stringify({ school_name: school, school_email: email, message }),
      });
      onStatus(r.status);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't send your request.");
    } finally {
      setSending(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><School className="h-5 w-5 text-primary" /> Confirm you&apos;re a teacher</CardTitle>
        <CardDescription>
          To keep students safe, only confirmed teachers can make a class. The quickest way is to sign out, then sign in with Google
          using your school account. Most US public school addresses are approved right away. If that doesn&apos;t work, tell us where you teach.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={send} className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="approval-school">School name</Label>
            <Input id="approval-school" value={school} onChange={(e) => setSchool(e.target.value)} maxLength={150} required />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="approval-email">School email (optional)</Label>
            <Input id="approval-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={200} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="approval-message">What do you teach? (optional)</Label>
            <Textarea id="approval-message" value={message} onChange={(e) => setMessage(e.target.value)} maxLength={500}
              placeholder="For example: 6th grade math. You can add a link to your school's staff page." />
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={sending || school.trim().length < 2}>
            {sending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Send my details
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
