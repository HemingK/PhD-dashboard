import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

export type TaskPriority = '高' | '中' | '低'
export type TaskCategory = '读博核心' | '兼职' | '健身' | '生活'

export type Task = {
  id: string
  title: string
  priority: TaskPriority
  category: TaskCategory
  /** ISO 日期字符串：YYYY-MM-DD */
  dueDate: string
  completed: boolean
  createdAt: number
  updatedAt: number
}

type TaskInput = Omit<Task, 'id' | 'completed' | 'createdAt' | 'updatedAt'>

type UpdateTaskInput = Partial<Omit<Task, 'id' | 'createdAt'>> & { id: string }

type TasksState = {
  tasks: Task[]
  addTask: (input: TaskInput) => void
  updateTask: (input: UpdateTaskInput) => void
  deleteTask: (id: string) => void
  toggleCompleted: (id: string) => void
  clearAll: () => void
}

function generateId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export const useTasksStore = create<TasksState>()(
  persist(
    (set) => ({
      tasks: [],
      addTask: (input) =>
        set((state) => {
          const now = Date.now()
          const task: Task = {
            id: generateId(),
            title: input.title.trim(),
            priority: input.priority,
            category: input.category,
            dueDate: input.dueDate,
            completed: false,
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
      toggleCompleted: (id) =>
        set((state) => {
          const now = Date.now()
          return {
            tasks: state.tasks.map((t) =>
              t.id === id ? { ...t, completed: !t.completed, updatedAt: now } : t,
            ),
          }
        }),
      clearAll: () => set({ tasks: [] }),
    }),
    {
      name: 'phd-dashboard.tasks',
      storage: createJSONStorage(() => localStorage),
      version: 1,
    },
  ),
)

