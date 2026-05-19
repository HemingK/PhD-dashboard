import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

export type Habit = {
  id: string
  name: string
  isCustom: boolean
  createdAt: number
}

export type HabitRecord = {
  habitId: string
  /** YYYY-MM-DD */
  date: string
  completed: boolean
  updatedAt: number
}

type HabitsState = {
  habits: Habit[]
  records: HabitRecord[]
  addCustomHabit: (name: string) => void
  toggleRecord: (habitId: string, date: string) => void
  clearAll: () => void
}

function generateId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

const presetNames = ['跑步', '力量训练', '喝水8杯', '早睡（23:30前）', '读文献30分钟'] as const

function createPresetHabits(): Habit[] {
  const now = Date.now()
  return presetNames.map((name, idx) => ({
    id: `preset-${idx}`,
    name,
    isCustom: false,
    createdAt: now,
  }))
}

export const useHabitsStore = create<HabitsState>()(
  persist(
    (set) => ({
      habits: createPresetHabits(),
      records: [],
      addCustomHabit: (name) =>
        set((state) => {
          const trimmed = name.trim()
          if (!trimmed) return state
          const exists = state.habits.some((h) => h.name === trimmed)
          if (exists) return state
          const habit: Habit = {
            id: generateId(),
            name: trimmed,
            isCustom: true,
            createdAt: Date.now(),
          }
          return { habits: [...state.habits, habit] }
        }),
      toggleRecord: (habitId, date) =>
        set((state) => {
          const now = Date.now()
          const idx = state.records.findIndex((r) => r.habitId === habitId && r.date === date)
          if (idx === -1) {
            return {
              records: [...state.records, { habitId, date, completed: true, updatedAt: now }],
            }
          }
          const current = state.records[idx]
          const next = { ...current, completed: !current.completed, updatedAt: now }
          const records = state.records.slice()
          records[idx] = next
          return { records }
        }),
      clearAll: () => set({ habits: createPresetHabits(), records: [] }),
    }),
    {
      name: 'phd-dashboard.habits',
      storage: createJSONStorage(() => localStorage),
      version: 1,
      migrate: (persisted, version) => {
        // 如果未来结构升级，保留迁移入口；目前直接返回
        if (version === 1) return persisted as HabitsState
        return persisted as HabitsState
      },
      onRehydrateStorage: () => (state) => {
        // 若老数据中 habits 为空，补齐预设习惯
        if (!state) return
        if (!Array.isArray(state.habits) || state.habits.length === 0) {
          state.habits = createPresetHabits()
        }
      },
    },
  ),
)

