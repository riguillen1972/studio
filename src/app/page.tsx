'use client';

import Link from 'next/link';
import { Sparkles, BookOpen, Brain, Zap, GraduationCap, Shield, Check } from 'lucide-react';
import { LogoMark } from '@/components/logo';
import { motion } from 'framer-motion';
import { APPLE_EASE, ChatDemo, RiseWords, ScrollGrow, ScrollLitText, ScrollOpen } from '@/components/apple-motion';
import { ThemeToggle } from '@/components/theme-toggle';
import { useAuth } from '@/lib/supabase/auth-provider';
import { PLANS, TEACHER_MAX, TEACHER_AVATAR_FEATURE, AI_TOOL_COUNT } from '@/lib/plans';

const fadeUp = { hidden: { opacity: 0, y: 24 }, visible: { opacity: 1, y: 0, transition: { duration: 0.9, ease: APPLE_EASE } } };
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
  { name: PLANS.free.name, price: PLANS.free.priceLabel, period: '/forever', desc: 'Get started with essential tools', features: ['Claude Haiku 5.5 AI', PLANS.free.tokenSummary, 'AI Tutor & Homework Help', 'Quiz & Flashcard Generator', 'Ad-supported'], cta: 'Get Started Free', href: '/login?action=signup&plan=free', highlighted: false },
  { name: PLANS.pro.name, price: PLANS.pro.priceLabel, period: '/month', desc: 'More AI and every tool', badge: 'POPULAR', features: [PLANS.pro.tokenSummary, 'AI Tutor checks facts on the web', `All ${AI_TOOL_COUNT} AI tools`, 'Ad-free experience'], cta: 'Start Pro Trial', href: '/login?action=signup&plan=pro', highlighted: true },
  { name: PLANS.max.name, price: PLANS.max.priceLabel, period: '/month', desc: 'Maximum power for serious students', note: `Teachers: ${TEACHER_MAX.priceLabel}/month, includes the Math Textbook, ELA Lessons and ${TEACHER_AVATAR_FEATURE}`, features: ['Everything in Pro', PLANS.max.tokenSummary, 'AI Mini-App Generator', 'Custom learning apps'], cta: 'Go Max', href: '/login?action=signup&plan=max', highlighted: false },
];

// Shared pieces, from DESIGN.md
const PILL = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-[22px] py-[11px] text-[17px] leading-tight transition-transform active:scale-95 motion-reduce:active:scale-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
const PILL_BLUE = `${PILL} bg-[#0066cc] text-white`;
const PILL_GHOST = `${PILL} border border-primary text-primary`;
const TILE_TITLE = 'text-[34px] font-semibold leading-[1.1] tracking-[-0.01em] md:text-[40px]';
const TILE_LEAD = 'mt-3 text-[21px] leading-[1.3] md:text-[28px] md:leading-[1.14]';

const GOOGLE_ICON = (
  <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
);

