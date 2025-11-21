-- Create questions table
CREATE TABLE questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id UUID NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('multiple_choice', 'fill_in_blank')),
  question_text TEXT NOT NULL,

  -- For multiple_choice: array of options (e.g., ["True", "False"] or ["A", "B", "C", "D"])
  -- For fill_in_blank: null or empty array
  options JSONB DEFAULT '[]'::jsonb,

  -- For multiple_choice: index of correct option (e.g., "0" for first option)
  -- For fill_in_blank: exact correct answer (e.g., "5")
  correct_answer TEXT NOT NULL,

  -- For fill_in_blank: alternative accepted answers (e.g., ["five", "Five"])
  -- For multiple_choice: null or empty array
  accepted_answers JSONB DEFAULT '[]'::jsonb,

  explanation TEXT, -- Optional, shown in immediate feedback
  created_by UUID NOT NULL REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE questions ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "All authenticated users can view questions"
ON questions FOR SELECT
USING (auth.role() = 'authenticated');

CREATE POLICY "Only admins can insert questions"
ON questions FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

CREATE POLICY "Only admins can update questions"
ON questions FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

CREATE POLICY "Only admins can delete questions"
ON questions FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

-- Create indexes
CREATE INDEX idx_questions_topic ON questions(topic_id);
CREATE INDEX idx_questions_type ON questions(type);
CREATE INDEX idx_questions_created_by ON questions(created_by);
