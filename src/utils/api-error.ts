/**
 * Custom error class for API-related errors
 * Provides consistent error handling across the application
 */
export class ApiError extends Error {
  constructor(
    message: string,
    public code: string = 'UNKNOWN_ERROR',
    public statusCode?: number,
    public details?: unknown,
  ) {
    super(message)
    this.name = 'ApiError'

    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (typeof (Error as any).captureStackTrace === 'function') {
      ;(Error as any).captureStackTrace(this, ApiError)
    }
  }

  /**
   * Create an ApiError from a Supabase error
   */
  static fromSupabaseError(error: any): ApiError {
    return new ApiError(
      error.message || 'An unknown error occurred',
      error.code || 'SUPABASE_ERROR',
      error.statusCode,
      error,
    )
  }

  /**
   * Check if an error is an ApiError
   */
  static isApiError(error: unknown): error is ApiError {
    return error instanceof ApiError
  }
}
