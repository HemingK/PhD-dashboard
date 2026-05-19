import moment from 'moment'
import { useEffect, useMemo, useState } from 'react'

import type { Habit } from '../store/habitsStore'
import { useHabitsStore } from '../store/habitsStore'

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}

type AddHabitModalProps = {
  open: boolean
  onClose: () => void
  onSubmit: (name: string) => void
}

function AddHabitModal({ open, onClose, onSubmit }: AddHabitModalProps) {
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setName('')
      setError('')
    }
  }, [open])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        aria-label="关闭弹窗"
        onClick={onClose}
      />
      <div className="relative w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">自定义习惯</h2>
            <p className="mt-1 text-sm text-slate-600">输入习惯名称后保存。</p>
          </div>
          <button
            type="button"
            className="rounded-md px-2 py-1 text-sm text-slate-600 hover:bg-slate-100"
            onClick={onClose}
          >
            关闭
          </button>
        </div>

        <label className="block">
          <div className="mb-1 text-sm font-medium text-slate-700">习惯名称</div>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
            placeholder="例如：冥想10分钟"
          />
        </label>

        {error ? <div className="mt-2 text-sm text-red-600">{error}</div> : null}

        <div className="mt-4 flex items-center justify-end gap-2">
          <button
            type="button"
            className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm hover:bg-slate-50"
            onClick={onClose}
          >
            取消
          </button>
          <button
            type="button"
            className="rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
            onClick={() => {
              const trimmed = name.trim()
              if (!trimmed) {
                setError('名称不能为空')
                return
              }
              setError('')
              onSubmit(trimmed)
              onClose()
            }}
          >
            添加
          </button>
        </div>
      </div>
    </div>
  )
}

function DayHeader({ date }: { date: string }) {
  const m = moment(date, 'YYYY-MM-DD')
  const day = m.format('ddd') // 周一/周二…
  const dd = m.format('MM/DD')
  return (
    <div className="flex flex-col items-center gap-0.5 text-xs text-slate-600">
      <div className="font-medium text-slate-700">{day}</div>
      <div>{dd}</div>
    </div>
  )
}

function HabitRow(props: {
  habit: Habit
  weekDates: string[]
  isCompleted: (habitId: string, date: string) => boolean
  onToggle: (habitId: string, date: string) => void
}) {
  const { habit, weekDates, isCompleted, onToggle } = props
  return (
    <div className="grid grid-cols-8 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2">
      <div className="col-span-3 min-w-0 sm:col-span-2">
        <div className="truncate text-sm font-medium text-slate-900">{habit.name}</div>
        <div className="mt-0.5 text-xs text-slate-500">{habit.isCustom ? '自定义' : '预设'}</div>
      </div>

      <div className="col-span-5 grid grid-cols-7 gap-2 sm:col-span-6">
        {weekDates.map((d) => {
          const checked = isCompleted(habit.id, d)
          return (
            <button
              key={d}
              type="button"
              className={cn(
                'h-9 w-full rounded-md border text-sm transition-colors',
                checked
                  ? 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
              )}
              onClick={() => onToggle(habit.id, d)}
              aria-label={`${habit.name} ${d}`}
              title={d}
            >
              {checked ? '✓' : ''}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default function Fitness() {
  const habits = useHabitsStore((s) => s.habits)
  const records = useHabitsStore((s) => s.records)
  const addCustomHabit = useHabitsStore((s) => s.addCustomHabit)
  const toggleRecord = useHabitsStore((s) => s.toggleRecord)

  const [addOpen, setAddOpen] = useState(false)

  const weekDates = useMemo(() => {
    const start = moment().startOf('isoWeek') // 周一
    return Array.from({ length: 7 }).map((_, i) => start.clone().add(i, 'day').format('YYYY-MM-DD'))
  }, [])

  const recordMap = useMemo(() => {
    const m = new Map<string, boolean>()
    for (const r of records) {
      m.set(`${r.habitId}|${r.date}`, r.completed)
    }
    return m
  }, [records])

  const isCompleted = (habitId: string, date: string) => recordMap.get(`${habitId}|${date}`) === true

  const today = moment().format('YYYY-MM-DD')
  const todayProgress = useMemo(() => {
    const total = habits.length
    const completed = habits.reduce((acc, h) => acc + (isCompleted(h.id, today) ? 1 : 0), 0)
    const percent = total === 0 ? 0 : Math.round((completed / total) * 100)
    return { total, completed, percent }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [habits, recordMap, today])

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold">健身与习惯追踪</h1>
          <p className="mt-1 text-sm text-slate-600">本周打卡（周一到周日），点击格子切换状态。</p>
        </div>
        <button
          type="button"
          className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
          onClick={() => setAddOpen(true)}
        >
          + 自定义习惯
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold">今日进度</div>
            <div className="mt-1 text-sm text-slate-600">
              {todayProgress.completed} / {todayProgress.total}（{todayProgress.percent}%）
            </div>
          </div>
          <div className="w-48">
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-emerald-600"
                style={{ width: `${todayProgress.percent}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-8 items-end gap-2 px-3 pb-3">
          <div className="col-span-3 sm:col-span-2">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">习惯</div>
          </div>
          <div className="col-span-5 grid grid-cols-7 gap-2 sm:col-span-6">
            {weekDates.map((d) => (
              <DayHeader key={d} date={d} />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2">
          {habits.map((h) => (
            <HabitRow
              key={h.id}
              habit={h}
              weekDates={weekDates}
              isCompleted={isCompleted}
              onToggle={(habitId, date) => toggleRecord(habitId, date)}
            />
          ))}
        </div>
      </div>

      <AddHabitModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSubmit={(name) => addCustomHabit(name)}
      />
    </div>
  )
}

