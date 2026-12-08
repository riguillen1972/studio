import HomeworkScanner from "@/components/homework/homework-scanner";

export default function ScanPage() {
  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="text-3xl sm:text-[2.5rem] sm:leading-[1.1] font-semibold font-headline tracking-[-0.025em]">
          Scan Homework
        </h1>
        <p className="text-muted-foreground mt-1">
          Scan a homework problem and get step-by-step help. You do the last step yourself.
        </p>
      </header>
      <HomeworkScanner />
    </div>
  );
}
