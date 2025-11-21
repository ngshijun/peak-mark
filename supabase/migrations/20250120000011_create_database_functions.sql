-- Create function to calculate current grade level based on date of birth
CREATE OR REPLACE FUNCTION calculate_grade_level(dob DATE)
RETURNS INTEGER AS $$
DECLARE
  current_age INTEGER;
BEGIN
  current_age := EXTRACT(YEAR FROM AGE(dob));
  -- Assuming Grade 1 starts at age 6, Grade 2 at age 7, etc.
  -- Returns 1-6 for Year 1 to Year 6
  RETURN GREATEST(1, LEAST(6, current_age - 5));
END;
$$ LANGUAGE plpgsql;
