import { Suspense } from "react";
import HomeworkHelper from "@/components/homework/homework-helper";

export default function HomeworkPage() {
  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="text-3xl sm:text-[2.5rem] sm:leading-[1.1] font-semibold font-headline tracking-[-0.025em]">
          Homework Help
        </h1>
        <p className="text-muted-foreground mt-1">
          Stuck on a problem? Describe it below to get helpful hints.
        </p>
      </header>
      <Suspense>
        <HomeworkHelper />
      </Suspense>
    </div>
  );
}
