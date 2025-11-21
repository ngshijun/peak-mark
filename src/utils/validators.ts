import { z } from 'zod'

/**
 * Signup form validation schema
 */
export const signupSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  fullName: z.string().min(2, 'Full name must be at least 2 characters'),
  dateOfBirth: z
    .date({
      required_error: 'Date of birth is required',
      invalid_type_error: 'Please enter a valid date',
    })
    .refine(
      (date) => {
        const age = new Date().getFullYear() - date.getFullYear()
        return age >= 5 && age <= 100
      },
      { message: 'Age must be between 5 and 100 years' },
    ),
  role: z.enum(['parent', 'student'], {
    required_error: 'Please select a role',
  }),
})

export type SignupFormData = z.infer<typeof signupSchema>

/**
 * Login form validation schema
 */
export const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
})

export type LoginFormData = z.infer<typeof loginSchema>

/**
 * Profile setup validation schema
 */
export const profileSetupSchema = z.object({
  gradeLevel: z.number().min(1).max(6, 'Grade level must be between 1 and 6'),
})

export type ProfileSetupFormData = z.infer<typeof profileSetupSchema>
