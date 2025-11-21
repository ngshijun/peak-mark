import { supabase } from '@/lib/supabase'
import type { Database } from '@/types/database.types'

type Invitation = Database['public']['Tables']['invitations']['Row']
type InvitationInsert = Database['public']['Tables']['invitations']['Insert']
type InvitationUpdate = Database['public']['Tables']['invitations']['Update']

export const invitationService = {
  /**
   * Send an invitation from a parent to a student email
   */
  async sendInvitation(toEmail: string, role: 'parent' | 'student'): Promise<Invitation> {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    // Check if already linked with this email
    const isLinked = await this.isAlreadyLinked(toEmail)
    if (isLinked) {
      throw new Error('You are already linked with this user')
    }

    // Set expiration to 7 days from now
    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + 7)

    const { data, error } = await supabase
      .from('invitations')
      .insert({
        from_user_id: user.id,
        to_email: toEmail.toLowerCase().trim(),
        role: role,
        status: 'pending',
        expires_at: expiresAt.toISOString(),
      })
      .select()
      .single()

    if (error) throw error
    return data
  },

  /**
   * Get all invitations sent by the current user
   */
  async getSentInvitations(): Promise<Invitation[]> {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    const { data, error } = await supabase
      .from('invitations')
      .select('*')
      .eq('from_user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) throw error
    return data || []
  },

  /**
   * Get all invitations received by the current user's email
   */
  async getReceivedInvitations(): Promise<Invitation[]> {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user || !user.email) throw new Error('User not authenticated')

    const { data, error } = await supabase
      .from('invitations')
      .select('*')
      .eq('to_email', user.email.toLowerCase())
      .order('created_at', { ascending: false })

    if (error) throw error
    return data || []
  },

  /**
   * Get a specific invitation by ID
   */
  async getInvitation(invitationId: string): Promise<Invitation> {
    const { data, error } = await supabase
      .from('invitations')
      .select('*')
      .eq('id', invitationId)
      .single()

    if (error) throw error
    return data
  },

  /**
   * Get invitation by token (for email links)
   */
  async getInvitationByToken(token: string): Promise<Invitation> {
    const { data, error } = await supabase
      .from('invitations')
      .select('*')
      .eq('token', token)
      .single()

    if (error) throw error
    return data
  },

  /**
   * Accept an invitation
   */
  async acceptInvitation(invitationId: string): Promise<void> {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    // Get the invitation
    const invitation = await this.getInvitation(invitationId)

    // Verify invitation is for this user's email
    if (invitation.to_email.toLowerCase() !== user.email?.toLowerCase()) {
      throw new Error('This invitation is not for you')
    }

    // Check if invitation is still valid
    if (invitation.status !== 'pending') {
      throw new Error('This invitation is no longer valid')
    }

    if (new Date(invitation.expires_at) < new Date()) {
      throw new Error('This invitation has expired')
    }

    // Update invitation status
    const { error: updateError } = await supabase
      .from('invitations')
      .update({ status: 'accepted' })
      .eq('id', invitationId)

    if (updateError) throw updateError

    // Create parent-student link based on invitation direction
    // If invitation role is 'student', the sender is parent
    // If invitation role is 'parent', the sender is student
    if (invitation.role === 'student') {
      // Parent invited student - create link with parent as sender
      const { error: linkError } = await supabase.from('parent_student_links').insert({
        parent_id: invitation.from_user_id,
        student_id: user.id,
      })

      if (linkError) throw linkError
    } else {
      // Student invited parent - create link with student as sender
      const { error: linkError } = await supabase.from('parent_student_links').insert({
        parent_id: user.id,
        student_id: invitation.from_user_id,
      })

      if (linkError) throw linkError
    }

    // Delete the invitation after successful linking
    const { error: deleteError } = await supabase
      .from('invitations')
      .delete()
      .eq('id', invitationId)

    if (deleteError) console.error('Failed to delete invitation:', deleteError)
  },

  /**
   * Reject an invitation
   */
  async rejectInvitation(invitationId: string): Promise<void> {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    // Get the invitation
    const invitation = await this.getInvitation(invitationId)

    // Verify invitation is for this user's email
    if (invitation.to_email.toLowerCase() !== user.email?.toLowerCase()) {
      throw new Error('This invitation is not for you')
    }

    // Update invitation status
    const { error } = await supabase
      .from('invitations')
      .update({ status: 'rejected' })
      .eq('id', invitationId)

    if (error) throw error
  },

  /**
   * Cancel a sent invitation
   */
  async cancelInvitation(invitationId: string): Promise<void> {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    // Verify the invitation was sent by this user
    const { error } = await supabase
      .from('invitations')
      .update({ status: 'expired' })
      .eq('id', invitationId)
      .eq('from_user_id', user.id)

    if (error) throw error
  },

  /**
   * Check if an email already has a pending invitation
   */
  async hasPendingInvitation(toEmail: string): Promise<boolean> {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    const { data, error } = await supabase
      .from('invitations')
      .select('id')
      .eq('from_user_id', user.id)
      .eq('to_email', toEmail.toLowerCase().trim())
      .eq('status', 'pending')
      .gt('expires_at', new Date().toISOString())
      .limit(1)

    if (error) throw error
    return (data?.length || 0) > 0
  },

  /**
   * Delete an invitation (only for expired/cancelled invitations sent by user)
   */
  async deleteInvitation(invitationId: string): Promise<void> {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    const { error } = await supabase
      .from('invitations')
      .delete()
      .eq('id', invitationId)
      .eq('from_user_id', user.id)

    if (error) throw error
  },

  /**
   * Check if the current user is already linked with someone by email
   */
  async isAlreadyLinked(email: string): Promise<boolean> {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    // Get the profile ID for the target email
    const { data: targetProfile } = await supabase
      .from('profiles')
      .select('id')
      .eq('email', email.toLowerCase().trim())
      .single()

    if (!targetProfile) return false

    // Check if there's an existing link in either direction
    const { data: links } = await supabase
      .from('parent_student_links')
      .select('id')
      .or(
        `and(parent_id.eq.${user.id},student_id.eq.${targetProfile.id}),and(parent_id.eq.${targetProfile.id},student_id.eq.${user.id})`,
      )
      .limit(1)

    return (links?.length || 0) > 0
  },
}
