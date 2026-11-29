'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Check, ChevronLeft, ChevronRight, RotateCcw, RotateCw, Shuffle, Sparkles, Trophy, X } from 'lucide-react';

interface Flashcard {
  front: string;
  back: string;
}

interface FlashcardViewerProps {
  flashcards: Flashcard[];
  topic: string;
  onStartNew: () => void;
}

type Mark = 'known' | 'learning';

// Each card gets its own color, cycling through these
const THEMES = [
  'from-indigo-500 via-violet-500 to-purple-600',
  'from-emerald-500 via-teal-500 to-cyan-600',
  'from-amber-500 via-orange-500 to-rose-500',
  'from-sky-500 via-blue-500 to-indigo-600',
  'from-pink-500 via-rose-500 to-red-500',
  'from-lime-500 via-green-500 to-emerald-600',
];

const FLIP_SECONDS = 0.5;
const SWIPE_PX = 80;

/** Smaller text for longer cards so everything fits. */
const textSize = (s: string) => (s.length > 160 ? 'text-base' : s.length > 80 ? 'text-lg' : s.length > 30 ? 'text-xl' : 'text-2xl sm:text-3xl');

export default function FlashcardViewer({ flashcards, topic, onStartNew }: FlashcardViewerProps) {
  const reduceMotion = useReducedMotion();
  // The deck is a list of card numbers, so shuffling and "review the ones I missed" keep each card's color
  const [deck, setDeck] = useState(() => flashcards.map((_, i) => i));
  const [position, setPosition] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [direction, setDirection] = useState(1);
  const [marks, setMarks] = useState<Record<number, Mark>>({});
  const [finished, setFinished] = useState(false);
  const dragged = useRef(false);

  const cardIndex = deck[position];
  const card = flashcards[cardIndex];
  const known = deck.filter((i) => marks[i] === 'known').length;
  const learning = deck.filter((i) => marks[i] === 'learning').length;
  const missed = useMemo(() => deck.filter((i) => marks[i] !== 'known'), [deck, marks]);

  const go = useCallback((step: number) => {
    const next = position + step;
    if (next < 0) return;
    if (next >= deck.length) {
      setFinished(true);
      return;
    }
    setDirection(step);
    setFlipped(false);
    setPosition(next);
  }, [position, deck.length]);

  const flip = useCallback(() => setFlipped((f) => !f), []);

  const mark = useCallback((m: Mark) => {
    setMarks((prev) => ({ ...prev, [cardIndex]: m }));
    go(1);
  }, [cardIndex, go]);

  const restart = (cards: number[]) => {
    setDeck(cards);
    setPosition(0);
    setFlipped(false);
    setDirection(1);
    setFinished(false);
    setMarks((prev) => Object.fromEntries(Object.entries(prev).filter(([i]) => !cards.includes(Number(i)))));
  };

  const shuffle = () => {
    const cards = [...deck];
    for (let i = cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    restart(cards);
  };

  // Keyboard: Space/Enter flips, arrows move, 1 = still learning, 2 = got it
  useEffect(() => {
    if (finished) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); }
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (flipped && e.key === '1') mark('learning');
      else if (flipped && e.key === '2') mark('known');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [finished, flipped, flip, go, mark]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -SWIPE_PX) go(1);
    else if (info.offset.x > SWIPE_PX) go(-1);
    // A swipe shouldn't also count as a tap that flips the card
    setTimeout(() => { dragged.current = false; }, 0);
  };

  const header = (
    <CardHeader className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <CardTitle className="font-headline break-words">Flashcards on {topic}</CardTitle>
          <CardDescription>Tap a card to flip it. Swipe or use the arrows to move.</CardDescription>
        </div>
        <Button onClick={onStartNew} variant="outline" size="sm" className="shrink-0 self-start">Start New Set</Button>
      </div>
      {!finished && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">Card {position + 1} of {deck.length}</span>
            <span className="flex items-center gap-3 text-muted-foreground">
              <span className="flex items-center gap-1"><Check className="h-4 w-4 text-emerald-500" />{known}</span>
              <span className="flex items-center gap-1"><RotateCcw className="h-4 w-4 text-amber-500" />{learning}</span>
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <motion.div
              className="h-full w-full origin-left rounded-full bg-gradient-to-r from-primary to-violet-500"
              initial={false}
              animate={{ scaleX: (position + (flipped ? 0.5 : 0)) / deck.length }}
              transition={{ type: 'spring', stiffness: 120, damping: 20 }}
            />
          </div>
        </div>
      )}
    </CardHeader>
  );

  if (finished) {
    const pct = deck.length ? Math.round((known / deck.length) * 100) : 0;
    return (
      <Card>
        {header}
        <CardContent>
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mx-auto flex max-w-md flex-col items-center gap-4 py-8 text-center"
          >
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-lg">
              <Trophy className="h-10 w-10" />
            </div>
            <h3 className="text-2xl font-bold">{pct === 100 ? 'You knew them all!' : 'Nice work!'}</h3>
            <p className="text-muted-foreground">
              You knew <span className="font-semibold text-foreground">{known}</span> of {deck.length} cards ({pct}%).
              {missed.length > 0 && ' Go over the rest again to lock them in.'}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {missed.length > 0 && (
                <Button onClick={() => restart(missed)}>
                  <RotateCcw className="mr-2 h-4 w-4" /> Review {missed.length} {missed.length === 1 ? 'card' : 'cards'}
                </Button>
              )}
              <Button variant={missed.length ? 'outline' : 'default'} onClick={() => { setMarks({}); restart(flashcards.map((_, i) => i)); }}>
                <Sparkles className="mr-2 h-4 w-4" /> Study all again
              </Button>
            </div>
          </motion.div>
        </CardContent>
      </Card>
    );
  }

  const theme = THEMES[cardIndex % THEMES.length];
  // Faces are hidden by opacity halfway through the turn, as well as by backface-visibility,
  // so the right side shows even in browsers (like Safari) where the 3D backface is unreliable
  const faceSwitch = { duration: 0.01, delay: reduceMotion ? 0 : FLIP_SECONDS / 2 };
  const face = 'absolute inset-0 flex flex-col overflow-hidden rounded-2xl p-6 shadow-xl';

  return (
    <Card>
      {header}
      <CardContent className="space-y-6">
        <div className="relative mx-auto h-80 w-full max-w-lg sm:h-96" style={{ perspective: 1200 }}>
          <AnimatePresence mode="popLayout" initial={false} custom={direction}>
            <motion.div
              key={`${position}-${cardIndex}`}
              custom={direction}
              className="absolute inset-0"
              initial={reduceMotion ? { opacity: 0 } : { x: direction * 300, opacity: 0, rotate: direction * 6 }}
              animate={{ x: 0, opacity: 1, rotate: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { x: direction * -300, opacity: 0, rotate: direction * -6 }}
              transition={{ type: 'spring', stiffness: 260, damping: 26 }}
            >
              {/* Swiping has its own layer, so it never fights the slide-in animation above */}
              <motion.div
                className="h-full w-full"
                drag="x"
                dragSnapToOrigin
                dragElastic={0.6}
                onDragStart={() => { dragged.current = true; }}
                onDragEnd={onDragEnd}
              >
              <motion.button
                type="button"
                aria-label={flipped ? `Answer: ${card.back}. Tap to see the question.` : `Question: ${card.front}. Tap to see the answer.`}
                onClick={() => { if (!dragged.current) flip(); }}
                className="relative h-full w-full cursor-pointer rounded-2xl text-left outline-none focus-visible:ring-4 focus-visible:ring-primary/50"
                style={{ transformStyle: 'preserve-3d' }}
                animate={{ rotateY: reduceMotion ? 0 : flipped ? 180 : 0 }}
                whileHover={reduceMotion ? undefined : { y: -6, scale: 1.015 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: FLIP_SECONDS, ease: [0.4, 0.2, 0.2, 1] }}
              >
                {/* Front: the question */}
                <motion.div
                  className={cn(face, 'bg-gradient-to-br text-white', theme)}
                  style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', transform: 'rotateY(0deg) translateZ(1px)' }}
                  animate={{ opacity: flipped ? 0 : 1 }}
                  transition={faceSwitch}
                >
                  <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/20 blur-2xl" />
                  <div className="pointer-events-none absolute -bottom-12 -left-8 h-36 w-36 rounded-full bg-black/10 blur-2xl" />
                  <div className="relative flex items-center justify-between">
                    <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold uppercase tracking-wide backdrop-blur">Question</span>
                    <span className="text-sm font-medium text-white/80">#{cardIndex + 1}</span>
                  </div>
                  <div className="relative flex flex-1 items-center justify-center text-center">
                    <p className={cn('font-bold leading-snug drop-shadow-sm', textSize(card.front))}>{card.front}</p>
                  </div>
                  <div className="relative flex items-center justify-center gap-2 text-sm text-white/80">
                    <RotateCw className="h-4 w-4" /> Tap to see the answer
                  </div>
                </motion.div>

                {/* Back: the answer */}
                <motion.div
                  className={cn(face, 'border-2 bg-card text-card-foreground')}
                  style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', transform: 'rotateY(180deg) translateZ(1px)' }}
                  initial={false}
                  animate={{ opacity: flipped ? 1 : 0 }}
                  transition={faceSwitch}
                >
                  <div className={cn('pointer-events-none absolute inset-x-0 top-0 h-2 bg-gradient-to-r', theme)} />
                  <div className="relative flex items-center justify-between pt-1">
                    <span className={cn('rounded-full bg-gradient-to-r px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white', theme)}>Answer</span>
                    <span className="text-sm font-medium text-muted-foreground">#{cardIndex + 1}</span>
                  </div>
                  <div className="relative flex flex-1 items-center justify-center overflow-y-auto text-center">
                    <p className={cn('leading-relaxed', textSize(card.back))}>{card.back}</p>
                  </div>
                  <p className="relative text-center text-xs text-muted-foreground">Did you know it? Pick below, or press 1 or 2.</p>
                </motion.div>
              </motion.button>
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* After flipping: did you know it? */}
        <div className="mx-auto flex h-11 max-w-lg items-center justify-center gap-3">
          <AnimatePresence>
            {flipped && (
              <>
                <motion.div key="learning" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}>
                  <Button variant="outline" className="border-amber-500/60 text-amber-600 hover:bg-amber-500/10 dark:text-amber-400" onClick={() => mark('learning')}>
                    <X className="mr-2 h-4 w-4" /> Still learning
                  </Button>
                </motion.div>
                <motion.div key="known" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ delay: 0.05 }}>
                  <Button className="bg-emerald-600 text-white hover:bg-emerald-700" onClick={() => mark('known')}>
                    <Check className="mr-2 h-4 w-4" /> Got it
                  </Button>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        <div className="mx-auto flex max-w-lg items-center justify-between">
          <Button variant="outline" size="icon" onClick={() => go(-1)} disabled={position === 0} aria-label="Previous card">
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={flip}>
              <RotateCw className="mr-2 h-4 w-4" /> Flip
            </Button>
            <Button variant="ghost" size="sm" onClick={shuffle} disabled={deck.length < 2}>
              <Shuffle className="mr-2 h-4 w-4" /> Shuffle
            </Button>
          </div>
          <Button variant="outline" size="icon" onClick={() => go(1)} aria-label={position === deck.length - 1 ? 'Finish' : 'Next card'}>
            <ChevronRight className="h-5 w-5" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
