import moment from 'moment'
import { useRef, useState } from 'react'

import { useModeStore } from '../store/modeStore'
import { useTasksStore } from '../store/tasksStore'
import { useCalendarStore } from '../store/calendarStore'
import { useHabitsStore } from '../store/habitsStore'
import { usePartTimeStore } from '../store/partTimeStore'
import { useFinanceStore } from '../store/financeStore'
import { useLiteratureStore } from '../store/literatureStore'
import { useWritingStore } from '../store/writingStore'
import { usePresentationStore } from '../store/presentationStore'

/* eslint-disable @typescript-eslint/no-explicit-any */

// ─── 导出 ───────────────────────────────────────────

function exportAllData() {
  const tasks = useTasksStore.getState().tasks
  const events = useCalendarStore.getState().events
  const habits = useHabitsStore.getState().habits
  const habitRecords = useHabitsStore.getState().records
  const partTimeTasks = usePartTimeStore.getState().tasks
  const transactions = useFinanceStore.getState().records
  const literature = useLiteratureStore.getState().items
  const writingProjects = useWritingStore.getState().projects
  const writingChapters = useWritingStore.getState().chapters
  const writingDaily = useWritingStore.getState().daily
  const writingDrafts = useWritingStore.getState().drafts
  const presentations = usePresentationStore.getState().projects
  const currentMode = useModeStore.getState().currentMode

  const data = {
    _version: 1,
    _exportedAt: new Date().toISOString(),
    currentMode,
    tasks,
    events,
    habits,
    habitRecords,
    partTimeTasks,
    transactions,
    literature,
    writingProjects,
    writingChapters,
    writingDaily,
    writingDrafts,
    presentations,
  }

  const json = JSON.stringify(data, null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `phd_backup_${moment().format('YYYY-MM-DD')}.json`
  a.click()
  URL.revokeObjectURL(url)
}

// ─── 导入 ───────────────────────────────────────────

function validateImportData(data: any): string | null {
  if (!data || typeof data !== 'object') return '文件内容不是有效的 JSON 对象'
  if (!Array.isArray(data.tasks)) return '缺少 tasks 字段'
  if (!Array.isArray(data.events)) return '缺少 events 字段'
  if (!Array.isArray(data.habits)) return '缺少 habits 字段'
  if (!Array.isArray(data.habitRecords)) return '缺少 habitRecords 字段'
  if (!Array.isArray(data.partTimeTasks)) return '缺少 partTimeTasks 字段'
  if (!Array.isArray(data.transactions)) return '缺少 transactions 字段'
  if (!Array.isArray(data.literature)) return '缺少 literature 字段'
  if (!Array.isArray(data.writingProjects)) return '缺少 writingProjects 字段'
  if (!Array.isArray(data.presentations)) return '缺少 presentations 字段'
  return null
}

function importData(data: any) {
  // 直接写入 localStorage，利用 Zustand persist 的机制自动恢复
  const stores: Record<string, any> = {
    'phd-dashboard.tasks': data.tasks,
    'phd-dashboard.calendar': data.events,
    'phd-dashboard.habits': { state: { habits: data.habits, records: data.habitRecords }, version: 1 },
    'phd-dashboard.parttime': data.partTimeTasks,
    'phd-dashboard.finance': data.transactions,
    'phd-dashboard.literature': data.literature,
    'phd-dashboard.writing': {
      state: {
        projects: data.writingProjects ?? [],
        chapters: data.writingChapters ?? [],
        daily: data.writingDaily ?? [],
        drafts: data.writingDrafts ?? {},
      },
      version: 1,
    },
    'phd-dashboard.presentation': data.presentations,
    'phd-dashboard.mode': { state: { currentMode: data.currentMode ?? 'research' }, version: 1 },
  }

  for (const [key, value] of Object.entries(stores)) {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // ignore
    }
  }
}

// ─── 周报生成 ───────────────────────────────────────

