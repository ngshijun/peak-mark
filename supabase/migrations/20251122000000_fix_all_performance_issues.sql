-- ============================================================================
-- COMPREHENSIVE PERFORMANCE OPTIMIZATION MIGRATION
-- Fixes all 67 performance issues identified by Supabase linter
-- ============================================================================
-- Issues fixed:
-- - 42 Auth RLS Initialization Plan issues (wrap auth functions)
-- - 19 Multiple Permissive Policies (consolidate policies)
-- - 5 Unused Indexes (remove)
-- - 1 Duplicate Index (remove)
-- ============================================================================

-- ============================================================================
-- PART 1: FIX AUTH RLS INITIALIZATION ISSUES (42 issues)
-- Replace all auth.uid() with (select auth.uid())
-- Replace all auth.role() with (select auth.role())
-- ============================================================================

-- ============================================================================
-- PROFILES TABLE (4 policies)
-- ============================================================================
DROP POLICY IF EXISTS "Users view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can create own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Parents view linked students profiles" ON profiles;

-- Consolidate the two SELECT policies into one optimized policy
CREATE POLICY "Users and parents view profiles"
ON profiles FOR SELECT
USING (
  id = (select auth.uid())
  OR EXISTS (
    SELECT 1 FROM parent_student_links
    WHERE parent_id = (select auth.uid()) AND student_id = profiles.id
  )
);

CREATE POLICY "Users can create own profile"
ON profiles FOR INSERT
WITH CHECK (id = (select auth.uid()));

CREATE POLICY "Users can update own profile"
ON profiles FOR UPDATE
USING (id = (select auth.uid()));

-- ============================================================================
-- PARENT_STUDENT_LINKS TABLE (3 policies)
-- ============================================================================
DROP POLICY IF EXISTS "Users see their own links" ON parent_student_links;
DROP POLICY IF EXISTS "Either party can remove link" ON parent_student_links;
DROP POLICY IF EXISTS "Students can accept invitations" ON parent_student_links;
DROP POLICY IF EXISTS "Users can create links" ON parent_student_links;

CREATE POLICY "Users see their own links"
ON parent_student_links FOR SELECT
USING (parent_id = (select auth.uid()) OR student_id = (select auth.uid()));

CREATE POLICY "Users can create links"
ON parent_student_links FOR INSERT
WITH CHECK (parent_id = (select auth.uid()) OR student_id = (select auth.uid()));

CREATE POLICY "Either party can remove link"
ON parent_student_links FOR DELETE
USING (parent_id = (select auth.uid()) OR student_id = (select auth.uid()));

-- ============================================================================
-- INVITATIONS TABLE (7 policies)
-- ============================================================================
DROP POLICY IF EXISTS "Any authenticated user can send invitations" ON invitations;
DROP POLICY IF EXISTS "Users see sent and received invitations" ON invitations;
DROP POLICY IF EXISTS "Recipients can update invitation status" ON invitations;
DROP POLICY IF EXISTS "Users can update their invitations" ON invitations;
DROP POLICY IF EXISTS "Users can delete their sent invitations" ON invitations;
DROP POLICY IF EXISTS "Recipients can delete accepted invitations" ON invitations;

CREATE POLICY "Any authenticated user can send invitations"
ON invitations FOR INSERT
WITH CHECK (from_user_id = (select auth.uid()));

CREATE POLICY "Users see sent and received invitations"
ON invitations FOR SELECT
USING (
  from_user_id = (select auth.uid()) OR
  to_email = (SELECT email FROM auth.users WHERE id = (select auth.uid()))
);

CREATE POLICY "Users can update their invitations"
ON invitations FOR UPDATE
USING (
  from_user_id = (select auth.uid()) OR
  to_email = (SELECT email FROM auth.users WHERE id = (select auth.uid()))
);

-- Consolidate the two DELETE policies into one
CREATE POLICY "Users can delete invitations"
ON invitations FOR DELETE
USING (
  from_user_id = (select auth.uid()) OR
  (to_email = (SELECT email FROM auth.users WHERE id = (select auth.uid())) AND status = 'accepted')
);

