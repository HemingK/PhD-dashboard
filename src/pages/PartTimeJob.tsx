import moment from 'moment'
import { useEffect, useMemo, useState } from 'react'

import type { FinanceCategory, FinanceRecord, FinanceType } from '../store/financeStore'
import { useFinanceStore } from '../store/financeStore'
import type { PartTimeTask } from '../store/partTimeStore'
import { usePartTimeStore } from '../store/partTimeStore'

type TabKey = '兼职任务' | '收支记录'

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}

function safeNumber(v: string) {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

function money(n: number) {
  return (Math.round(n * 100) / 100).toFixed(2)
}

const categories: FinanceCategory[] = ['兼职', '餐饮', '书籍', '其他']
const types: FinanceType[] = ['收入', '支出']

type EditTaskModalProps = {
  open: boolean
  task: PartTimeTask | null
  onClose: () => void
  onSubmit: (data: { title: string; hours: number; hourlyRate: number }) => void
}

function EditTaskModal({ open, task, onClose, onSubmit }: EditTaskModalProps) {
  const [title, setTitle] = useState('')
  const [hours, setHours] = useState('1')
  const [hourlyRate, setHourlyRate] = useState('0')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open || !task) return
    setTitle(task.title)
    setHours(String(task.hours))
    setHourlyRate(String(task.hourlyRate))
    setError('')
  }, [open, task?.id])

  if (!open || !task) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full max-w-lg rounded-xl bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">编辑兼职任务</h2>
            <p className="mt-1 text-sm text-slate-600">修改标题、工时或时薪。</p>
          </div>
          <button
            type="button"
            className="rounded-md px-2 py-1 text-sm text-slate-600 hover:bg-slate-100"
            onClick={onClose}
          >
            关闭
          </button>
        </div>

        <div className="space-y-4">
          <label className="block">
            <div className="mb-1 text-sm font-medium text-slate-700">标题</div>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
            />
          </label>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <div className="mb-1 text-sm font-medium text-slate-700">预估工时</div>
              <input
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
                inputMode="decimal"
              />
            </label>
            <label className="block">
              <div className="mb-1 text-sm font-medium text-slate-700">时薪</div>
              <input
                value={hourlyRate}
                onChange={(e) => setHourlyRate(e.target.value)}
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
                inputMode="decimal"
              />
            </label>
          </div>

          {error ? <div className="text-sm text-red-600">{error}</div> : null}

          <div className="flex items-center justify-end gap-2 pt-2">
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
                if (!title.trim()) {
                  setError('标题不能为空')
                  return
                }
                const h = safeNumber(hours)
                const r = safeNumber(hourlyRate)
                if (h <= 0) {
                  setError('工时必须大于 0')
                  return
                }
                if (r < 0) {
                  setError('时薪不能为负数')
                  return
                }
                setError('')
                onSubmit({ title: title.trim(), hours: h, hourlyRate: r })
              }}
            >
              保存
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

type EditRecordModalProps = {
  open: boolean
  record: FinanceRecord | null
  onClose: () => void
  onSubmit: (data: Omit<FinanceRecord, 'id' | 'createdAt' | 'updatedAt'>) => void
}

