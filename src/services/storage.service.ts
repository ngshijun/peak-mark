import { supabase } from '@/lib/supabase'

export const storageService = {
  /**
   * Upload a question image to Supabase Storage
   * @param file - The image file to upload
   * @param questionId - The ID of the question (used for file naming)
   * @returns The public URL of the uploaded image
   */
  async uploadQuestionImage(file: File, questionId: string): Promise<string> {
    // Generate a unique filename
    const fileExt = file.name.split('.').pop()
    const fileName = `${questionId}-${Date.now()}.${fileExt}`
    const filePath = `${fileName}`

    // Upload the file
    const { data, error } = await supabase.storage.from('question-images').upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    })

    if (error) {
      throw error
    }

    // Get the public URL
    const {
      data: { publicUrl },
    } = supabase.storage.from('question-images').getPublicUrl(data.path)

    return publicUrl
  },

  /**
   * Delete a question image from Supabase Storage
   * @param imageUrl - The public URL of the image to delete
   */
  async deleteQuestionImage(imageUrl: string): Promise<void> {
    // Extract the file path from the URL
    const url = new URL(imageUrl)
    const pathParts = url.pathname.split('/question-images/')
    if (pathParts.length < 2 || !pathParts[1]) {
      throw new Error('Invalid image URL')
    }
    const filePath: string = pathParts[1]

    const { error } = await supabase.storage.from('question-images').remove([filePath])

    if (error) {
      throw error
    }
  },

  /**
   * Update a question image (delete old and upload new)
   * @param file - The new image file
   * @param questionId - The ID of the question
   * @param oldImageUrl - The URL of the old image to delete (optional)
   * @returns The public URL of the new uploaded image
   */
  async updateQuestionImage(file: File, questionId: string, oldImageUrl?: string): Promise<string> {
    // Delete old image if it exists
    if (oldImageUrl) {
      try {
        await this.deleteQuestionImage(oldImageUrl)
      } catch (error) {
        console.warn('Failed to delete old image:', error)
        // Continue with upload even if deletion fails
      }
    }

    // Upload new image
    return await this.uploadQuestionImage(file, questionId)
  },

  /**
   * Upload an avatar image to Supabase Storage
   * @param file - The image file to upload
   * @param userId - The ID of the user (used for file naming)
   * @returns The public URL of the uploaded avatar
   */
  async uploadAvatar(file: File, userId: string): Promise<string> {
    // Generate a unique filename with user folder structure
    const fileExt = file.name.split('.').pop()
    const fileName = `${Date.now()}.${fileExt}`
    const filePath = `${userId}/${fileName}`

    // Upload the file
    const { data, error } = await supabase.storage.from('avatars').upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    })

    if (error) {
      throw error
    }

    // Get the public URL
    const {
      data: { publicUrl },
    } = supabase.storage.from('avatars').getPublicUrl(data.path)

    return publicUrl
  },

  /**
   * Delete an avatar image from Supabase Storage
   * @param imageUrl - The public URL of the avatar to delete
   */
  async deleteAvatar(imageUrl: string): Promise<void> {
    // Extract the file path from the URL
    const url = new URL(imageUrl)
    const pathParts = url.pathname.split('/avatars/')
    if (pathParts.length < 2 || !pathParts[1]) {
      throw new Error('Invalid avatar URL')
    }
    const filePath: string = pathParts[1]

    const { error } = await supabase.storage.from('avatars').remove([filePath])

    if (error) {
      throw error
    }
  },

  /**
   * Update an avatar (delete old and upload new)
   * @param file - The new avatar file
   * @param userId - The ID of the user
   * @param oldAvatarUrl - The URL of the old avatar to delete (optional)
   * @returns The public URL of the new uploaded avatar
   */
  async updateAvatar(file: File, userId: string, oldAvatarUrl?: string): Promise<string> {
    // Delete old avatar if it exists
    if (oldAvatarUrl) {
      try {
        await this.deleteAvatar(oldAvatarUrl)
      } catch (error) {
        console.warn('Failed to delete old avatar:', error)
        // Continue with upload even if deletion fails
      }
    }

    // Upload new avatar
    return await this.uploadAvatar(file, userId)
  },
}