function generateWeeklyReport() {
  const weekStart = moment().startOf('isoWeek')
  const weekEnd = moment().endOf('isoWeek')
  const weekStartStr = weekStart.format('YYYY-MM-DD')
  const weekEndStr = weekEnd.format('YYYY-MM-DD')

  // 1. 本周完成任务（按分类统计）
  const tasks = useTasksStore.getState().tasks
  const completedByCategory: Record<string, number> = {}
  for (const t of tasks) {
    if (t.completed && t.updatedAt >= weekStart.valueOf() && t.updatedAt <= weekEnd.valueOf()) {
      completedByCategory[t.category] = (completedByCategory[t.category] || 0) + 1
    }
  }
  const totalCompleted = Object.values(completedByCategory).reduce((a, b) => a + b, 0)

  // 2. 本周阅读文献数量（新添加的或标记为已读的）
  const literature = useLiteratureStore.getState().items
  const newOrReadLit = literature.filter(
    (l) =>
      (l.createdAt >= weekStart.valueOf() && l.createdAt <= weekEnd.valueOf()) ||
      (l.updatedAt >= weekStart.valueOf() &&
        l.updatedAt <= weekEnd.valueOf() &&
        l.status !== '未读'),
  )

  // 3. 本周写作字数增量
  const writingDaily = useWritingStore.getState().daily
  let weeklyWords = 0
  for (const d of writingDaily) {
    if (d.date >= weekStartStr && d.date <= weekEndStr) {
      weeklyWords += d.delta || 0
    }
  }

  // 4. 本周演讲练习次数
  const presentations = usePresentationStore.getState().projects
  let practiceCount = 0
  for (const p of presentations) {
    if (p.updatedAt >= weekStart.valueOf() && p.updatedAt <= weekEnd.valueOf() && p.practiceCount > 0) {
      practiceCount += p.practiceCount
    }
  }

  // 5. 本周习惯打卡完成率
  const habits = useHabitsStore.getState().habits
  const habitRecords = useHabitsStore.getState().records
  const days = Array.from({ length: 7 }).map((_, i) => weekStart.clone().add(i, 'day').format('YYYY-MM-DD'))
  let totalChecks = 0
  let completedChecks = 0
  for (const day of days) {
    for (const h of habits) {
      totalChecks++
      const record = habitRecords.find((r) => r.habitId === h.id && r.date === day)
      if (record?.completed) completedChecks++
    }
  }
  const habitRate = totalChecks > 0 ? Math.round((completedChecks / totalChecks) * 100) : 0

  // 6. 本周兼职收入
  const transactions = useFinanceStore.getState().records
  const weekIncome = transactions
    .filter((r) => r.type === '收入' && r.date >= weekStartStr && r.date <= weekEndStr)
    .reduce((sum, r) => sum + r.amount, 0)

  // 生成报告文本
  const lines: string[] = [
    `📋 PhD Dashboard 周报`,
    `📅 ${weekStartStr} ~ ${weekEndStr}`,
    ``,
    `✅ 本周完成任务：${totalCompleted} 项`,
  ]

  if (totalCompleted > 0) {
    for (const [cat, count] of Object.entries(completedByCategory)) {
      lines.push(`   · ${cat}：${count} 项`)
    }
  }

  lines.push(
    ``,
    `📚 本周阅读文献：${newOrReadLit.length} 篇`,
    `✍️ 本周写作字数：${weeklyWords.toLocaleString()} 字`,
    `🎤 本周演讲练习：${practiceCount} 次`,
    `💪 本周习惯打卡完成率：${habitRate}%`,
    `💰 本周兼职收入：¥${weekIncome.toFixed(2)}`,
    ``,
    `---`,
    `由 PhD Dashboard 自动生成`,
  )

  return lines.join('\n')
}

// ─── 页面组件 ───────────────────────────────────────