function EditRecordModal({ open, record, onClose, onSubmit }: EditRecordModalProps) {
  const [amount, setAmount] = useState('0')
  const [type, setType] = useState<FinanceType>('收入')
  const [category, setCategory] = useState<FinanceCategory>('其他')
  const [date, setDate] = useState(moment().format('YYYY-MM-DD'))
  const [note, setNote] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open || !record) return
    setAmount(String(record.amount))
    setType(record.type)
    setCategory(record.category)
    setDate(record.date)
    setNote(record.note ?? '')
    setError('')
  }, [open, record?.id])

  if (!open || !record) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full max-w-lg rounded-xl bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">编辑收支记录</h2>
            <p className="mt-1 text-sm text-slate-600">修改金额、类型、分类等信息。</p>
          </div>
          <button
            type="button"
            className="rounded-md px-2 py-1 text-sm text-slate-600 hover:bg-slate-100"
            onClick={onClose}
          >
            关闭
          </button>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <div className="mb-1 text-sm font-medium text-slate-700">金额</div>
              <input
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
                inputMode="decimal"
              />
            </label>
            <label className="block">
              <div className="mb-1 text-sm font-medium text-slate-700">日期</div>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <div className="mb-1 text-sm font-medium text-slate-700">类型</div>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as FinanceType)}
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
              >
                {types.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <div className="mb-1 text-sm font-medium text-slate-700">分类</div>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as FinanceCategory)}
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <div className="mb-1 text-sm font-medium text-slate-700">备注</div>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
              placeholder="可选"
            />
          </label>

          {error ? <div className="text-sm text-red-600">{error}</div> : null}

          <div className="flex items-center justify-end gap-2 pt-2">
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
                const a = safeNumber(amount)
                if (a <= 0) {
                  setError('金额必须大于 0')
                  return
                }
                if (!date) {
                  setError('请选择日期')
                  return
                }
                setError('')
                onSubmit({
                  amount: a,
                  type,
                  category,
                  date,
                  note,
                })
              }}
            >
              保存
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function PartTimeJob() {
  const [tab, setTab] = useState<TabKey>('兼职任务')

  const tasks = usePartTimeStore((s) => s.tasks)
  const addTask = usePartTimeStore((s) => s.addTask)
  const updateTask = usePartTimeStore((s) => s.updateTask)
  const deleteTask = usePartTimeStore((s) => s.deleteTask)
  const markCompleted = usePartTimeStore((s) => s.markCompleted)

  const records = useFinanceStore((s) => s.records)
  const addRecord = useFinanceStore((s) => s.addRecord)
  const updateRecord = useFinanceStore((s) => s.updateRecord)
  const deleteRecord = useFinanceStore((s) => s.deleteRecord)

  const [newTitle, setNewTitle] = useState('')
  const [newHours, setNewHours] = useState('1')
  const [newRate, setNewRate] = useState('0')
  const [taskError, setTaskError] = useState('')

  const [editTask, setEditTask] = useState<PartTimeTask | null>(null)
  const [editRecord, setEditRecord] = useState<FinanceRecord | null>(null)

  const [recAmount, setRecAmount] = useState('0')
  const [recType, setRecType] = useState<FinanceType>('支出')
  const [recCategory, setRecCategory] = useState<FinanceCategory>('餐饮')
  const [recDate, setRecDate] = useState(moment().format('YYYY-MM-DD'))
  const [recNote, setRecNote] = useState('')
  const [recError, setRecError] = useState('')

  const monthSummary = useMemo(() => {
    const start = moment().startOf('month')
    const end = moment().endOf('month')
    const monthRecords = records.filter((r) => {
      const d = moment(r.date, 'YYYY-MM-DD')
      return d.isSameOrAfter(start, 'day') && d.isSameOrBefore(end, 'day')
    })
    const income = monthRecords
      .filter((r) => r.type === '收入')
      .reduce((sum, r) => sum + r.amount, 0)
    const expense = monthRecords
      .filter((r) => r.type === '支出')
      .reduce((sum, r) => sum + r.amount, 0)
    return { income, expense, balance: income - expense }
  }, [records])

  const sortedTasks = useMemo(() => {
    return [...tasks].sort((a, b) => {
      const aDone = a.status === '已完成'
      const bDone = b.status === '已完成'
      if (aDone !== bDone) return aDone ? 1 : -1
      return b.updatedAt - a.updatedAt
    })
  }, [tasks])

  const sortedRecords = useMemo(() => {
    return [...records].sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date)
      return b.updatedAt - a.updatedAt
    })
  }, [records])

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold">兼职 / 财务</h1>
          <p className="mt-1 text-sm text-slate-600">兼职任务完成后可自动生成一笔兼职收入。</p>
        </div>

        <div className="flex rounded-lg border border-slate-200 bg-white p-1">
          {(['兼职任务', '收支记录'] as const).map((k) => (
            <button
              key={k}
              type="button"
              className={cn(
                'rounded-md px-3 py-2 text-sm',
                tab === k ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100',
              )}
              onClick={() => setTab(k)}
            >
              {k}
            </button>
          ))}
        </div>
      </div>

      {tab === '兼职任务' ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <section className="lg:col-span-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold">任务列表</h2>
                <div className="text-sm text-slate-600">共 {tasks.length} 条</div>
              </div>

              {sortedTasks.length === 0 ? (
                <div className="mt-4 rounded-lg border border-dashed border-slate-300 p-8 text-center text-slate-600">
                  暂无兼职任务。右侧添加一个吧。
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {sortedTasks.map((t) => {
                    const income = t.hours * t.hourlyRate
                    return (
                      <div
                        key={t.id}
                        className={cn(
                          'rounded-xl border p-4 shadow-sm',
                          t.status === '已完成'
                            ? 'border-emerald-200 bg-emerald-50/30'
                            : 'border-slate-200 bg-white',
                        )}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0">
                            <div
                              className={cn(
                                'truncate text-base font-semibold',
                                t.status === '已完成' ? 'text-slate-500 line-through' : 'text-slate-900',
                              )}
                            >
                              {t.title}
                            </div>
                            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                              <span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-700 ring-1 ring-inset ring-slate-200">
                                预估工时：{t.hours}
                              </span>
                              <span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-700 ring-1 ring-inset ring-slate-200">
                                时薪：{money(t.hourlyRate)}
                              </span>
                              <span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-700 ring-1 ring-inset ring-slate-200">
                                预计收入：{money(income)}
                              </span>
                              <span
                                className={cn(
                                  'rounded-full px-2 py-1 text-xs ring-1 ring-inset',
                                  t.status === '已完成'
                                    ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
                                    : 'bg-amber-50 text-amber-800 ring-amber-600/20',
                                )}
                              >
                                {t.status}
                              </span>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-sm hover:bg-slate-50"
                              onClick={() => setEditTask(t)}
                            >
                              编辑
                            </button>
                            <button
                              type="button"
                              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-sm hover:bg-slate-50"
                              onClick={() => {
                                const ok = window.confirm(`确定删除「${t.title}」吗？`)
                                if (ok) deleteTask(t.id)
                              }}
                            >
                              删除
                            </button>
                            <button
                              type="button"
                              className={cn(
                                'rounded-md px-2 py-1 text-sm font-medium',
                                t.status === '已完成'
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-blue-600 text-white hover:bg-blue-700',
                              )}
                              disabled={t.status === '已完成'}
                              onClick={() => {
                                const updated = markCompleted(t.id)
                                if (!updated) return
                                // 自动记一笔收入（只在首次标记完成时触发；store 已保证不会重复改变状态）
                                if (t.status !== '已完成') {
                                  addRecord({
                                    amount: updated.hours * updated.hourlyRate,
                                    type: '收入',
                                    category: '兼职',
                                    date: moment().format('YYYY-MM-DD'),
                                    note: `兼职任务：${updated.title}`,
                                  })
                                }
                              }}
                            >
                              标记完成
                            </button>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </section>

          <aside className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-base font-semibold">添加兼职任务</h2>
              <p className="mt-1 text-sm text-slate-600">填写标题、工时和时薪。</p>

              <div className="mt-4 space-y-3">
                <label className="block">
                  <div className="mb-1 text-sm font-medium text-slate-700">标题</div>
                  <input
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
                    placeholder="例如：家教 2h"
                  />
                </label>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
                  <label className="block">
                    <div className="mb-1 text-sm font-medium text-slate-700">预估工时</div>
                    <input
                      value={newHours}
                      onChange={(e) => setNewHours(e.target.value)}
                      className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
                      inputMode="decimal"
                    />
                  </label>
                  <label className="block">
                    <div className="mb-1 text-sm font-medium text-slate-700">时薪</div>
                    <input
                      value={newRate}
                      onChange={(e) => setNewRate(e.target.value)}
                      className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
                      inputMode="decimal"
                    />
                  </label>
                </div>

                {taskError ? <div className="text-sm text-red-600">{taskError}</div> : null}

                <button
                  type="button"
                  className="w-full rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
                  onClick={() => {
                    if (!newTitle.trim()) {
                      setTaskError('标题不能为空')
                      return
                    }
                    const h = safeNumber(newHours)
                    const r = safeNumber(newRate)
                    if (h <= 0) {
                      setTaskError('工时必须大于 0')
                      return
                    }
                    if (r < 0) {
                      setTaskError('时薪不能为负数')
                      return
                    }
                    setTaskError('')
                    addTask({ title: newTitle.trim(), hours: h, hourlyRate: r })
                    setNewTitle('')
                    setNewHours('1')
                    setNewRate('0')
                  }}
                >
                  添加任务
                </button>

                <button
                  type="button"
                  className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                  onClick={() => setTab('收支记录')}
                >
                  去查看收支记录 →
                </button>
              </div>
            </div>
          </aside>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-base font-semibold">本月汇总</h2>
                <p className="mt-1 text-sm text-slate-600">
                  {moment().format('YYYY年MM月')} · 实时计算
                </p>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                  <div className="text-sm text-slate-600">总收入</div>
                  <div className="mt-1 text-xl font-semibold text-emerald-700">
                    {money(monthSummary.income)}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                  <div className="text-sm text-slate-600">总支出</div>
                  <div className="mt-1 text-xl font-semibold text-red-700">
                    {money(monthSummary.expense)}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                  <div className="text-sm text-slate-600">结余</div>
                  <div
                    className={cn(
                      'mt-1 text-xl font-semibold',
                      monthSummary.balance >= 0 ? 'text-slate-900' : 'text-red-700',
                    )}
                  >
                    {money(monthSummary.balance)}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <section className="lg:col-span-2">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold">记录列表</h2>
                  <div className="text-sm text-slate-600">共 {records.length} 条</div>
                </div>

                {sortedRecords.length === 0 ? (
                  <div className="mt-4 rounded-lg border border-dashed border-slate-300 p-8 text-center text-slate-600">
                    暂无记录。右侧添加一条吧。
                  </div>
                ) : (
                  <div className="mt-4 space-y-2">
                    {sortedRecords.map((r) => (
                      <div
                        key={r.id}
                        className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={cn(
                                'text-base font-semibold',
                                r.type === '收入' ? 'text-emerald-700' : 'text-red-700',
                              )}
                            >
                              {r.type === '收入' ? '+' : '-'}
                              {money(r.amount)}
                            </span>
                            <span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-700 ring-1 ring-inset ring-slate-200">
                              {r.type}
                            </span>
                            <span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-700 ring-1 ring-inset ring-slate-200">
                              {r.category}
                            </span>
                            <span className="text-xs text-slate-600">{r.date}</span>
                          </div>
                          {r.note ? <div className="mt-1 text-sm text-slate-600">{r.note}</div> : null}
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-sm hover:bg-slate-50"
                            onClick={() => setEditRecord(r)}
                          >
                            编辑
                          </button>
                          <button
                            type="button"
                            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-sm hover:bg-slate-50"
                            onClick={() => {
                              const ok = window.confirm('确定删除该记录吗？')
                              if (ok) deleteRecord(r.id)
                            }}
                          >
                            删除
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            <aside className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-base font-semibold">添加收支记录</h2>
                <p className="mt-1 text-sm text-slate-600">金额 &gt; 0，类型决定收入或支出。</p>

                <div className="mt-4 space-y-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
                    <label className="block">
                      <div className="mb-1 text-sm font-medium text-slate-700">金额</div>
                      <input
                        value={recAmount}
                        onChange={(e) => setRecAmount(e.target.value)}
                        className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
                        inputMode="decimal"
                      />
                    </label>
                    <label className="block">
                      <div className="mb-1 text-sm font-medium text-slate-700">日期</div>
                      <input
                        type="date"
                        value={recDate}
                        onChange={(e) => setRecDate(e.target.value)}
                        className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
                    <label className="block">
                      <div className="mb-1 text-sm font-medium text-slate-700">类型</div>
                      <select
                        value={recType}
                        onChange={(e) => setRecType(e.target.value as FinanceType)}
                        className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
                      >
                        {types.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <div className="mb-1 text-sm font-medium text-slate-700">分类</div>
                      <select
                        value={recCategory}
                        onChange={(e) => setRecCategory(e.target.value as FinanceCategory)}
                        className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
                      >
                        {categories.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <label className="block">
                    <div className="mb-1 text-sm font-medium text-slate-700">备注</div>
                    <input
                      value={recNote}
                      onChange={(e) => setRecNote(e.target.value)}
                      className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
                      placeholder="可选"
                    />
                  </label>

                  {recError ? <div className="text-sm text-red-600">{recError}</div> : null}

                  <button
                    type="button"
                    className="w-full rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
                    onClick={() => {
                      const a = safeNumber(recAmount)
                      if (a <= 0) {
                        setRecError('金额必须大于 0')
                        return
                      }
                      if (!recDate) {
                        setRecError('请选择日期')
                        return
                      }
                      setRecError('')
                      addRecord({
                        amount: a,
                        type: recType,
                        category: recCategory,
                        date: recDate,
                        note: recNote,
                      })
                      setRecAmount('0')
                      setRecNote('')
                    }}
                  >
                    添加记录
                  </button>
                </div>
              </div>
            </aside>
          </div>
        </div>
      )}

      <EditTaskModal
        open={!!editTask}
        task={editTask}
        onClose={() => setEditTask(null)}
        onSubmit={(data) => {
          if (!editTask) return
          updateTask({ id: editTask.id, ...data })
          setEditTask(null)
        }}
      />

      <EditRecordModal
        open={!!editRecord}
        record={editRecord}
        onClose={() => setEditRecord(null)}
        onSubmit={(data) => {
          if (!editRecord) return
          updateRecord({ id: editRecord.id, ...data })
          setEditRecord(null)
        }}
      />
    </div>
  )
}
