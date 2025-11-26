/**
 * Production-safe logger utility
 * Prevents sensitive data leaks in production while maintaining dev debugging
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error'

interface LoggerConfig {
  enableConsole: boolean
  minLevel: LogLevel
}

const isDevelopment = import.meta.env.DEV
const isProduction = import.meta.env.PROD

const config: LoggerConfig = {
  enableConsole: isDevelopment,
  minLevel: isDevelopment ? 'debug' : 'error',
}

const logLevels: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
}

function shouldLog(level: LogLevel): boolean {
  return logLevels[level] >= logLevels[config.minLevel]
}

function sanitizeForProduction(data: unknown): unknown {
  if (isDevelopment) return data

  // In production, sanitize sensitive information
  if (data instanceof Error) {
    return {
      name: data.name,
      message: data.message,
      // Omit stack trace in production
    }
  }

  return data
}

export const logger = {
  debug(message: string, ...args: unknown[]): void {
    if (!shouldLog('debug')) return

    if (config.enableConsole) {
      console.debug(`[DEBUG] ${message}`, ...args.map(sanitizeForProduction))
    }
  },

  info(message: string, ...args: unknown[]): void {
    if (!shouldLog('info')) return

    if (config.enableConsole) {
      console.info(`[INFO] ${message}`, ...args.map(sanitizeForProduction))
    }
  },

  warn(message: string, ...args: unknown[]): void {
    if (!shouldLog('warn')) return

    if (config.enableConsole) {
      console.warn(`[WARN] ${message}`, ...args.map(sanitizeForProduction))
    }

    // In production, you would send to error tracking service
    if (isProduction) {
      // TODO: Send to Sentry or similar service
      // Sentry.captureMessage(message, 'warning')
    }
  },

  error(message: string, error?: unknown): void {
    if (!shouldLog('error')) return

    const sanitizedError = sanitizeForProduction(error)

    if (config.enableConsole) {
      console.error(`[ERROR] ${message}`, sanitizedError)
    }

    // In production, send to error tracking service
    if (isProduction && error) {
      // TODO: Send to Sentry or similar service
      // Sentry.captureException(error)
    }
  },
}
