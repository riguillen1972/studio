-- ELA progress: students' saved work and scores on ELA lessons, and the Word Trainer's schedule.
-- Adds three new tables; nothing existing changes. Only the server (service role) reads and writes them.

CREATE TABLE IF NOT EXISTS ela_results (
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  skill_id TEXT NOT NULL,
  -- { question key: [answers tried] }; the server grades these itself
  answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  -- { field: { text, done } }, for the student to return to and the teacher to read
  texts JSONB NOT NULL DEFAULT '{}'::jsonb,
  answered INT NOT NULL DEFAULT 0,
  total INT NOT NULL,
  -- Set once the lesson is finished
  score INT CHECK (score BETWEEN 0 AND 100),
  best_score INT CHECK (best_score BETWEEN 0 AND 100),
  attempts INT NOT NULL DEFAULT 1,
  completed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (student_id, skill_id)
);

-- Where each word is in a student's review schedule (1, 2, 4, 8, 16 days)
CREATE TABLE IF NOT EXISTS ela_words (
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  word TEXT NOT NULL,
  box SMALLINT NOT NULL DEFAULT 0 CHECK (box BETWEEN 0 AND 5),
  next_review TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (student_id, word)
);

-- Every Word Trainer answer, for streaks and the teacher's report
CREATE TABLE IF NOT EXISTS ela_word_attempts (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  word TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('meaning', 'pick', 'type')),
  correct BOOLEAN NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ela_word_attempts_student_idx ON ela_word_attempts (student_id, created_at DESC);

ALTER TABLE ela_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE ela_words ENABLE ROW LEVEL SECURITY;
ALTER TABLE ela_word_attempts ENABLE ROW LEVEL SECURITY;