-- ============================================================================
-- GRADE_LEVELS TABLE (4 policies)
-- ============================================================================
DROP POLICY IF EXISTS "All authenticated users can view grade levels" ON grade_levels;
DROP POLICY IF EXISTS "Only admins can manage grade levels" ON grade_levels;
DROP POLICY IF EXISTS "Only admins can update grade levels" ON grade_levels;
DROP POLICY IF EXISTS "Only admins can delete grade levels" ON grade_levels;

CREATE POLICY "All authenticated users can view grade levels"
ON grade_levels FOR SELECT
USING ((select auth.role()) = 'authenticated');

CREATE POLICY "Only admins can manage grade levels"
ON grade_levels FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = (select auth.uid()) AND role = 'admin'
  )
);

CREATE POLICY "Only admins can update grade levels"
ON grade_levels FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = (select auth.uid()) AND role = 'admin'
  )
);

CREATE POLICY "Only admins can delete grade levels"
ON grade_levels FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = (select auth.uid()) AND role = 'admin'
  )
);

-- ============================================================================
-- SUBJECTS TABLE (4 policies)
-- ============================================================================
DROP POLICY IF EXISTS "Students see only their grade level subjects" ON subjects;
DROP POLICY IF EXISTS "Only admins can insert subjects" ON subjects;
DROP POLICY IF EXISTS "Only admins can update subjects" ON subjects;
DROP POLICY IF EXISTS "Only admins can delete subjects" ON subjects;

CREATE POLICY "Students see only their grade level subjects"
ON subjects FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = (select auth.uid())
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
    WHERE id = (select auth.uid()) AND role = 'admin'
  )
);

CREATE POLICY "Only admins can update subjects"
ON subjects FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = (select auth.uid()) AND role = 'admin'
  )
);

CREATE POLICY "Only admins can delete subjects"
ON subjects FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = (select auth.uid()) AND role = 'admin'
  )
);

-- ============================================================================
-- TOPICS TABLE (4 policies)
-- ============================================================================
DROP POLICY IF EXISTS "Students see only their grade level topics" ON topics;
DROP POLICY IF EXISTS "Only admins can insert topics" ON topics;
DROP POLICY IF EXISTS "Only admins can update topics" ON topics;
DROP POLICY IF EXISTS "Only admins can delete topics" ON topics;

CREATE POLICY "Students see only their grade level topics"
ON topics FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM profiles
    JOIN subjects ON subjects.id = topics.subject_id
    JOIN grade_levels ON grade_levels.id = subjects.grade_level_id
    WHERE profiles.id = (select auth.uid())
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
    WHERE id = (select auth.uid()) AND role = 'admin'
  )
);

CREATE POLICY "Only admins can update topics"
ON topics FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = (select auth.uid()) AND role = 'admin'
  )
);

CREATE POLICY "Only admins can delete topics"
ON topics FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = (select auth.uid()) AND role = 'admin'
  )
);

-- ============================================================================
-- QUESTIONS TABLE (4 policies)
-- ============================================================================
DROP POLICY IF EXISTS "All authenticated users can view questions" ON questions;
DROP POLICY IF EXISTS "Only admins can insert questions" ON questions;
DROP POLICY IF EXISTS "Only admins can update questions" ON questions;
DROP POLICY IF EXISTS "Only admins can delete questions" ON questions;

CREATE POLICY "All authenticated users can view questions"
ON questions FOR SELECT
USING ((select auth.role()) = 'authenticated');

CREATE POLICY "Only admins can insert questions"
ON questions FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = (select auth.uid()) AND role = 'admin'
  )
);

CREATE POLICY "Only admins can update questions"
ON questions FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = (select auth.uid()) AND role = 'admin'
  )
);

CREATE POLICY "Only admins can delete questions"
ON questions FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = (select auth.uid()) AND role = 'admin'
  )
);

-- ============================================================================
-- PRACTICE_SESSIONS TABLE (5 policies)
-- ============================================================================
DROP POLICY IF EXISTS "Students see own sessions" ON practice_sessions;
DROP POLICY IF EXISTS "Parents see linked students sessions" ON practice_sessions;
DROP POLICY IF EXISTS "Admins see all sessions" ON practice_sessions;
DROP POLICY IF EXISTS "Students manage own sessions" ON practice_sessions;
DROP POLICY IF EXISTS "Students update own sessions" ON practice_sessions;

