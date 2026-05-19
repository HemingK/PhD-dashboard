import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

export type FinanceType = '收入' | '支出'
export type FinanceCategory = '兼职' | '餐饮' | '书籍' | '其他'

export type FinanceRecord = {
  id: string
  amount: number
  type: FinanceType
  category: FinanceCategory
  /** YYYY-MM-DD */
  date: string
  note: string
  createdAt: number
  updatedAt: number
}

type RecordInput = Omit<FinanceRecord, 'id' | 'createdAt' | 'updatedAt'>
type UpdateRecordInput = Partial<Omit<FinanceRecord, 'id' | 'createdAt'>> & { id: string }

type FinanceState = {
  records: FinanceRecord[]
  addRecord: (input: RecordInput) => void
  updateRecord: (input: UpdateRecordInput) => void
  deleteRecord: (id: string) => void
  clearAll: () => void
}

function generateId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

function normalizeAmount(v: number) {
  if (!Number.isFinite(v)) return 0
  // 保留 2 位小数
  return Math.round(v * 100) / 100
}

export const useFinanceStore = create<FinanceState>()(
  persist(
    (set) => ({
      records: [],
      addRecord: (input) =>
        set((state) => {
          const now = Date.now()
          const record: FinanceRecord = {
            id: generateId(),
            amount: normalizeAmount(Math.abs(input.amount)),
            type: input.type,
            category: input.category,
            date: input.date,
            note: input.note ?? '',
            createdAt: now,
            updatedAt: now,
          }
          return { records: [record, ...state.records] }
        }),
      updateRecord: (input) =>
        set((state) => {
          const now = Date.now()
          return {
            records: state.records.map((r) =>
              r.id === input.id
                ? {
                    ...r,
                    ...input,
                    amount: input.amount === undefined ? r.amount : normalizeAmount(Math.abs(input.amount)),
                    note: input.note === undefined ? r.note : input.note,
                    updatedAt: now,
                  }
                : r,
            ),
          }
        }),
      deleteRecord: (id) =>
        set((state) => ({
          records: state.records.filter((r) => r.id !== id),
        })),
      clearAll: () => set({ records: [] }),
    }),
    {
      name: 'phd-dashboard.finance',
      storage: createJSONStorage(() => localStorage),
      version: 1,
    },
  ),
)

