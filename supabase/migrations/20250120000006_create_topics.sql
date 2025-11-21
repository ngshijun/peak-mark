-- Create topics table
CREATE TABLE topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  name TEXT NOT NULL, -- e.g., "Fractions", "Photosynthesis"
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(subject_id, name)
);

-- Enable RLS
ALTER TABLE topics ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Students see only their grade level topics"
ON topics FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM profiles
    JOIN subjects ON subjects.id = topics.subject_id
    JOIN grade_levels ON grade_levels.id = subjects.grade_level_id
    WHERE profiles.id = auth.uid()
    AND (
      profiles.role IN ('admin', 'parent')
      OR (profiles.role = 'student' AND grade_levels.display_order = profiles.grade_level)
    )
  )
);

CREATE POLICY "Only admins can insert topics"
ON topics FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

CREATE POLICY "Only admins can update topics"
ON topics FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

CREATE POLICY "Only admins can delete topics"
ON topics FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

-- Create indexes
CREATE INDEX idx_topics_subject ON topics(subject_id);
