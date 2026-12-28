"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useAppState } from "@/components/app-state-provider";
import { TextbookLock, useTextbookPlan } from "@/components/textbook/textbook-lock";
import { questFetch } from "@/components/quest/quest-api";
import { ClassElaWork, type StudentEla, type WritingPiece } from "@/components/ela/class-work";
import { ELA_OPEN_TO_STUDENTS } from "@/lib/ela/access";

/** For teachers: each class's ELA scores, writing and words. */
export default function ElaClassPage() {
  const { role } = useAppState();
  const hasPlan = useTextbookPlan();
  const [classes, setClasses] = useState<{ id: string; name: string }[] | null>(null);
  const [classId, setClassId] = useState<string | null>(null);
  const [students, setStudents] = useState<StudentEla[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (role !== "teacher" || !hasPlan) return;
    questFetch<{ data?: { id: string; name: string }[] }>("/api/classes")
      .then((r) => { setClasses(r.data ?? []); setClassId(r.data?.[0]?.id ?? null); })
      .catch((e) => setError(e instanceof Error ? e.message : "Couldn't load your classes."));
  }, [role, hasPlan]);
  useEffect(() => {
    if (!classId) return;
    let current = true;
    setStudents(null);
    setError(null);
    questFetch<{ students: StudentEla[] }>(`/api/ela/class/${classId}`)
      .then((r) => { if (current) setStudents(r.students); })
      .catch((e) => { if (current) setError(e instanceof Error ? e.message : "Couldn't load your students' work."); });
    return () => { current = false; };
  }, [classId]);

  if (role && role !== "teacher") return <p className="text-muted-foreground">This page is for teachers.</p>;
  if (!hasPlan) return <TextbookLock book="ELA Lessons" />;
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href="/ela" className="inline-flex items-center gap-1 text-sm text-primary hover:underline"><ArrowLeft className="h-4 w-4" /> All ELA lessons</Link>
      <h1 className="text-3xl font-semibold font-headline tracking-[-0.025em] sm:text-[2.5rem] sm:leading-[1.1]">Student work</h1>
      {!ELA_OPEN_TO_STUDENTS && <p className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm">ELA isn&apos;t open to students yet, so there&apos;s no work to show. Scores and writing will appear here once it is.</p>}
      {classes && classes.length > 1 && (
        <select value={classId ?? ""} onChange={(e) => setClassId(e.target.value)} aria-label="Class" className="rounded-xl border border-input bg-background px-3 py-2">
          {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      )}
      {classes?.length === 0 && <p className="text-muted-foreground">Make a class first, then your students&apos; ELA work will show here.</p>}
      {error && <p className="text-destructive">{error}</p>}
      {!error && (classes === null || (classId && !students)) && <div className="flex h-32 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin" /></div>}
      {students && !error && <ClassElaWork key={classId} students={students}
        loadWriting={async (student, skill) => (await questFetch<{ writing: WritingPiece[] }>(`/api/ela/class/${classId}?student=${student}&skill=${encodeURIComponent(skill)}`)).writing} />}
    </div>
  );
}
