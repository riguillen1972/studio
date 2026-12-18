-- Learning engine, part 1 (LEARNING_ENGINE_SPEC.md, sections 5 and 5A) for Math Quest.
--   1. "How sure are you?" (1–5) is saved with each practice answer.
--   2. A new attempt phase, 'challenge', for the grade-ahead Challenge ⭐ questions. These are
--      bonus questions: they never change a student's skill scores, mastery or review schedule.
-- Run only after Richard says OK. Safe to re-run.

ALTER TABLE quest_attempts ADD COLUMN IF NOT EXISTS confidence SMALLINT
  CHECK (confidence BETWEEN 1 AND 5);

ALTER TABLE quest_attempts DROP CONSTRAINT IF EXISTS quest_attempts_phase_check;
ALTER TABLE quest_attempts ADD CONSTRAINT quest_attempts_phase_check
  CHECK (phase IN ('diagnostic', 'practice', 'review', 'post', 'challenge'));

-- Finding recent challenge answers per student (for the weekly challenge share)
CREATE INDEX IF NOT EXISTS idx_quest_attempts_challenge
  ON quest_attempts(student_id, created_at DESC) WHERE phase = 'challenge';
