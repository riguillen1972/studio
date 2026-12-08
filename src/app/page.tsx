'use client';

import Link from 'next/link';
import { Bot, Sparkles, BookOpen, Brain, Zap, GraduationCap, Shield, ChevronRight, Check } from 'lucide-react';
import { motion } from 'framer-motion';
import { ThemeToggle } from '@/components/theme-toggle';
import { useAuth } from '@/lib/supabase/auth-provider';
import { PLANS, TEACHER_MAX, TEACHER_AVATAR_FEATURE, AI_TOOL_COUNT } from '@/lib/plans';

const fadeUp = { hidden: { opacity: 0, y: 24 }, visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.25, 0.1, 0.25, 1] as const } } };
const stagger = { visible: { transition: { staggerChildren: 0.1 } } };

const features = [
  { icon: Brain, title: 'AI Tutor & Research Mode', desc: 'Get instant explanations with conversational AI, or switch to Research Mode for direct, factual answers to research questions. Teachers can turn Research Mode off for their class.' },
  { icon: BookOpen, title: 'Homework Help', desc: 'Scan your homework or type a question — get step-by-step hints, never just answers.' },
  { icon: Zap, title: `${AI_TOOL_COUNT} AI Tools`, desc: 'Summarizer, quiz generator, flashcards, essay helper, and more — all powered by AI.' },
  { icon: GraduationCap, title: 'Career-Optimized', desc: 'AI tailored to your major or career path for the most relevant study experience.' },
  { icon: Shield, title: 'Teacher Dashboard', desc: 'Teachers can monitor students, set AI limits, and manage class codes in real time.' },
  { icon: Sparkles, title: 'Mini-App Generator', desc: 'Describe any learning tool and AI builds it for you instantly — interactive and shareable.' },
];

const plans = [
  { name: PLANS.free.name, price: PLANS.free.priceLabel, period: '/forever', desc: 'Get started with essential tools', features: ['Gemini 2.5 Flash-Lite model', PLANS.free.tokenSummary, 'AI Tutor & Homework Help', 'Quiz & Flashcard Generator', 'Ad-supported'], cta: 'Get Started Free', href: '/login?action=signup&plan=free', highlighted: false },
  { name: PLANS.pro.name, price: PLANS.pro.priceLabel, period: '/month', desc: 'Unlock premium AI models', badge: 'POPULAR', features: ['Claude Haiku 5.5', PLANS.pro.tokenSummary, `All ${AI_TOOL_COUNT} AI tools`, 'Ad-free experience'], cta: 'Start Pro Trial', href: '/login?action=signup&plan=pro', highlighted: true },
  { name: PLANS.max.name, price: PLANS.max.priceLabel, period: '/month', desc: 'Maximum power for serious students', note: `Teachers: ${TEACHER_MAX.priceLabel}/month, includes ${TEACHER_AVATAR_FEATURE}`, features: ['Claude Haiku 5.5', PLANS.max.tokenSummary, 'AI Mini-App Generator', 'Custom learning apps'], cta: 'Go Max', href: '/login?action=signup&plan=max', highlighted: false },
];

// Tile colors for the feature grid (icon tint only; tiles stay white)
const TILE_TINTS = ['text-[#0071e3]', 'text-[#bf4800]', 'text-[#1d8a4e]', 'text-[#8a3ffc]', 'text-[#d6336c]', 'text-[#0a84ff]'];

const GOOGLE_ICON = (
  <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
);

