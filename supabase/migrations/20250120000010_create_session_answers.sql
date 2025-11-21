-- Create session_answers table
CREATE TABLE session_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES practice_sessions(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES questions(id),
  question_order INTEGER NOT NULL CHECK (question_order BETWEEN 1 AND 10),
  student_answer TEXT NOT NULL,
  is_correct BOOLEAN NOT NULL,
  time_spent_seconds INTEGER NOT NULL, -- Per-question timing
  answered_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(session_id, question_id),
  -- Integrity constraint: question_id must exist in session_questions for this session
  FOREIGN KEY (session_id, question_id) REFERENCES session_questions(session_id, question_id)
);

-- Enable RLS
ALTER TABLE session_answers ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Students see own session answers"
ON session_answers FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM practice_sessions
    WHERE practice_sessions.id = session_answers.session_id
    AND practice_sessions.student_id = auth.uid()
  )
);

CREATE POLICY "Parents see linked students session answers"
ON session_answers FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM practice_sessions
    JOIN parent_student_links ON parent_student_links.student_id = practice_sessions.student_id
    WHERE practice_sessions.id = session_answers.session_id
    AND parent_student_links.parent_id = auth.uid()
  )
);

CREATE POLICY "Admins see all session answers"
ON session_answers FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

CREATE POLICY "Students create session answers"
ON session_answers FOR INSERT
WITH CHECK (
  -- Student owns the session
  EXISTS (
    SELECT 1 FROM practice_sessions
    WHERE practice_sessions.id = session_answers.session_id
    AND practice_sessions.student_id = auth.uid()
  )
  AND
  -- Question is part of this session's question set
  EXISTS (
    SELECT 1 FROM session_questions
    WHERE session_questions.session_id = session_answers.session_id
    AND session_questions.question_id = session_answers.question_id
  )
);

-- Create indexes
CREATE INDEX idx_session_answers_session ON session_answers(session_id);
CREATE INDEX idx_session_answers_question ON session_answers(question_id);
