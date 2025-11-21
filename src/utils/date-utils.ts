/**
 * Calculate the current grade level (1-6) based on date of birth
 * Assumes Year 1 starts at age 6
 */
export function calculateGradeLevel(dob: Date): number {
  const today = new Date()
  const birthDate = new Date(dob)

  let age = today.getFullYear() - birthDate.getFullYear()
  const monthDiff = today.getMonth() - birthDate.getMonth()

  // Adjust age if birthday hasn't occurred this year
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--
  }

  // Calculate grade level (1-6)
  // Assuming Year 1 starts at age 6, Year 2 at age 7, etc.
  const gradeLevel = age - 5

  // Clamp between 1 and 6
  return Math.max(1, Math.min(6, gradeLevel))
}

/**
 * Validate that a date of birth is reasonable
 * (between 5 and 18 years old for students)
 */
export function isValidStudentDOB(dob: Date): boolean {
  const age = new Date().getFullYear() - new Date(dob).getFullYear()
  return age >= 5 && age <= 18
}

/**
 * Format date for display
 */
export function formatDate(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

/**
 * Format date to YYYY-MM-DD for database
 */
export function formatDateForDB(date: Date): string {
  return date.toISOString().split('T')[0] ?? ''
}
