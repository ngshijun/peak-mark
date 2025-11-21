import { toast } from 'vue-sonner'

export function useToast() {
  return {
    success: (message: string, description?: string) => {
      toast.success(message, { description })
    },
    error: (message: string, description?: string) => {
      toast.error(message, { description })
    },
    info: (message: string, description?: string) => {
      toast.info(message, { description })
    },
    warning: (message: string, description?: string) => {
      toast.warning(message, { description })
    },
    promise: <T>(
      promise: Promise<T>,
      options: {
        loading: string
        success: string | ((data: T) => string)
        error: string | ((error: Error) => string)
      },
    ) => {
      return toast.promise(promise, options)
    },
  }
}
