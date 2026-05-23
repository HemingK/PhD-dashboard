import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

export type ChecklistItem = {
  id: string
  title: string
  done: boolean
  isCustom: boolean
  createdAt: number
  updatedAt: number
}

export type PresentationProject = {
  id: string
  title: string
  occasion: string
  /** YYYY-MM-DD */
  date: string
  pptLink: string
  /** 上传的 PPT 文件 ID（关联 uploads 目录） */
  pptFileId: string
  /** 上传的 PPT 文件名 */
  pptFileName: string
  expectedMinutes: number
  practiceCount: number
  checklist: ChecklistItem[]
  createdAt: number
  updatedAt: number
}

type ProjectInput = Omit<PresentationProject, 'id' | 'createdAt' | 'updatedAt' | 'checklist'> & {
  checklist?: ChecklistItem[]
}
type UpdateProjectInput = Partial<Omit<PresentationProject, 'id' | 'createdAt'>> & { id: string }

type PresentationState = {
  projects: PresentationProject[]

  addProject: (input: ProjectInput) => void
  updateProject: (input: UpdateProjectInput) => void
  deleteProject: (id: string) => void

  toggleChecklist: (projectId: string, itemId: string) => void
  addChecklistItem: (projectId: string, title: string) => void
  updateChecklistItem: (projectId: string, itemId: string, title: string) => void
  deleteChecklistItem: (projectId: string, itemId: string) => void

  clearAll: () => void
}

function generateId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

function presetChecklist(): ChecklistItem[] {
  const now = Date.now()
  const presets = ['开场白设计', '每页过渡句', '提问预设', '时间控制备注'] as const
  return presets.map((t, idx) => ({
    id: `preset-${idx}`,
    title: t,
    done: false,
    isCustom: false,
    createdAt: now,
    updatedAt: now,
  }))
}

export const usePresentationStore = create<PresentationState>()(
  persist(
    (set) => ({
      projects: [],

      addProject: (input) =>
        set((s) => {
          const now = Date.now()
          const p: PresentationProject = {
            id: generateId(),
            title: input.title.trim(),
            occasion: input.occasion ?? '',
            date: input.date,
            pptLink: input.pptLink ?? '',
            pptFileId: input.pptFileId ?? '',
            pptFileName: input.pptFileName ?? '',
            expectedMinutes: Math.max(0, Math.floor(input.expectedMinutes)),
            practiceCount: Math.max(0, Math.floor(input.practiceCount)),
            checklist: input.checklist?.length ? input.checklist : presetChecklist(),
            createdAt: now,
            updatedAt: now,
          }
          return { projects: [p, ...s.projects] }
        }),

      updateProject: (input) =>
        set((s) => {
          const now = Date.now()
          return {
            projects: s.projects.map((p) =>
              p.id === input.id
                ? {
                    ...p,
                    ...input,
                    title: input.title ? input.title.trim() : p.title,
                    expectedMinutes:
                      input.expectedMinutes === undefined
                        ? p.expectedMinutes
                        : Math.max(0, Math.floor(input.expectedMinutes)),
                    practiceCount:
                      input.practiceCount === undefined ? p.practiceCount : Math.max(0, Math.floor(input.practiceCount)),
                    updatedAt: now,
                  }
                : p,
            ),
          }
        }),

      deleteProject: (id) =>
        set((s) => ({
          projects: s.projects.filter((p) => p.id !== id),
        })),

      toggleChecklist: (projectId, itemId) =>
        set((s) => {
          const now = Date.now()
          return {
            projects: s.projects.map((p) =>
              p.id === projectId
                ? {
                    ...p,
                    updatedAt: now,
                    checklist: p.checklist.map((it) =>
                      it.id === itemId ? { ...it, done: !it.done, updatedAt: now } : it,
                    ),
                  }
                : p,
            ),
          }
        }),

      addChecklistItem: (projectId, title) =>
        set((s) => {
          const t = title.trim()
          if (!t) return s
          const now = Date.now()
          return {
            projects: s.projects.map((p) =>
              p.id === projectId
                ? {
                    ...p,
                    updatedAt: now,
                    checklist: [
                      ...p.checklist,
                      { id: generateId(), title: t, done: false, isCustom: true, createdAt: now, updatedAt: now },
                    ],
                  }
                : p,
            ),
          }
        }),

      updateChecklistItem: (projectId, itemId, title) =>
        set((s) => {
          const now = Date.now()
          const t = title.trim()
          if (!t) return s
          return {
            projects: s.projects.map((p) =>
              p.id === projectId
                ? {
                    ...p,
                    updatedAt: now,
                    checklist: p.checklist.map((it) =>
                      it.id === itemId ? { ...it, title: t, updatedAt: now } : it,
                    ),
                  }
                : p,
            ),
          }
        }),

      deleteChecklistItem: (projectId, itemId) =>
        set((s) => {
          const now = Date.now()
          return {
            projects: s.projects.map((p) =>
              p.id === projectId
                ? {
                    ...p,
                    updatedAt: now,
                    checklist: p.checklist.filter((it) => it.id !== itemId),
                  }
                : p,
            ),
          }
        }),

      clearAll: () => set({ projects: [] }),
    }),
    {
      name: 'phd-dashboard.presentation',
      storage: createJSONStorage(() => localStorage),
      version: 1,
    },
  ),
)

export function getChecklistProgress(project: PresentationProject) {
  const total = project.checklist.length
  const done = project.checklist.filter((x) => x.done).length
  return { done, total }
}

