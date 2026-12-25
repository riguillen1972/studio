"use client";

// Apple-style movement, shared by the home page and the app (see "Movement" in DESIGN.md).
// People who turn on "Reduce motion" on their device get plain fades or no movement at all:
// MotionProvider covers framer-motion, useCalm covers scroll effects, globals.css covers CSS animation.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, MotionConfig, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";

/** Quick start, long soft landing. */
export const APPLE_EASE = [0.16, 1, 0.3, 1] as const;

export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user" transition={{ ease: APPLE_EASE, duration: 0.6 }}>{children}</MotionConfig>;
}

/** True when the person prefers less motion. Starts false so the server and browser draw the same page. */
function useCalm() {
  const reduced = useReducedMotion();
  const [calm, setCalm] = useState(false);
  useEffect(() => setCalm(!!reduced), [reduced]);
  return calm;
}

/** A headline whose words rise into place one after another. */
export function RiseWords({ text, delay = 0 }: { text: string; delay?: number }) {
  return (
    <>
      {text.split(" ").map((w, i) => (
        <span key={i}>
          <motion.span className="inline-block" initial={{ opacity: 0, y: "0.5em" }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: delay + i * 0.09, ease: APPLE_EASE }}>{w}</motion.span>{" "}
        </span>
      ))}
    </>
  );
}

/** Grows to full size as it scrolls up into view. */
export function ScrollGrow({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const calm = useCalm();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.88, 1]);
  return <motion.div ref={ref} style={{ scale: calm ? 1 : scale }} className={className}>{children}</motion.div>;
}

/** A dark tile that starts as a rounded card and opens to the full width of the page. */
export function ScrollOpen({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const calm = useCalm();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 0.35"] });
  const clipPath = useTransform(scrollYProgress, [0, 1], ["inset(0% 8% 0% 8% round 36px)", "inset(0% 0% 0% 0% round 0px)"]);
  return <motion.div ref={ref} style={{ clipPath: calm ? "none" : clipPath }} className={className}>{children}</motion.div>;
}

function LitWord({ word, progress, from, to, calm }: { word: string; progress: MotionValue<number>; from: number; to: number; calm: boolean }) {
  const opacity = useTransform(progress, [from, to], [0.18, 1]);
  return <motion.span style={{ opacity: calm ? 1 : opacity }}>{word}</motion.span>;
}

/** A big sentence that holds still while its words light up with the scroll. */
export function ScrollLitText({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const calm = useCalm();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const words = text.split(" ");
  return (
    <div ref={ref} className="relative h-[190vh] motion-reduce:h-auto">
      <div className="sticky top-[52px] flex h-[calc(100svh-52px)] items-center justify-center motion-reduce:static motion-reduce:h-auto motion-reduce:py-20">
        <p className={className}>
          {words.map((w, i) => {
            const from = 0.05 + (i / words.length) * 0.75;
            return <span key={i}><LitWord word={w} progress={scrollYProgress} from={from} to={from + 0.08} calm={calm} />{" "}</span>;
          })}
        </p>
      </div>
    </div>
  );
}

/** The highlight inside a switch. It slides to the chosen option; use one `id` per switch. */
export function SlidingPill({ id, className }: { id: string; className: string }) {
  return <motion.span layoutId={id} aria-hidden="true" transition={{ type: "spring", stiffness: 480, damping: 38 }} className={`absolute inset-0 rounded-full ${className}`} />;
}

/** Three dots, like someone typing a message. */
export function TypingDots({ label = "Thinking" }: { label?: string }) {
  return (
    <span role="status" aria-label={label} className="flex h-6 items-center gap-1">
      {[0, 1, 2].map((i) => <span key={i} className="typing-dot h-2 w-2 rounded-full bg-muted-foreground" style={{ animationDelay: `${i * 0.16}s` }} />)}
    </span>
  );
}

const pop = (delay: number) => ({
  initial: { opacity: 0, y: 14, scale: 0.92 },
  whileInView: { opacity: 1, y: 0, scale: 1 },
  viewport: { once: true },
  transition: { type: "spring" as const, stiffness: 320, damping: 26, delay },
});

/** The sample tutor chat on the home page: messages arrive one at a time. Space is kept for them, so nothing jumps. */
export function ChatDemo() {
  const mine = "ml-auto w-fit max-w-[80%] origin-bottom-right rounded-xl rounded-br-sm bg-[#0066cc] px-4 py-2.5 text-white";
  return (
    <div className="space-y-4 text-[17px] leading-[1.47]">
      <motion.div {...pop(0.7)} className={mine}>Why do plants need sunlight?</motion.div>
      <div className="relative">
        <motion.div aria-hidden="true" className="absolute left-0 top-0 rounded-xl rounded-bl-sm bg-muted px-4 py-2.5"
          initial={{ opacity: 0 }} whileInView={{ opacity: [0, 1, 1, 0] }} viewport={{ once: true }} transition={{ delay: 1.3, duration: 1.3, times: [0, 0.15, 0.85, 1] }}>
          <TypingDots />
        </motion.div>
        <motion.div {...pop(2.6)} className="w-fit max-w-[85%] origin-bottom-left rounded-xl rounded-bl-sm bg-muted px-4 py-2.5">
          Great question! Plants use sunlight to make their own food in a process called <b>photosynthesis</b>. What do you think the plant does with the food it makes?
        </motion.div>
      </div>
      <motion.div {...pop(4)} className={mine}>It uses it to grow?</motion.div>
    </div>
  );
}
