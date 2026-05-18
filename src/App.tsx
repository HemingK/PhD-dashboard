import { NavLink, Route, Routes } from 'react-router-dom'

import CalendarPage from './pages/CalendarPage'
import FitnessPage from './pages/FitnessPage'
import HomePage from './pages/HomePage'
import PapersPage from './pages/PapersPage'
import PartTimePage from './pages/PartTimePage'
import PresentationPage from './pages/PresentationPage'
import TasksPage from './pages/TasksPage'
import WritingPage from './pages/WritingPage'

type NavItem = { label: string; to: string }

const navItems: NavItem[] = [
  { label: '首页', to: '/' },
  { label: '任务', to: '/tasks' },
  { label: '日历', to: '/calendar' },
  { label: '文献', to: '/papers' },
  { label: '写作', to: '/writing' },
  { label: '演示', to: '/presentation' },
  { label: '健身', to: '/fitness' },
  { label: '兼职', to: '/part-time' },
]

function TopNav() {
  return (
    <header className="border-b bg-white">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
        <div className="text-sm font-semibold tracking-wide">PhD Dashboard</div>
        <nav className="flex flex-wrap items-center gap-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                [
                  'rounded-md px-3 py-2 text-sm transition-colors',
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900',
                ].join(' ')
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  )
}

function RightSidebar() {
  return (
    <aside className="w-64 shrink-0 border-l bg-white">
      <div className="p-4">
        <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
          快速操作
        </div>
        <button
          type="button"
          className="w-full rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
          onClick={() => {
            // TODO: 后续可弹出快速添加表单
            window.alert('快速添加：待实现')
          }}
        >
          + 快速添加
        </button>
      </div>
    </aside>
  )
}

export default function App() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <TopNav />

      <div className="mx-auto flex h-[calc(100vh-3.5rem)] max-w-6xl overflow-hidden">
        <main className="flex-1 overflow-auto p-6">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/tasks" element={<TasksPage />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/papers" element={<PapersPage />} />
            <Route path="/writing" element={<WritingPage />} />
            <Route path="/presentation" element={<PresentationPage />} />
            <Route path="/fitness" element={<FitnessPage />} />
            <Route path="/part-time" element={<PartTimePage />} />
          </Routes>
        </main>

        <RightSidebar />
      </div>
    </div>
  )
}