export default function LandingPage() {
  const { signInWithGoogle } = useAuth();
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Slim black bar, then a frosted bar that stays at the top */}
      <nav aria-label="Site" className="bg-black text-white">
        <div className="mx-auto flex h-11 max-w-[980px] items-center justify-center gap-7 px-5 text-xs">
          <a href="#features">Features</a>
          <a href="#teachers">Teachers</a>
          <a href="#pricing">Pricing</a>
          <Link href="/terms" className="hidden sm:inline">Terms</Link>
          <Link href="/privacy" className="hidden sm:inline">Privacy</Link>
          <Link href="/login">Sign in</Link>
        </div>
      </nav>
      <div className="glass sticky top-0 z-50 border-b border-black/[0.08] dark:border-white/10">
        <div className="mx-auto flex h-[52px] max-w-[980px] items-center justify-between px-5">
          <Link href="/" className="flex items-center gap-2 text-[19px] font-semibold sm:text-[21px]">
            <LogoMark className="h-7 w-7" /> StudyChalk
          </Link>
          <Link href="/login?action=signup" className="rounded-full bg-[#0066cc] px-4 py-1.5 text-sm text-white transition-transform active:scale-95">Get started</Link>
        </div>
      </div>

      {/* Hero */}
      <motion.section className="bg-card px-6 pb-20 pt-16 text-center md:pt-20" initial="hidden" animate="visible" variants={{ visible: { transition: { delayChildren: 0.45, staggerChildren: 0.12 } } }}>
        <h1 className="mx-auto max-w-4xl text-[34px] font-semibold leading-[1.07] tracking-[-0.015em] sm:text-[40px] lg:text-[56px]">
          <span className="inline-block"><RiseWords text="Learn smarter." /></span> <span className="inline-block"><RiseWords text="Not harder." delay={0.25} /></span>
        </h1>
        <motion.p variants={fadeUp} className={`mx-auto max-w-2xl ${TILE_LEAD}`}>
          An AI tutor, homework coach and study toolkit in one place. It gives hints, never just answers.
        </motion.p>
        <motion.div variants={fadeUp} className="mt-7 flex flex-wrap items-center justify-center gap-4">
          <Link href="/login?action=signup" className={PILL_BLUE}>Get started free</Link>
          <button onClick={() => signInWithGoogle?.()} className={PILL_GHOST}>{GOOGLE_ICON} Sign up with Google</button>
        </motion.div>

        {/* Product preview: a tutor conversation */}
        <motion.div variants={fadeUp} className="mx-auto mt-14 max-w-3xl">
          <ScrollGrow className="rounded-xl bg-background p-2 shadow-product">
            <div className="rounded-lg bg-card p-6 text-left md:p-8">
              <div className="mb-6 flex items-center gap-1.5">
                <span className="text-sm font-semibold text-muted-foreground">AI Tutor</span>
              </div>
              <ChatDemo />
            </div>
          </ScrollGrow>
        </motion.div>
      </motion.section>

      {/* One sentence that lights up with the scroll */}
      <section className="bg-card px-6">
        <ScrollLitText className="mx-auto max-w-[980px] text-balance text-center text-[34px] font-semibold leading-[1.15] tracking-[-0.015em] md:text-[56px] md:leading-[1.1]"
          text="Stuck on a problem? Get a hint, not the answer. Then a question that gets you thinking. And the moment it clicks is all yours." />
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-[52px] px-6 py-20">
        <motion.div className="mx-auto max-w-[1200px]" initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-100px' }} variants={stagger}>
          <motion.h2 variants={fadeUp} className={`mb-12 text-center ${TILE_TITLE}`}>Get the highlights.</motion.h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <motion.div key={f.title} variants={fadeUp} className="rounded-xl border bg-card p-6">
                <f.icon className="mb-5 h-8 w-8" strokeWidth={1.5} aria-hidden="true" />
                <h3 className="mb-1.5 text-[17px] font-semibold leading-[1.24]">{f.title}</h3>
                <p className="text-[17px] leading-[1.47] text-muted-foreground">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* Dark tile: teachers */}
      <section id="teachers" className="scroll-mt-[52px]">
        <ScrollOpen className="bg-[#272729] px-6 py-24 text-center text-white">
        <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={stagger}>
          <motion.h2 variants={fadeUp} className={TILE_TITLE}>Made for teachers, too.</motion.h2>
          <motion.p variants={fadeUp} className={`mx-auto max-w-2xl text-[#cccccc] ${TILE_LEAD}`}>See how your students are doing, set AI limits and manage class codes in one place.</motion.p>
          <motion.div variants={fadeUp} className="mt-7"><Link href="/login?action=signup" className={PILL_BLUE}>Get started</Link></motion.div>
        </motion.div>
        </ScrollOpen>
      </section>

      {/* Pricing */}
      <section id="pricing" className="scroll-mt-[52px] bg-card px-6 py-20">
        <motion.div className="mx-auto max-w-[980px]" initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-100px' }} variants={stagger}>
          <motion.h2 variants={fadeUp} className={`text-center ${TILE_TITLE}`}>Which plan is right for you?</motion.h2>
          <motion.p variants={fadeUp} className={`mb-12 text-center ${TILE_LEAD}`}>Start free. Upgrade when you need more.</motion.p>
          <div className="grid gap-5 md:grid-cols-3">
            {plans.map((plan) => (
              <motion.div key={plan.name} variants={fadeUp} className={`relative flex flex-col rounded-xl bg-card p-6 ${plan.highlighted ? 'border-2 border-ring' : 'border'}`}>
                {plan.badge && <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-foreground px-3 py-1 text-xs font-semibold text-background">Most popular</span>}
                <h3 className="text-[21px] font-semibold">{plan.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{plan.desc}</p>
                <div className="mt-6 flex items-baseline gap-1">
                  <span className="text-[40px] font-semibold leading-[1.1]">{plan.price}</span>
                  <span className="text-sm text-muted-foreground">{plan.period}</span>
                </div>
                {plan.note && <p className="mt-2 text-xs text-muted-foreground">{plan.note}</p>}
                <ul className="mb-8 mt-6 flex-1 space-y-3">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-[17px] leading-[1.47]">
                      <Check className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" strokeWidth={2.5} />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link href={plan.href} className={plan.highlighted ? PILL_BLUE : PILL_GHOST}>
                  {plan.cta}
                </Link>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* Closing dark tile */}
      <section className="bg-[#252527] px-6 py-20 text-center text-white">
        <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={stagger}>
          <motion.h2 variants={fadeUp} className={TILE_TITLE}>Ready when you are.</motion.h2>
          <motion.p variants={fadeUp} className={`mx-auto max-w-2xl text-[#cccccc] ${TILE_LEAD}`}>Learn faster, study smarter and get more done.</motion.p>
          <motion.div variants={fadeUp} className="mt-7"><Link href="/login?action=signup" className={PILL_BLUE}>Start learning for free</Link></motion.div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="px-6 py-12 text-xs text-muted-foreground">
        <div className="mx-auto flex max-w-[980px] flex-col items-center justify-between gap-4 md:flex-row">
          <p>Copyright © {new Date().getFullYear()} StudyChalk. All rights reserved.</p>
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
