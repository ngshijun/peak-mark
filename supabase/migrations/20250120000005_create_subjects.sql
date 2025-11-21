-- Create subjects table
CREATE TABLE subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  grade_level_id UUID NOT NULL REFERENCES grade_levels(id) ON DELETE CASCADE,
  name TEXT NOT NULL, -- e.g., "Mathematics", "Science"
  icon TEXT, -- Icon name or URL
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(grade_level_id, name)
);

-- Enable RLS
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Students see only their grade level subjects"
ON subjects FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND (
      profiles.role IN ('admin', 'parent')
      OR (
        profiles.role = 'student' AND
        EXISTS (
          SELECT 1 FROM grade_levels
          WHERE grade_levels.id = subjects.grade_level_id
          AND grade_levels.display_order = profiles.grade_level
        )
      )
    )
  )
);

CREATE POLICY "Only admins can insert subjects"
ON subjects FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

CREATE POLICY "Only admins can update subjects"
ON subjects FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

CREATE POLICY "Only admins can delete subjects"
ON subjects FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

-- Create indexes
CREATE INDEX idx_subjects_grade_level ON subjects(grade_level_id);
