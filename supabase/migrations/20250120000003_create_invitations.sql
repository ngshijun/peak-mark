-- Create invitations table
CREATE TABLE invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  from_user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  to_email TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('parent', 'student')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'expired')),
  token UUID DEFAULT gen_random_uuid(),
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE invitations ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Any authenticated user can send invitations"
ON invitations FOR INSERT
WITH CHECK (from_user_id = auth.uid());

CREATE POLICY "Users see sent and received invitations"
ON invitations FOR SELECT
USING (
  from_user_id = auth.uid() OR
  to_email = (SELECT email FROM auth.users WHERE id = auth.uid())
);

CREATE POLICY "Recipients can update invitation status"
ON invitations FOR UPDATE
USING (to_email = (SELECT email FROM auth.users WHERE id = auth.uid()));

-- Create indexes
CREATE INDEX idx_invitations_from_user ON invitations(from_user_id);
CREATE INDEX idx_invitations_to_email ON invitations(to_email);
CREATE INDEX idx_invitations_status ON invitations(status);
