/**
 * Application-wide constants
 * Prevents magic numbers and improves maintainability
 */

// Default values
export const DEFAULT_GRADE_LEVEL = 1

// Cache settings
export const CACHE_TTL = 5 * 60 * 1000 // 5 minutes in milliseconds

// Pagination
export const DEFAULT_PAGE_SIZE = 20
export const MAX_PAGE_SIZE = 100

// Retry settings
export const DEFAULT_MAX_RETRIES = 3
export const DEFAULT_RETRY_DELAY = 1000 // 1 second

// Session settings
export const SESSION_TIMEOUT = 30 * 60 * 1000 // 30 minutes

// Performance thresholds
export const VIRTUAL_SCROLL_THRESHOLD = 100 // Enable virtual scrolling for lists with 100+ items

// Image settings
export const MAX_IMAGE_SIZE = 5 * 1024 * 1024 // 5 MB
export const SUPPORTED_IMAGE_FORMATS = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']

// Validation
export const MIN_PASSWORD_LENGTH = 8
export const MAX_PASSWORD_LENGTH = 128
export const MIN_QUESTION_LENGTH = 1
export const MAX_QUESTION_LENGTH = 1000
