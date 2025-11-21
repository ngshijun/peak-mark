-- Create grade_levels table
CREATE TABLE grade_levels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE, -- e.g., "Year 1", "Year 2", etc.
  display_order INTEGER NOT NULL UNIQUE, -- 1-6 for Year 1-6
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE grade_levels ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "All authenticated users can view grade levels"
ON grade_levels FOR SELECT
USING (auth.role() = 'authenticated');

CREATE POLICY "Only admins can manage grade levels"
ON grade_levels FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

CREATE POLICY "Only admins can update grade levels"
ON grade_levels FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

CREATE POLICY "Only admins can delete grade levels"
ON grade_levels FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

-- Create index
CREATE INDEX idx_grade_levels_display_order ON grade_levels(display_order);

-- Insert default grade levels (Year 1-6)
INSERT INTO grade_levels (name, display_order) VALUES
  ('Year 1', 1),
  ('Year 2', 2),
  ('Year 3', 3),
  ('Year 4', 4),
  ('Year 5', 5),
  ('Year 6', 6);