export default function Settings() {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [importMsg, setImportMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const [report, setReport] = useState('')

  const handleExport = () => {
    exportAllData()
  }

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setImportMsg(null)

    const reader = new FileReader()
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target?.result as string)
        const err = validateImportData(data)
        if (err) {
          setImportMsg({ type: 'err', text: `校验失败：${err}` })
          return
        }
        importData(data)
        setImportMsg({ type: 'ok', text: '导入成功！页面将在 2 秒后自动刷新。' })
        setTimeout(() => window.location.reload(), 2000)
      } catch {
        setImportMsg({ type: 'err', text: '文件解析失败，请确认是有效的 JSON 文件。' })
      }
    }
    reader.readAsText(file)
    // 重置 input 以允许重复选择同一文件
    e.target.value = ''
  }

  const handleWeeklyReport = () => {
    setReport(generateWeeklyReport())
  }

  const handleCopyReport = () => {
    navigator.clipboard.writeText(report).then(() => {
      setImportMsg({ type: 'ok', text: '周报已复制到剪贴板！' })
      setTimeout(() => setImportMsg(null), 2000)
    })
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">设置</h1>
        <p className="mt-1 text-sm text-slate-600">数据管理、周报生成、部署准备。</p>
      </div>

      {/* 导出所有数据 */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold">导出所有数据</h2>
        <p className="mt-1 text-sm text-slate-600">
          将所有 store 数据导出为一个 JSON 文件，可用于备份或迁移。
        </p>
        <button
          type="button"
          className="mt-4 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          onClick={handleExport}
        >
          📥 导出所有数据
        </button>
      </section>

      {/* 导入数据 */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold">导入数据</h2>
        <p className="mt-1 text-sm text-slate-600">
          选择之前导出的 JSON 文件，恢复所有数据。导入后将自动刷新页面。
        </p>
        <div className="mt-4 flex items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50">
            📤 选择 JSON 文件
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={handleImport}
            />
          </label>
        </div>
        {importMsg && (
          <div
            className={`mt-3 rounded-md px-4 py-2 text-sm ${
              importMsg.type === 'ok'
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-red-50 text-red-700'
            }`}
          >
            {importMsg.text}
          </div>
        )}
      </section>

      {/* 生成本周周报 */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold">生成本周周报</h2>
        <p className="mt-1 text-sm text-slate-600">
          基于本周数据自动生成总结，包括任务完成、文献阅读、写作进度、演讲练习、习惯打卡和兼职收入。
        </p>
        <button
          type="button"
          className="mt-4 rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          onClick={handleWeeklyReport}
        >
          📊 生成本周周报
        </button>

        {report && (
          <div className="mt-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-slate-700">周报预览</span>
              <button
                type="button"
                className="rounded-md border border-slate-200 bg-white px-3 py-1 text-xs hover:bg-slate-50"
                onClick={handleCopyReport}
              >
                📋 复制
              </button>
            </div>
            <pre className="mt-2 whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-800">
              {report}
            </pre>
          </div>
        )}
      </section>

      {/* 部署准备 */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold">部署到 Vercel</h2>
        <p className="mt-1 text-sm text-slate-600">
          项目已配置好 vercel.json，可直接部署为静态站点。
        </p>
        <ol className="mt-4 list-inside list-decimal space-y-2 text-sm text-slate-700">
          <li>将代码推送到 GitHub 仓库（确保 vercel.json 在根目录）。</li>
          <li>登录 <span className="font-medium text-blue-600">vercel.com</span>，点击 "New Project"。</li>
          <li>选择导入该 GitHub 仓库。</li>
          <li>使用默认配置（Framework Preset: Vite），点击 "Deploy"。</li>
          <li>部署完成后即可通过 Vercel 提供的域名访问。</li>
        </ol>
        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
          <div className="text-xs font-medium text-slate-500">注意事项</div>
          <ul className="mt-2 space-y-1 text-xs text-slate-600">
            <li>• 当前后端（server/server.js）不会被部署，仅前端静态页面。</li>
            <li>• 文件上传功能需要单独的后端服务（如 Vercel Serverless Functions）。</li>
            <li>• 所有数据存储在浏览器 localStorage 中，清除浏览器数据会丢失。</li>
            <li>• 建议定期使用「导出所有数据」功能进行备份。</li>
          </ul>
        </div>
      </section>
    </div>
  )
}
