import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

export type CalendarEventColor = 'blue' | 'green' | 'purple' | 'amber' | 'red'

export type CalendarEvent = {
  id: string
  title: string
  /** ISO 时间字符串 */
  start: string
  /** ISO 时间字符串 */
  end: string
  color: CalendarEventColor
  createdAt: number
  updatedAt: number
}

type EventInput = Omit<CalendarEvent, 'id' | 'createdAt' | 'updatedAt'>
type UpdateEventInput = Partial<Omit<CalendarEvent, 'id' | 'createdAt'>> & { id: string }

type CalendarState = {
  events: CalendarEvent[]
  addEvent: (input: EventInput) => void
  updateEvent: (input: UpdateEventInput) => void
  deleteEvent: (id: string) => void
  clearAll: () => void
}

function generateId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export const useCalendarStore = create<CalendarState>()(
  persist(
    (set) => ({
      events: [],
      addEvent: (input) =>
        set((state) => {
          const now = Date.now()
          const e: CalendarEvent = {
            id: generateId(),
            title: input.title.trim(),
            start: input.start,
            end: input.end,
            color: input.color,
            createdAt: now,
            updatedAt: now,
          }
          return { events: [e, ...state.events] }
        }),
      updateEvent: (input) =>
        set((state) => {
          const now = Date.now()
          return {
            events: state.events.map((e) =>
              e.id === input.id
                ? {
                    ...e,
                    ...input,
                    title: input.title ? input.title.trim() : e.title,
                    updatedAt: now,
                  }
                : e,
            ),
          }
        }),
      deleteEvent: (id) =>
        set((state) => ({
          events: state.events.filter((e) => e.id !== id),
        })),
      clearAll: () => set({ events: [] }),
    }),
    {
      name: 'phd-dashboard.calendar-events',
      storage: createJSONStorage(() => localStorage),
      version: 1,
    },
  ),
)

