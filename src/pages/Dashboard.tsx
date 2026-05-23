import moment from 'moment'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { modeConfig, useModeStore } from '../store/modeStore'
import { useCalendarStore } from '../store/calendarStore'
import { useHabitsStore } from '../store/habitsStore'
import { useFinanceStore } from '../store/financeStore'
import { useTasksStore } from '../store/tasksStore'

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}

const quotes = [
  '专注于今天能推进的一小步，时间会为你放大复利。',
  '论文不是一口气写出来的，是一段段写出来的。',
  '先完成，再完美。',
  '把目标拆到今天，把今天过成最好的一天。',
  '你每天坚持的微小习惯，会在某一天反过来拯救你。',
  '不必等灵感，先写下第一句。',
  '持续输出，比偶尔爆发更强大。',
] as const

function pickQuoteForToday() {
  const key = moment().format('YYYY-MM-DD')
  // 简单 hash，保证“每天固定一句”，第二天自动变化
  let hash = 0
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0
  return quotes[hash % quotes.length]
}

export default function Dashboard() {
  const tasks = useTasksStore((s) => s.tasks)
  const events = useCalendarStore((s) => s.events)
  const habits = useHabitsStore((s) => s.habits)
  const habitRecords = useHabitsStore((s) => s.records)
  const financeRecords = useFinanceStore((s) => s.records)

  const currentMode = useModeStore((s) => s.currentMode)
  const { dashboardCards: cards } = modeConfig[currentMode]

  const todayEvents = useMemo(() => {
    const startOfDay = moment().startOf('day')
    const endOfDay = moment().endOf('day')
    const list = events.filter((e) => {
      const s = moment(e.start)
      const en = moment(e.end)
      // 与今天有交集即可
      return en.isAfter(startOfDay) && s.isBefore(endOfDay)
    })
    return [...list].sort((a, b) => a.start.localeCompare(b.start))
  }, [events])

  const modeCategories = modeConfig[currentMode].categories

  const focusTasks = useMemo(() => {
    return tasks
      .filter((t) => modeCategories.includes(t.category) && t.priority === '高' && !t.completed)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 3)
  }, [tasks, modeCategories])

  const habitTodayProgress = useMemo(() => {
    const today = moment().format('YYYY-MM-DD')
    const map = new Map<string, boolean>()
    for (const r of habitRecords) {
      if (r.date === today) map.set(r.habitId, r.completed)
    }
    const total = habits.length
    const completed = habits.reduce((acc, h) => acc + (map.get(h.id) ? 1 : 0), 0)
    const percent = total === 0 ? 0 : Math.round((completed / total) * 100)
    return { total, completed, percent }
  }, [habits, habitRecords])

  const weekFinance = useMemo(() => {
    const start = moment().startOf('isoWeek') // 周一
    const days = Array.from({ length: 7 }).map((_, i) => start.clone().add(i, 'day'))
    const weekStart = days[0].format('YYYY-MM-DD')
    const weekEnd = days[6].format('YYYY-MM-DD')

    const list = financeRecords.filter((r) => r.date >= weekStart && r.date <= weekEnd)

    const byDay = new Map<string, { income: number; expense: number }>()
    for (const d of days) {
      byDay.set(d.format('YYYY-MM-DD'), { income: 0, expense: 0 })
    }
    for (const r of list) {
      const bucket = byDay.get(r.date)
      if (!bucket) continue
      if (r.type === '收入') bucket.income += r.amount
      else bucket.expense += r.amount
    }

    const series = days.map((d) => {
      const key = d.format('YYYY-MM-DD')
      const b = byDay.get(key) ?? { income: 0, expense: 0 }
      return {
        date: key,
        label: d.format('MM/DD'),
        income: Math.round(b.income * 100) / 100,
        expense: Math.round(b.expense * 100) / 100,
      }
    })

    const totalIncome = series.reduce((sum, x) => sum + x.income, 0)
    const totalExpense = series.reduce((sum, x) => sum + x.expense, 0)
    const hasData = list.length > 0

    return {
      series,
      hasData,
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense,
    }
  }, [financeRecords])

  const quote = useMemo(() => pickQuoteForToday(), [])

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            今天：{moment().format('YYYY-MM-DD')} · 聚合概览（任务 / 日历 / 习惯 / 财务）
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* 今日重点任务 */}
        {cards.focusTasks && (
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold">今日重点任务</h2>
              <Link className="text-sm text-blue-600 hover:underline" to="/tasks">
                去任务 →
              </Link>
            </div>
            <p className="mt-1 text-sm text-slate-600">高优先级且未完成（最多 3 条）。</p>

            {focusTasks.length === 0 ? (
              <div className="mt-4 text-sm text-slate-600">当前模式下暂无数据，请切换模式或添加任务。</div>
            ) : (
              <ul className="mt-4 space-y-2">
                {focusTasks.map((t) => (
                  <li key={t.id} className="rounded-lg border border-slate-200 bg-white px-3 py-2">
                    <div className="truncate text-sm font-medium text-slate-900">{t.title}</div>
                    <div className="mt-1 text-xs text-slate-600">
                      分类：{t.category} · 截止：{t.dueDate}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {/* 今日日程 */}
        {cards.todayEvents && (
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold">今日日程</h2>
              <Link className="text-sm text-blue-600 hover:underline" to="/calendar">
                去日历 →
              </Link>
            </div>
            <p className="mt-1 text-sm text-slate-600">今天的时间块（按时间排序）。</p>

            {todayEvents.length === 0 ? (
              <div className="mt-4 text-sm text-slate-600">暂无数据。</div>
            ) : (
              <ul className="mt-4 space-y-2">
                {todayEvents.slice(0, 6).map((e) => (
                  <li
                    key={e.id}
                    className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-slate-900">{e.title}</div>
                      <div className="mt-1 text-xs text-slate-600">
                        {moment(e.start).format('HH:mm')} - {moment(e.end).format('HH:mm')}
                      </div>
                    </div>
                    <span
                      className={cn(
                        'mt-1 h-3 w-3 shrink-0 rounded-full',
                        e.color === 'green'
                          ? 'bg-emerald-600'
                          : e.color === 'purple'
                            ? 'bg-purple-600'
                            : e.color === 'amber'
                              ? 'bg-amber-600'
                              : e.color === 'red'
                                ? 'bg-red-600'
                                : 'bg-blue-600',
                      )}
                      aria-label="颜色"
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {/* 习惯打卡进度 */}
        {cards.habits && (
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold">习惯打卡进度</h2>
              <Link className="text-sm text-blue-600 hover:underline" to="/fitness">
                去打卡 →
              </Link>
            </div>
            <p className="mt-1 text-sm text-slate-600">今日已完成 / 总习惯数。</p>

            <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm text-slate-600">今日</div>
                  <div className="mt-1 text-xl font-semibold text-slate-900">
                    {habitTodayProgress.completed} / {habitTodayProgress.total}
                  </div>
                  <div className="mt-1 text-sm text-slate-600">{habitTodayProgress.percent}%</div>
                </div>
                <div className="w-40">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-emerald-600"
                      style={{ width: `${habitTodayProgress.percent}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 本周收支概况（图表） */}
        {cards.finance && (
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold">本周收支概况</h2>
              <Link className="text-sm text-blue-600 hover:underline" to="/part-time">
                去兼职/财务 →
              </Link>
            </div>
            <p className="mt-1 text-sm text-slate-600">周一到周日（收入/支出）。</p>

            {!weekFinance.hasData ? (
              <div className="mt-4 rounded-lg border border-dashed border-slate-300 p-10 text-center text-slate-600">
                暂无数据。你可以在「兼职/财务」里添加收支记录。
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                    <div className="text-sm text-slate-600">本周总收入</div>
                    <div className="mt-1 text-xl font-semibold text-emerald-700">
                      {weekFinance.totalIncome.toFixed(2)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                    <div className="text-sm text-slate-600">本周总支出</div>
                    <div className="mt-1 text-xl font-semibold text-red-700">
                      {weekFinance.totalExpense.toFixed(2)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                    <div className="text-sm text-slate-600">本周结余</div>
                    <div
                      className={cn(
                        'mt-1 text-xl font-semibold',
                        weekFinance.balance >= 0 ? 'text-slate-900' : 'text-red-700',
                      )}
                    >
                      {weekFinance.balance.toFixed(2)}
                    </div>
                  </div>
                </div>

                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={weekFinance.series} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="label" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="income" name="收入" fill="#059669" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="expense" name="支出" fill="#dc2626" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </section>
        )}

        {/* 激励名言 */}
        {cards.quote && (
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-semibold">激励名言</h2>
            <p className="mt-1 text-sm text-slate-600">每日更新。</p>
            <blockquote className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-slate-800">
              "{quote}"
            </blockquote>
          </section>
        )}
      </div>
    </div>
  )
}
