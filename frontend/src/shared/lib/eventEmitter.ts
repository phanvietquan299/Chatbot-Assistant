// Simple event emitter for cross-component communication
type EventListener = (...args: any[]) => void

class EventEmitter {
  private listeners: Map<string, Set<EventListener>> = new Map()

  on(event: string, listener: EventListener) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set())
    }
    this.listeners.get(event)!.add(listener)

    // Return unsubscribe function
    return () => {
      this.listeners.get(event)?.delete(listener)
    }
  }

  off(event: string, listener: EventListener) {
    this.listeners.get(event)?.delete(listener)
  }

  emit(event: string, ...args: any[]) {
    this.listeners.get(event)?.forEach((listener) => {
      listener(...args)
    })
  }

  removeAllListeners(event?: string) {
    if (event) {
      this.listeners.delete(event)
    } else {
      this.listeners.clear()
    }
  }
}

// Export singleton instance
export const appEvents = new EventEmitter()

// Event types
export const EVENTS = {
  COURSE_CREATED: 'course:created',
  COURSE_IMPORTED: 'courses:imported',
  COURSE_UPDATED: 'course:updated',
  COURSE_DELETED: 'course:deleted',
  CHAT_SESSIONS_UPDATED: 'chat:sessions-updated',
  QUIZZES_UPDATED: 'quizzes:updated',
} as const
