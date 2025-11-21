-- Fix invitations RLS policies to avoid querying auth.users table directly
-- The previous policies used SELECT from auth.users which regular users cannot access

-- Drop existing policies
DROP POLICY IF EXISTS "Users see sent and received invitations" ON invitations;
DROP POLICY IF EXISTS "Recipients can update invitation status" ON invitations;

-- Recreate policies using auth.jwt() to get the user's email
-- auth.jwt() returns the JWT claims which includes the email

CREATE POLICY "Users see sent and received invitations"
ON invitations FOR SELECT
USING (
  from_user_id = auth.uid() OR
  to_email = LOWER((auth.jwt() ->> 'email')::text)
);

CREATE POLICY "Recipients can update invitation status"
ON invitations FOR UPDATE
USING (to_email = LOWER((auth.jwt() ->> 'email')::text));
