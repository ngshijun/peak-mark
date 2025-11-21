-- Create profiles table
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'parent', 'student')),
  full_name TEXT NOT NULL,
  date_of_birth DATE NOT NULL,
  grade_level INTEGER CHECK (grade_level >= 1 AND grade_level <= 6), -- Only for students: 1-6 (Year 1 - Year 6)
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users view own profile"
ON profiles FOR SELECT
USING (id = auth.uid());

-- Note: Parent viewing linked students policy will be added after parent_student_links table is created

CREATE POLICY "Users can create own profile"
ON profiles FOR INSERT
WITH CHECK (id = auth.uid());

CREATE POLICY "Users can update own profile"
ON profiles FOR UPDATE
USING (id = auth.uid());

-- Create index for faster lookups
CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_profiles_grade_level ON profiles(grade_level);
