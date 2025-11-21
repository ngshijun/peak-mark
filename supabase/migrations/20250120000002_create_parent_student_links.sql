-- Create parent_student_links table
CREATE TABLE parent_student_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(parent_id, student_id),
  UNIQUE(student_id), -- Enforce 1 student → 1 parent at database level
  CONSTRAINT different_users CHECK (parent_id != student_id)
);

-- Enable RLS
ALTER TABLE parent_student_links ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users see their own links"
ON parent_student_links FOR SELECT
USING (parent_id = auth.uid() OR student_id = auth.uid());

CREATE POLICY "Students can accept invitations"
ON parent_student_links FOR INSERT
WITH CHECK (
  student_id = auth.uid() AND
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'student'
  ) AND
  NOT EXISTS (
    SELECT 1 FROM parent_student_links
    WHERE student_id = auth.uid()
  )
);

CREATE POLICY "Either party can remove link"
ON parent_student_links FOR DELETE
USING (parent_id = auth.uid() OR student_id = auth.uid());

-- Create indexes
CREATE INDEX idx_parent_student_parent ON parent_student_links(parent_id);
CREATE INDEX idx_parent_student_student ON parent_student_links(student_id);

-- Add the missing policy to profiles table now that parent_student_links exists
CREATE POLICY "Parents view linked students profiles"
ON profiles FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM parent_student_links
    WHERE parent_id = auth.uid() AND student_id = profiles.id
  )
);
