"use client";

import Link from "next/link";
import { Lock } from "lucide-react";
import { useAppState } from "@/components/app-state-provider";
import { Button } from "@/components/ui/button";
import { PLANS, TEACHER_MAX } from "@/lib/plans";
import { hasTextbookPlan } from "@/lib/textbook-plan";

/** Whether the signed-in user's plan includes the textbooks (true until the profile loads, so nothing flashes). */
export function useTextbookPlan(): boolean {
  const { role, tier, billingPlan } = useAppState();
  return !role || hasTextbookPlan({ role, tier, billingPlan });
}

/** Shown in place of a textbook page when the plan doesn't include it. */
export function TextbookLock({ book }: { book: "Math Textbook" | "ELA Lessons" }) {
  const { role } = useAppState();
  const isTeacher = role === "teacher";
  const plan = isTeacher ? "Teacher Max" : "Max";
  return (
    <div className="mx-auto max-w-xl space-y-4 rounded-xl border bg-card px-6 py-12 text-center">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10"><Lock className="h-6 w-6 text-primary" /></span>
      <h1 className="text-3xl font-semibold font-headline tracking-[-0.025em]">{book}</h1>
      <p className="text-muted-foreground">
        {isTeacher
          ? "The Math Textbook and ELA Lessons for grades 6–8, with teacher guides and answer keys, are included in Teacher Max."
          : `The ${book} for grades 6–8 ${book === "Math Textbook" ? "is" : "are"} included in the Max plan.`}
      </p>
      <Button asChild size="lg"><Link href="/profile#plans">Get {plan} ({(isTeacher ? TEACHER_MAX : PLANS.max).priceLabel}/month)</Link></Button>
    </div>
  );
}
