-- Create practice_sessions table
CREATE TABLE practice_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  topic_id UUID NOT NULL REFERENCES topics(id),
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed', 'abandoned')),
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  total_score INTEGER, -- Calculated: count of correct answers
  total_time_seconds INTEGER -- Sum of all time_spent_seconds
);

-- Enable RLS
ALTER TABLE practice_sessions ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Students see own sessions"
ON practice_sessions FOR SELECT
USING (student_id = auth.uid());

CREATE POLICY "Parents see linked students sessions"
ON practice_sessions FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM parent_student_links
    WHERE parent_id = auth.uid() AND student_id = practice_sessions.student_id
  )
);

CREATE POLICY "Admins see all sessions"
ON practice_sessions FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

CREATE POLICY "Students manage own sessions"
ON practice_sessions FOR INSERT
WITH CHECK (student_id = auth.uid());

CREATE POLICY "Students update own sessions"
ON practice_sessions FOR UPDATE
USING (student_id = auth.uid());

-- Create indexes
CREATE INDEX idx_practice_sessions_student ON practice_sessions(student_id);
CREATE INDEX idx_practice_sessions_topic ON practice_sessions(topic_id);
CREATE INDEX idx_practice_sessions_status ON practice_sessions(status);