-- Consolidate the three SELECT policies into one optimized policy
CREATE POLICY "Users view accessible sessions"
ON practice_sessions FOR SELECT
USING (
  student_id = (select auth.uid())
  OR EXISTS (
    SELECT 1 FROM parent_student_links
    WHERE parent_id = (select auth.uid()) AND student_id = practice_sessions.student_id
  )
  OR EXISTS (
    SELECT 1 FROM profiles
    WHERE id = (select auth.uid()) AND role = 'admin'
  )
);

CREATE POLICY "Students manage own sessions"
ON practice_sessions FOR INSERT
WITH CHECK (student_id = (select auth.uid()));

CREATE POLICY "Students update own sessions"
ON practice_sessions FOR UPDATE
USING (student_id = (select auth.uid()));

-- ============================================================================
-- SESSION_QUESTIONS TABLE (4 policies)
-- ============================================================================
DROP POLICY IF EXISTS "Students see own session questions" ON session_questions;
DROP POLICY IF EXISTS "Parents see linked students session questions" ON session_questions;
DROP POLICY IF EXISTS "Admins see all session questions" ON session_questions;
DROP POLICY IF EXISTS "Students create session questions" ON session_questions;

-- Consolidate the three SELECT policies into one optimized policy
CREATE POLICY "Users view accessible session questions"
ON session_questions FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM practice_sessions
    WHERE practice_sessions.id = session_questions.session_id
    AND (
      practice_sessions.student_id = (select auth.uid())
      OR EXISTS (
        SELECT 1 FROM parent_student_links
        WHERE parent_id = (select auth.uid()) AND student_id = practice_sessions.student_id
      )
      OR EXISTS (
        SELECT 1 FROM profiles
        WHERE id = (select auth.uid()) AND role = 'admin'
      )
    )
  )
);

CREATE POLICY "Students create session questions"
ON session_questions FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM practice_sessions
    WHERE practice_sessions.id = session_questions.session_id
    AND practice_sessions.student_id = (select auth.uid())
  )
);

-- ============================================================================
-- SESSION_ANSWERS TABLE (4 policies)
-- ============================================================================
DROP POLICY IF EXISTS "Students see own session answers" ON session_answers;
DROP POLICY IF EXISTS "Parents see linked students session answers" ON session_answers;
DROP POLICY IF EXISTS "Admins see all session answers" ON session_answers;
DROP POLICY IF EXISTS "Students create session answers" ON session_answers;

-- Consolidate the three SELECT policies into one optimized policy
CREATE POLICY "Users view accessible session answers"
ON session_answers FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM practice_sessions
    WHERE practice_sessions.id = session_answers.session_id
    AND (
      practice_sessions.student_id = (select auth.uid())
      OR EXISTS (
        SELECT 1 FROM parent_student_links
        WHERE parent_id = (select auth.uid()) AND student_id = practice_sessions.student_id
      )
      OR EXISTS (
        SELECT 1 FROM profiles
        WHERE id = (select auth.uid()) AND role = 'admin'
      )
    )
  )
);

CREATE POLICY "Students create session answers"
ON session_answers FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM practice_sessions
    WHERE practice_sessions.id = session_answers.session_id
    AND practice_sessions.student_id = (select auth.uid())
  )
  AND EXISTS (
    SELECT 1 FROM session_questions
    WHERE session_questions.session_id = session_answers.session_id
    AND session_questions.question_id = session_answers.question_id
  )
);

-- ============================================================================
-- PART 2: DROP UNUSED INDEXES (5 indexes)
-- ============================================================================
DROP INDEX IF EXISTS idx_subjects_grade_level;
DROP INDEX IF EXISTS idx_topics_subject;
DROP INDEX IF EXISTS idx_questions_type;
DROP INDEX IF EXISTS idx_questions_created_by;
DROP INDEX IF EXISTS idx_practice_sessions_topic;
DROP INDEX IF EXISTS idx_profiles_email;

-- ============================================================================
-- PART 3: DROP DUPLICATE INDEX (1 index)
-- ============================================================================
-- Keep session_questions_session_id_question_id_key (unique constraint)
-- Drop idx_session_questions_composite (duplicate)
DROP INDEX IF EXISTS idx_session_questions_composite;

-- ============================================================================
-- END OF MIGRATION
-- ============================================================================
