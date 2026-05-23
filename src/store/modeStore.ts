import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

export type WorkMode = 'research' | 'parttime' | 'fitness'

export type TaskCategory = '读博核心' | '兼职' | '健身' | '生活'

// 模式配置
export const modeConfig: Record<
  WorkMode,
  {
    label: string
    categories: TaskCategory[]
    navItems: { label: string; to: string }[]
    dashboardCards: {
      focusTasks: boolean
      todayEvents: boolean
      habits: boolean
      finance: boolean
      quote: boolean
    }
  }
> = {
  research: {
    label: '研究模式',
    categories: ['读博核心'],
    navItems: [
      { label: '首页', to: '/' },
      { label: '任务', to: '/tasks' },
      { label: '日历', to: '/calendar' },
      { label: '文献', to: '/literature' },
      { label: '写作', to: '/writing' },
      { label: '演示', to: '/presentation' },
    ],
    dashboardCards: {
      focusTasks: true,
      todayEvents: true,
      habits: false,
      finance: false,
      quote: true,
    },
  },
  parttime: {
    label: '兼职模式',
    categories: ['兼职'],
    navItems: [
      { label: '首页', to: '/' },
      { label: '任务', to: '/tasks' },
      { label: '兼职', to: '/part-time' },
    ],
    dashboardCards: {
      focusTasks: true,
      todayEvents: false,
      habits: false,
      finance: true,
      quote: false,
    },
  },
  fitness: {
    label: '健身生活模式',
    categories: ['健身', '生活'],
    navItems: [
      { label: '首页', to: '/' },
      { label: '任务', to: '/tasks' },
      { label: '健身', to: '/fitness' },
    ],
    dashboardCards: {
      focusTasks: true,
      todayEvents: false,
      habits: true,
      finance: false,
      quote: false,
    },
  },
}

type ModeState = {
  currentMode: WorkMode
  setMode: (mode: WorkMode) => void
}

export const useModeStore = create<ModeState>()(
  persist(
    (set) => ({
      currentMode: 'research',
      setMode: (mode) => set({ currentMode: mode }),
    }),
    {
      name: 'phd-dashboard.mode',
      storage: createJSONStorage(() => localStorage),
      version: 1,
    },
  ),
)
