import { NavLink, Route, Routes } from 'react-router-dom'

import ModeSwitcher from './components/ModeSwitcher'
import { modeConfig, useModeStore } from './store/modeStore'
import Calendar from './pages/Calendar'
import Dashboard from './pages/Dashboard'
import Fitness from './pages/Fitness'
import LiteraturePage from './pages/Literature'
import PartTimeJob from './pages/PartTimeJob'
import Presentation from './pages/Presentation'
import Settings from './pages/Settings'
import Tasks from './pages/Tasks'
import Writing from './pages/Writing'
import WritingProject from './pages/WritingProject'

function TopNav() {
  const currentMode = useModeStore((s) => s.currentMode)
  const navItems = modeConfig[currentMode].navItems

  return (
    <header className="border-b bg-white">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
        <div className="flex items-center gap-3">
          <div className="text-sm font-semibold tracking-wide">PhD Dashboard</div>
          <ModeSwitcher />
        </div>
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
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              [
                'rounded-md px-3 py-2 text-sm transition-colors',
                isActive
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900',
              ].join(' ')
            }
          >
            ⚙ 设置
          </NavLink>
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
            <Route path="/" element={<Dashboard />} />
            <Route path="/tasks" element={<Tasks />} />
            <Route path="/calendar" element={<Calendar />} />
            <Route path="/literature" element={<LiteraturePage />} />
            <Route path="/writing" element={<Writing />} />
            <Route path="/writing/:projectId" element={<WritingProject />} />
            <Route path="/presentation" element={<Presentation />} />
            <Route path="/fitness" element={<Fitness />} />
            <Route path="/part-time" element={<PartTimeJob />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>

        <RightSidebar />
      </div>
    </div>
  )
}
