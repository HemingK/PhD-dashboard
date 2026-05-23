import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

export type WritingChapter = {
  id: string
  projectId: string
  title: string
  targetWords: number
  currentWords: number
  /** 用于树形结构：可选父章节 */
  parentId?: string
  order: number
  createdAt: number
  updatedAt: number
}

export type WritingDailyRecord = {
  projectId: string
  /** YYYY-MM-DD */
  date: string
  delta: number
  updatedAt: number
}

export type WritingProject = {
  id: string
  title: string
  targetWords: number
  /** 非章节部分累计字数（来自“记录今日写作字数”） */
  extraWords: number
  /** YYYY-MM-DD */
  dueDate: string
  relatedLiteratureIds: string[]
  createdAt: number
  updatedAt: number
}

type ProjectInput = Omit<WritingProject, 'id' | 'createdAt' | 'updatedAt' | 'extraWords'> & {
  extraWords?: number
}
type UpdateProjectInput = Partial<Omit<WritingProject, 'id' | 'createdAt'>> & { id: string }

type ChapterInput = Omit<WritingChapter, 'id' | 'createdAt' | 'updatedAt' | 'order'> & { order?: number }
type UpdateChapterInput = Partial<Omit<WritingChapter, 'id' | 'createdAt'>> & { id: string }

type WritingState = {
  projects: WritingProject[]
  chapters: WritingChapter[]
  daily: WritingDailyRecord[]
  drafts: Record<string, string>

  addProject: (input: ProjectInput) => string
  updateProject: (input: UpdateProjectInput) => void
  deleteProject: (projectId: string) => void

  addChapter: (input: ChapterInput) => string
  updateChapter: (input: UpdateChapterInput) => void
  deleteChapter: (chapterId: string) => void

  addTodayDelta: (projectId: string, delta: number, date?: string) => void

  setDraft: (projectId: string, markdown: string) => void
  clearAll: () => void
}

function generateId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

function n2(v: number) {
  if (!Number.isFinite(v)) return 0
  return Math.round(v * 100) / 100
}

export const useWritingStore = create<WritingState>()(
  persist(
    (set) => ({
      projects: [],
      chapters: [],
      daily: [],
      drafts: {},

      addProject: (input) => {
        const now = Date.now()
        const id = generateId()
        const project: WritingProject = {
          id,
          title: input.title.trim(),
          targetWords: Math.max(0, Math.floor(input.targetWords)),
          extraWords: Math.max(0, Math.floor(input.extraWords ?? 0)),
          dueDate: input.dueDate,
          relatedLiteratureIds: input.relatedLiteratureIds ?? [],
          createdAt: now,
          updatedAt: now,
        }
        set((s) => ({ projects: [project, ...s.projects] }))
        return id
      },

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
                    targetWords:
                      input.targetWords === undefined ? p.targetWords : Math.max(0, Math.floor(input.targetWords)),
                    extraWords:
                      input.extraWords === undefined ? p.extraWords : Math.max(0, Math.floor(input.extraWords)),
                    updatedAt: now,
                  }
                : p,
            ),
          }
        }),

      deleteProject: (projectId) =>
        set((s) => {
          const { [projectId]: _removed, ...restDrafts } = s.drafts
          return {
            projects: s.projects.filter((p) => p.id !== projectId),
            chapters: s.chapters.filter((c) => c.projectId !== projectId),
            daily: s.daily.filter((d) => d.projectId !== projectId),
            drafts: restDrafts,
          }
        }),

      addChapter: (input) => {
        const now = Date.now()
        const id = generateId()
        set((s) => {
          const siblings = s.chapters.filter(
            (c) => c.projectId === input.projectId && (c.parentId ?? '') === (input.parentId ?? ''),
          )
          const maxOrder = siblings.reduce((m, c) => Math.max(m, c.order), 0)
          const chapter: WritingChapter = {
            id,
            projectId: input.projectId,
            title: input.title.trim(),
            targetWords: Math.max(0, Math.floor(input.targetWords)),
            currentWords: Math.max(0, Math.floor(input.currentWords)),
            parentId: input.parentId,
            order: input.order ?? maxOrder + 1,
            createdAt: now,
            updatedAt: now,
          }
          return { chapters: [...s.chapters, chapter] }
        })
        return id
      },

      updateChapter: (input) =>
        set((s) => {
          const now = Date.now()
          return {
            chapters: s.chapters.map((c) =>
              c.id === input.id
                ? {
                    ...c,
                    ...input,
                    title: input.title ? input.title.trim() : c.title,
                    targetWords:
                      input.targetWords === undefined ? c.targetWords : Math.max(0, Math.floor(input.targetWords)),
                    currentWords:
                      input.currentWords === undefined ? c.currentWords : Math.max(0, Math.floor(input.currentWords)),
                    updatedAt: now,
                  }
                : c,
            ),
          }
        }),

      deleteChapter: (chapterId) =>
        set((s) => {
          // 删除节点及其所有子节点（递归）
          const toDelete = new Set<string>()
          const stack = [chapterId]
          while (stack.length) {
            const id = stack.pop()!
            toDelete.add(id)
            s.chapters.forEach((c) => {
              if (c.parentId === id) stack.push(c.id)
            })
          }
          return { chapters: s.chapters.filter((c) => !toDelete.has(c.id)) }
        }),

      addTodayDelta: (projectId, delta, date) =>
        set((s) => {
          const d = date ?? new Date().toISOString().slice(0, 10)
          const now = Date.now()
          const idx = s.daily.findIndex((x) => x.projectId === projectId && x.date === d)
          const add = Math.max(0, Math.floor(delta))
          const daily = s.daily.slice()
          if (idx === -1) {
            daily.push({ projectId, date: d, delta: add, updatedAt: now })
          } else {
            daily[idx] = { ...daily[idx], delta: n2(daily[idx].delta + add), updatedAt: now }
          }
          return {
            daily,
            projects: s.projects.map((p) =>
              p.id === projectId ? { ...p, extraWords: p.extraWords + add, updatedAt: now } : p,
            ),
          }
        }),

      setDraft: (projectId, markdown) =>
        set((s) => ({
          drafts: { ...s.drafts, [projectId]: markdown },
        })),

      clearAll: () => set({ projects: [], chapters: [], daily: [], drafts: {} }),
    }),
    {
      name: 'phd-dashboard.writing',
      storage: createJSONStorage(() => localStorage),
      version: 1,
    },
  ),
)

export function getProjectCurrentWords(projectId: string, chapters: WritingChapter[], projects: WritingProject[]) {
  const p = projects.find((x) => x.id === projectId)
  const extra = p?.extraWords ?? 0
  const sumChapters = chapters
    .filter((c) => c.projectId === projectId)
    .reduce((sum, c) => sum + (Number.isFinite(c.currentWords) ? c.currentWords : 0), 0)
  return Math.max(0, Math.floor(sumChapters + extra))
}
