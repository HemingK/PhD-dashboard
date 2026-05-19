import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

export type ReadingStatus = '未读' | '已读' | '精读'

export type Literature = {
  id: string
  title: string
  authors: string
  venue: string
  year?: number
  doi: string
  abstract: string
  status: ReadingStatus
  importance: 1 | 2 | 3 | 4 | 5
  notes: string
  /** 本地上传 PDF 的 fileId（由后端返回） */
  pdfId?: string
  /** 原始文件名（展示用） */
  pdfName?: string
  relatedTaskIds?: string[]
  createdAt: number
  updatedAt: number
}

type LiteratureInput = Omit<Literature, 'id' | 'createdAt' | 'updatedAt'>
type UpdateLiteratureInput = Partial<Omit<Literature, 'id' | 'createdAt'>> & { id: string }

type LiteratureState = {
  items: Literature[]
  add: (input: LiteratureInput) => void
  update: (input: UpdateLiteratureInput) => void
  remove: (id: string) => void
  clearAll: () => void
}

function generateId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export const useLiteratureStore = create<LiteratureState>()(
  persist(
    (set) => ({
      items: [],
      add: (input) =>
        set((state) => {
          const now = Date.now()
          const item: Literature = {
            id: generateId(),
            title: input.title.trim(),
            authors: input.authors ?? '',
            venue: input.venue ?? '',
            year: input.year,
            doi: input.doi ?? '',
            abstract: input.abstract ?? '',
            status: input.status,
            importance: input.importance,
            notes: input.notes ?? '',
            pdfId: input.pdfId,
            pdfName: input.pdfName,
            relatedTaskIds: input.relatedTaskIds ?? [],
            createdAt: now,
            updatedAt: now,
          }
          return { items: [item, ...state.items] }
        }),
      update: (input) =>
        set((state) => {
          const now = Date.now()
          return {
            items: state.items.map((x) =>
              x.id === input.id
                ? {
                    ...x,
                    ...input,
                    title: input.title ? input.title.trim() : x.title,
                    updatedAt: now,
                  }
                : x,
            ),
          }
        }),
      remove: (id) =>
        set((state) => ({
          items: state.items.filter((x) => x.id !== id),
        })),
      clearAll: () => set({ items: [] }),
    }),
    {
      name: 'phd-dashboard.literature',
      storage: createJSONStorage(() => localStorage),
      version: 1,
    },
  ),
)
