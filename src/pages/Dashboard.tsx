import moment from 'moment'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'

import { useCalendarStore } from '../store/calendarStore'
import { useHabitsStore } from '../store/habitsStore'
import type { Task } from '../store/tasksStore'
import { useTasksStore } from '../store/tasksStore'

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}

function isDueToday(task: Task) {
  // 任务 dueDate 是 YYYY-MM-DD
  const today = moment().format('YYYY-MM-DD')
  return task.dueDate === today
}

export default function Dashboard() {
  const tasks = useTasksStore((s) => s.tasks)
  const events = useCalendarStore((s) => s.events)
  const habits = useHabitsStore((s) => s.habits)
  const habitRecords = useHabitsStore((s) => s.records)

  const todayTasks = useMemo(() => {
    const list = tasks.filter((t) => isDueToday(t))
    return [...list].sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1
      return b.updatedAt - a.updatedAt
    })
  }, [tasks])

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

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">今日概览（任务 + 时间块）。</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className="lg:col-span-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">概览</h2>
              <div className="text-sm text-slate-600">
                今天：{moment().format('YYYY-MM-DD')}
              </div>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="text-sm text-slate-600">今日截止任务</div>
                <div className="mt-1 text-2xl font-semibold">{todayTasks.length}</div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="text-sm text-slate-600">今日已完成</div>
                <div className="mt-1 text-2xl font-semibold">
                  {todayTasks.filter((t) => t.completed).length}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="text-sm text-slate-600">今日时间块</div>
                <div className="mt-1 text-2xl font-semibold">{todayEvents.length}</div>
              </div>
            </div>

            <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm text-slate-600">今日打卡进度</div>
                  <div className="mt-1 text-sm font-medium text-slate-900">
                    {habitTodayProgress.completed} / {habitTodayProgress.total}（{habitTodayProgress.percent}%）
                  </div>
                </div>
                <div className="w-40">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-emerald-600"
                      style={{ width: `${habitTodayProgress.percent}%` }}
                    />
                  </div>
                  <div className="mt-2 text-right text-xs text-slate-600">
                    <Link className="text-blue-600 hover:underline" to="/fitness">
                      去打卡
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <aside className="space-y-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">今日待办</h2>
              <div className="flex items-center gap-2 text-sm">
                <Link className="text-blue-600 hover:underline" to="/tasks">
                  任务
                </Link>
                <span className="text-slate-300">·</span>
                <Link className="text-blue-600 hover:underline" to="/calendar">
                  日历
                </Link>
              </div>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  今日截止任务
                </div>
                {todayTasks.length === 0 ? (
                  <div className="text-sm text-slate-600">今天没有截止任务。</div>
                ) : (
                  <ul className="space-y-2">
                    {todayTasks.slice(0, 6).map((t) => (
                      <li
                        key={t.id}
                        className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2"
                      >
                        <div className="min-w-0">
                          <div
                            className={cn(
                              'truncate text-sm font-medium',
                              t.completed ? 'text-slate-500 line-through' : 'text-slate-900',
                            )}
                          >
                            {t.title}
                          </div>
                          <div className="mt-1 text-xs text-slate-600">
                            {t.category} · {t.priority}优先级
                          </div>
                        </div>
                        <span
                          className={cn(
                            'mt-0.5 inline-flex rounded-full px-2 py-0.5 text-xs',
                            t.completed
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-700',
                          )}
                        >
                          {t.completed ? '已完成' : '未完成'}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  今日时间块
                </div>
                {todayEvents.length === 0 ? (
                  <div className="text-sm text-slate-600">今天没有时间块。</div>
                ) : (
                  <ul className="space-y-2">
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
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
