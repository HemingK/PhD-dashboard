import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

export type PartTimeStatus = '未完成' | '已完成'

export type PartTimeTask = {
  id: string
  title: string
  hours: number
  hourlyRate: number
  status: PartTimeStatus
  createdAt: number
  updatedAt: number
  completedAt?: number
}

type TaskInput = Omit<PartTimeTask, 'id' | 'status' | 'createdAt' | 'updatedAt' | 'completedAt'>
type UpdateTaskInput = Partial<Omit<PartTimeTask, 'id' | 'createdAt'>> & { id: string }

type PartTimeState = {
  tasks: PartTimeTask[]
  addTask: (input: TaskInput) => void
  updateTask: (input: UpdateTaskInput) => void
  deleteTask: (id: string) => void
  markCompleted: (id: string) => PartTimeTask | null
  toggleCompleted: (id: string) => PartTimeTask | null
  clearAll: () => void
}

function generateId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

function normalizeMoney(v: number) {
  if (!Number.isFinite(v)) return 0
  return Math.round(v * 100) / 100
}

function normalizeHours(v: number) {
  if (!Number.isFinite(v)) return 0
  return Math.round(v * 100) / 100
}

export const usePartTimeStore = create<PartTimeState>()(
  persist(
    (set, get) => ({
      tasks: [],
      addTask: (input) =>
        set((state) => {
          const now = Date.now()
          const task: PartTimeTask = {
            id: generateId(),
            title: input.title.trim(),
            hours: normalizeHours(input.hours),
            hourlyRate: normalizeMoney(input.hourlyRate),
            status: '未完成',
            createdAt: now,
            updatedAt: now,
          }
          return { tasks: [task, ...state.tasks] }
        }),
      updateTask: (input) =>
        set((state) => {
          const now = Date.now()
          return {
            tasks: state.tasks.map((t) =>
              t.id === input.id
                ? {
                    ...t,
                    ...input,
                    title: input.title ? input.title.trim() : t.title,
                    hours: input.hours === undefined ? t.hours : normalizeHours(input.hours),
                    hourlyRate:
                      input.hourlyRate === undefined ? t.hourlyRate : normalizeMoney(input.hourlyRate),
                    updatedAt: now,
                  }
                : t,
            ),
          }
        }),
      deleteTask: (id) =>
        set((state) => ({
          tasks: state.tasks.filter((t) => t.id !== id),
        })),
      markCompleted: (id) => {
        const task = get().tasks.find((t) => t.id === id) ?? null
        if (!task) return null
        if (task.status === '已完成') return task
        const now = Date.now()
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === id
              ? {
                  ...t,
                  status: '已完成',
                  completedAt: now,
                  updatedAt: now,
                }
              : t,
          ),
        }))
        return { ...task, status: '已完成', completedAt: now, updatedAt: now }
      },
      toggleCompleted: (id) => {
        const task = get().tasks.find((t) => t.id === id) ?? null
        if (!task) return null
        const now = Date.now()
        const nextStatus: PartTimeStatus = task.status === '已完成' ? '未完成' : '已完成'
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === id
              ? {
                  ...t,
                  status: nextStatus,
                  completedAt: nextStatus === '已完成' ? now : undefined,
                  updatedAt: now,
                }
              : t,
          ),
        }))
        return {
          ...task,
          status: nextStatus,
          completedAt: nextStatus === '已完成' ? now : undefined,
          updatedAt: now,
        }
      },
      clearAll: () => set({ tasks: [] }),
    }),
    {
      name: 'phd-dashboard.parttime',
      storage: createJSONStorage(() => localStorage),
      version: 1,
    },
  ),
)

