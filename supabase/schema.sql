-- Reading Data Collection App — Supabase Schema
-- Run this in Supabase SQL Editor when ready to connect

CREATE TABLE students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  initials TEXT NOT NULL UNIQUE,
  reading_level TEXT NOT NULL CHECK (reading_level IN ('emergent_early', 'transitional_fluent')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

INSERT INTO students (name, initials, reading_level) VALUES
  ('ERO', 'ERO', 'transitional_fluent'),
  ('LRO', 'LRO', 'emergent_early'),
  ('MRO', 'MRO', 'emergent_early');

CREATE TABLE sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES students(id) NOT NULL,
  session_date DATE NOT NULL,
  status TEXT DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed')),
  session_notes TEXT,
  phonology_notes TEXT,
  report JSONB,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_sessions_student_date ON sessions(student_id, session_date DESC);

CREATE TABLE session_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES sessions(id) ON DELETE CASCADE NOT NULL,
  section_type TEXT NOT NULL CHECK (section_type IN (
    'phonics_instruction',
    'sight_word_screening',
    'sight_word_error_correction',
    'fluency_ran_words',
    'fluency_ran_phrases',
    'passage_running_record',
    'comprehension',
    'vocabulary'
  )),
  section_order INTEGER NOT NULL DEFAULT 0,
  config JSONB NOT NULL DEFAULT '{}',
  data JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_sections_session ON session_sections(session_id);

-- RLS Policies
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_sections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read students" ON students FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can manage sessions" ON sessions FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated users can manage sections" ON session_sections FOR ALL TO authenticated USING (true);
