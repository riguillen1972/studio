/** Tells students they're talking to an AI. Shown under every chat box. */
export function AiNote({ name, className = "" }: { name?: string; className?: string }) {
  return (
    <p className={`text-xs text-muted-foreground ${className}`}>
      {name ? `${name} is an AI, not a real person.` : "You're chatting with an AI, not a person."} It can make mistakes, so check important facts. Don&apos;t share private details.
    </p>
  );
}
