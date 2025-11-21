import { reactive } from 'vue'

// Global state that persists across all component instances and re-mounts
const openStates = reactive<Record<string, boolean>>({})

export function useSidebarState() {
  function isOpen(key: string): boolean {
    return openStates[key] ?? false
  }

  function setOpen(key: string, value: boolean) {
    openStates[key] = value
  }

  function initializeIfNeeded(key: string, defaultValue: boolean) {
    if (!(key in openStates)) {
      openStates[key] = defaultValue
    }
  }

  return {
    openStates,
    isOpen,
    setOpen,
    initializeIfNeeded,
  }
}
