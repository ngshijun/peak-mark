-- Create session_questions table (persists the 10-question set for resumability)
CREATE TABLE session_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES practice_sessions(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES questions(id),
  question_order INTEGER NOT NULL CHECK (question_order BETWEEN 1 AND 10),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(session_id, question_order),
  UNIQUE(session_id, question_id) -- Prevent duplicate questions in same session
);

-- Create composite unique index for FK constraint
CREATE UNIQUE INDEX idx_session_questions_composite
ON session_questions(session_id, question_id);

-- Enable RLS
ALTER TABLE session_questions ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Students see own session questions"
ON session_questions FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM practice_sessions
    WHERE practice_sessions.id = session_questions.session_id
    AND practice_sessions.student_id = auth.uid()
  )
);

CREATE POLICY "Parents see linked students session questions"
ON session_questions FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM practice_sessions
    JOIN parent_student_links ON parent_student_links.student_id = practice_sessions.student_id
    WHERE practice_sessions.id = session_questions.session_id
    AND parent_student_links.parent_id = auth.uid()
  )
);

CREATE POLICY "Admins see all session questions"
ON session_questions FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

CREATE POLICY "Students create session questions"
ON session_questions FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM practice_sessions
    WHERE practice_sessions.id = session_questions.session_id
    AND practice_sessions.student_id = auth.uid()
  )
);

-- Create indexes
CREATE INDEX idx_session_questions_session ON session_questions(session_id);
CREATE INDEX idx_session_questions_question ON session_questions(question_id);
