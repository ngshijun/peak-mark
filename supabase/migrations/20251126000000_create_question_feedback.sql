-- Create question_feedback table
CREATE TABLE IF NOT EXISTS public.question_feedback (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,

  -- Feedback categories (multiple can be true)
  issue_question_text BOOLEAN DEFAULT FALSE,
  issue_question_graphic BOOLEAN DEFAULT FALSE,
  issue_answer_options BOOLEAN DEFAULT FALSE,
  issue_incorrect_answer BOOLEAN DEFAULT FALSE,
  issue_explanation_text BOOLEAN DEFAULT FALSE,
  issue_other BOOLEAN DEFAULT FALSE,

  -- Student's comments
  comments TEXT,

  -- Metadata - student_id will be derived from auth.uid()
  created_by UUID NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add indexes for better query performance
CREATE INDEX idx_question_feedback_question_id ON public.question_feedback(question_id);
CREATE INDEX idx_question_feedback_created_by ON public.question_feedback(created_by);
CREATE INDEX idx_question_feedback_created_at ON public.question_feedback(created_at DESC);

-- Enable Row Level Security
ALTER TABLE public.question_feedback ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Students can insert their own feedback
CREATE POLICY "Students can create their own feedback"
  ON public.question_feedback
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = created_by
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'student'
    )
  );

-- Students can view their own feedback
CREATE POLICY "Students can view their own feedback"
  ON public.question_feedback
  FOR SELECT
  TO authenticated
  USING (auth.uid() = created_by);

-- Admins can view all feedback
CREATE POLICY "Admins can view all feedback"
  ON public.question_feedback
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Admins can update feedback (e.g., mark as resolved)
CREATE POLICY "Admins can update feedback"
  ON public.question_feedback
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Create a trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_question_feedback_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_question_feedback_timestamp
  BEFORE UPDATE ON public.question_feedback
  FOR EACH ROW
  EXECUTE FUNCTION update_question_feedback_updated_at();

-- Add comment for documentation
COMMENT ON TABLE public.question_feedback IS 'Stores student feedback on questions to help identify issues';