export default function LandingPage() {
  const { signInWithGoogle } = useAuth();
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Frosted navigation bar */}
      <nav className="glass sticky top-0 z-50 border-b border-border/50">
        <div className="mx-auto flex h-12 max-w-[1024px] items-center justify-between px-5">
          <Link href="/" className="flex items-center gap-2 text-[15px] font-semibold">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-foreground text-background"><Bot className="h-4 w-4" /></span>
            Study Buddy AI
          </Link>
          <div className="hidden items-center gap-8 text-xs text-foreground/80 md:flex">
            <a href="#features" className="transition-colors hover:text-foreground">Features</a>
            <a href="#pricing" className="transition-colors hover:text-foreground">Pricing</a>
            <Link href="/terms" className="transition-colors hover:text-foreground">Terms</Link>
            <Link href="/privacy" className="transition-colors hover:text-foreground">Privacy</Link>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/login" className="hidden text-xs text-foreground/80 transition-colors hover:text-foreground sm:inline">Sign in</Link>
            <Link href="/login?action=signup" className="rounded-full bg-primary px-3.5 py-1.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90">Get started</Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <motion.section className="bg-card px-6 pb-20 pt-16 text-center md:pb-28 md:pt-24" initial="hidden" animate="visible" variants={stagger}>
        <motion.p variants={fadeUp} className="mb-3 text-lg font-semibold text-muted-foreground md:text-xl">Study Buddy AI</motion.p>
        <motion.h1 variants={fadeUp} className="mx-auto max-w-4xl text-5xl font-bold leading-[1.05] tracking-[-0.03em] sm:text-6xl md:text-7xl lg:text-[5.25rem]">
          Learn smarter.<br />
          <span className="bg-gradient-to-r from-[#0071e3] via-[#7d4cdb] to-[#e0457b] bg-clip-text text-transparent">Not harder.</span>
        </motion.h1>
        <motion.p variants={fadeUp} className="mx-auto mt-6 max-w-2xl text-xl leading-snug text-muted-foreground md:text-2xl">
          An AI tutor, homework coach and study toolkit in one place. It gives hints, never just answers.
        </motion.p>
        <motion.div variants={fadeUp} className="mt-9 flex flex-wrap items-center justify-center gap-4">
          <Link href="/login?action=signup" className="rounded-full bg-primary px-7 py-3 text-[17px] font-medium text-primary-foreground transition-[opacity,transform] hover:opacity-90 active:scale-[0.97]">
            Get started free
          </Link>
          <button onClick={() => signInWithGoogle?.()} className="inline-flex items-center gap-2 rounded-full border border-primary px-6 py-3 text-[17px] font-medium text-primary transition-colors hover:bg-primary hover:text-primary-foreground">
            {GOOGLE_ICON} Sign up with Google
          </button>
        </motion.div>
        <motion.a variants={fadeUp} href="#features" className="mt-6 inline-flex items-center text-[17px] text-primary hover:underline">
          See what it can do <ChevronRight className="h-4 w-4" />
        </motion.a>

        {/* Product preview: a tutor conversation */}
        <motion.div variants={fadeUp} className="mx-auto mt-16 max-w-3xl">
          <div className="rounded-[2rem] bg-gradient-to-b from-[#e8e8ed] to-[#f5f5f7] p-3 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.25)] dark:from-[#2c2c2e] dark:to-[#1c1c1e]">
            <div className="rounded-[1.5rem] bg-card p-6 text-left md:p-8">
              <div className="mb-6 flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full bg-[#ff5f57]" /><span className="h-3 w-3 rounded-full bg-[#febc2e]" /><span className="h-3 w-3 rounded-full bg-[#28c840]" />
                <span className="ml-3 text-xs font-medium text-muted-foreground">AI Tutor</span>
              </div>
              <div className="space-y-4 text-[15px] leading-relaxed">
                <div className="ml-auto w-fit max-w-[80%] rounded-[1.25rem] rounded-br-md bg-primary px-4 py-2.5 text-primary-foreground">Why do plants need sunlight?</div>
                <div className="w-fit max-w-[85%] rounded-[1.25rem] rounded-bl-md bg-muted px-4 py-2.5">
                  Great question! Plants use sunlight to make their own food in a process called <b>photosynthesis</b>. What do you think the plant does with the food it makes?
                </div>
                <div className="ml-auto w-fit max-w-[80%] rounded-[1.25rem] rounded-br-md bg-primary px-4 py-2.5 text-primary-foreground">It uses it to grow?</div>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.section>

      {/* Features */}
      <section id="features" className="px-6 py-24 md:py-32">
        <motion.div className="mx-auto max-w-[1024px]" initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-100px' }} variants={stagger}>
          <motion.h2 variants={fadeUp} className="mb-12 text-4xl font-semibold tracking-[-0.025em] md:text-[3.5rem] md:leading-[1.07]">
            Get the highlights.
          </motion.h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f, i) => (
              <motion.div key={f.title} variants={fadeUp} className="group rounded-[1.75rem] bg-card p-8 shadow-[0_2px_12px_rgba(0,0,0,0.05)] transition-transform duration-500 hover:scale-[1.02] dark:shadow-none">
                <f.icon className={`mb-6 h-9 w-9 ${TILE_TINTS[i % TILE_TINTS.length]}`} strokeWidth={1.75} />
                <h3 className="mb-2 text-[21px] font-semibold leading-tight">{f.title}</h3>
                <p className="text-[15px] leading-relaxed text-muted-foreground">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="bg-card px-6 py-24 md:py-32">
        <motion.div className="mx-auto max-w-[1024px]" initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-100px' }} variants={stagger}>
          <motion.h2 variants={fadeUp} className="mb-3 text-center text-4xl font-semibold tracking-[-0.025em] md:text-[3.5rem] md:leading-[1.07]">Which plan is right for you?</motion.h2>
          <motion.p variants={fadeUp} className="mb-14 text-center text-xl text-muted-foreground">Start free. Upgrade when you need more.</motion.p>
          <div className="grid gap-5 md:grid-cols-3">
            {plans.map((plan) => (
              <motion.div key={plan.name} variants={fadeUp} className={`relative flex flex-col rounded-[1.75rem] p-8 ${plan.highlighted ? 'bg-background ring-2 ring-primary' : 'bg-background'}`}>
                {plan.badge && <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-1 text-[11px] font-semibold tracking-wide text-primary-foreground">Most popular</span>}
                <h3 className="text-2xl font-semibold">{plan.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{plan.desc}</p>
                <div className="mt-6 flex items-baseline gap-1">
                  <span className="text-5xl font-semibold tracking-[-0.03em]">{plan.price}</span>
                  <span className="text-sm text-muted-foreground">{plan.period}</span>
                </div>
                {plan.note && <p className="mt-2 text-xs text-muted-foreground">{plan.note}</p>}
                <ul className="mb-8 mt-6 flex-1 space-y-3">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-[15px]">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" strokeWidth={2.5} />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link href={plan.href} className={`block rounded-full py-3 text-center text-[15px] font-medium transition-[opacity,background-color,color] ${plan.highlighted ? 'bg-primary text-primary-foreground hover:opacity-90' : 'border border-primary text-primary hover:bg-primary hover:text-primary-foreground'}`}>
                  {plan.cta}
                </Link>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* Closing call to action */}
      <section className="px-6 py-24 text-center md:py-32">
        <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={stagger}>
          <motion.h2 variants={fadeUp} className="mx-auto max-w-3xl text-4xl font-semibold tracking-[-0.025em] md:text-[3.5rem] md:leading-[1.07]">Ready when you are.</motion.h2>
          <motion.p variants={fadeUp} className="mx-auto mb-9 mt-4 max-w-lg text-xl text-muted-foreground">Learn faster, study smarter and get more done.</motion.p>
          <motion.div variants={fadeUp}>
            <Link href="/login?action=signup" className="inline-flex rounded-full bg-primary px-8 py-3.5 text-[17px] font-medium text-primary-foreground transition-[opacity,transform] hover:opacity-90 active:scale-[0.97]">
              Start learning for free
            </Link>
          </motion.div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/60 px-6 py-8 text-xs text-muted-foreground">
        <div className="mx-auto flex max-w-[1024px] flex-col items-center justify-between gap-4 md:flex-row">
          <p>Copyright © {new Date().getFullYear()} Study Buddy AI. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <Link href="/terms" className="hover:text-foreground">Terms of Use</Link>
            <span className="h-3 w-px bg-border" />
            <Link href="/privacy" className="hover:text-foreground">Privacy Policy</Link>
            <span className="relative h-9 w-9 [&_button]:static"><ThemeToggle /></span>
          </div>
        </div>
      </footer>
    </div>
  );
}
