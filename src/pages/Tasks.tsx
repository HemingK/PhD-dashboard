import { format, parseISO } from 'date-fns'
import { useEffect, useMemo, useState } from 'react'

import { modeConfig, useModeStore } from '../store/modeStore'
import type { Task, TaskCategory, TaskPriority } from '../store/tasksStore'
import { useTasksStore } from '../store/tasksStore'

type TaskFormValues = {
  title: string
  priority: TaskPriority
  category: TaskCategory
  dueDate: string
}

const categories: TaskCategory[] = ['读博核心', '兼职', '健身', '生活']
const priorities: TaskPriority[] = ['高', '中', '低']

type SortMode = '默认' | '截止日期' | '优先级' | '更新时间'
const sortModes: SortMode[] = ['默认', '截止日期', '优先级', '更新时间']

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}

function priorityRank(p: TaskPriority) {
  return p === '高' ? 3 : p === '中' ? 2 : 1
}

function PriorityBadge({ value }: { value: TaskPriority }) {
  const className =
    value === '高'
      ? 'bg-red-50 text-red-700 ring-red-600/20'
      : value === '中'
        ? 'bg-amber-50 text-amber-800 ring-amber-600/20'
        : 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ring-1 ring-inset',
        className,
      )}
    >
      {value}优先级
    </span>
  )
}

function CategoryBadge({ value }: { value: TaskCategory }) {
  return (
    <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 ring-1 ring-inset ring-slate-200">
      {value}
    </span>
  )
}

function formatDueDate(dueDate: string) {
  try {
    return format(parseISO(dueDate), 'yyyy-MM-dd')
  } catch {
    return dueDate
  }
}

function TaskModal(props: {
  open: boolean
  title: string
  initialValues: TaskFormValues
  submitText: string
  onClose: () => void
  onSubmit: (values: TaskFormValues) => void
}) {
  const { open, title, initialValues, submitText, onClose, onSubmit } = props
  const [values, setValues] = useState<TaskFormValues>(initialValues)
  const [error, setError] = useState<string>('')

  // 当弹窗打开且 initialValues 变化时，重置表单
  useEffect(() => {
    if (open) {
      setValues(initialValues)
      setError('')
    }
  }, [open, initialValues.title, initialValues.priority, initialValues.category, initialValues.dueDate])

  if (!open) return null

  const handleSubmit = () => {
    if (!values.title.trim()) {
      setError('标题不能为空')
      return
    }
    if (!values.dueDate) {
      setError('请选择截止日期')
      return
    }
    setError('')
    onSubmit({
      title: values.title.trim(),
      priority: values.priority,
      category: values.category,
      dueDate: values.dueDate,
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        aria-label="关闭弹窗"
        onClick={onClose}
      />

      <div className="relative w-full max-w-lg rounded-xl bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-slate-600">填写任务信息并保存。</p>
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
              value={values.title}
              onChange={(e) => setValues((v) => ({ ...v, title: e.target.value }))}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
              placeholder="例如：完成本周文献阅读"
            />
          </label>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <div className="mb-1 text-sm font-medium text-slate-700">优先级</div>
              <select
                value={values.priority}
                onChange={(e) =>
                  setValues((v) => ({ ...v, priority: e.target.value as TaskPriority }))
                }
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
              >
                {priorities.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <div className="mb-1 text-sm font-medium text-slate-700">分类</div>
              <select
                value={values.category}
                onChange={(e) =>
                  setValues((v) => ({ ...v, category: e.target.value as TaskCategory }))
                }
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
            <div className="mb-1 text-sm font-medium text-slate-700">截止日期</div>
            <input
              type="date"
              value={values.dueDate}
              onChange={(e) => setValues((v) => ({ ...v, dueDate: e.target.value }))}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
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
              onClick={handleSubmit}
            >
              {submitText}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function TaskCard(props: {
  task: Task
  onEdit: () => void
  onDelete: () => void
  onToggleCompleted: () => void
}) {
  const { task, onEdit, onDelete, onToggleCompleted } = props

  return (
    <div
      className={cn(
        'rounded-xl border bg-white p-4 shadow-sm',
        task.completed ? 'border-emerald-200 bg-emerald-50/30' : 'border-slate-200',
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3
              className={cn(
                'truncate text-base font-semibold',
                task.completed ? 'text-slate-500 line-through' : 'text-slate-900',
              )}
            >
              {task.title}
            </h3>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <PriorityBadge value={task.priority} />
            <CategoryBadge value={task.category} />
            <span className="text-xs text-slate-600">
              截止：<span className="font-medium">{formatDueDate(task.dueDate)}</span>
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-sm hover:bg-slate-50"
            onClick={onEdit}
          >
            编辑
          </button>
          <button
            type="button"
            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-sm hover:bg-slate-50"
            onClick={onDelete}
          >
            删除
          </button>
          <button
            type="button"
            className={cn(
              'rounded-md px-2 py-1 text-sm font-medium',
              task.completed
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-blue-600 text-white hover:bg-blue-700',
            )}
            onClick={onToggleCompleted}
          >
            {task.completed ? '已完成' : '标记完成'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Tasks() {
  const tasks = useTasksStore((s) => s.tasks)
  const addTask = useTasksStore((s) => s.addTask)
  const updateTask = useTasksStore((s) => s.updateTask)
  const deleteTask = useTasksStore((s) => s.deleteTask)
  const toggleCompleted = useTasksStore((s) => s.toggleCompleted)

  const currentMode = useModeStore((s) => s.currentMode)
  const modeCategories = modeConfig[currentMode].categories

  // 根据当前模式设置默认分类筛选
  const [categoryFilter, setCategoryFilter] = useState<TaskCategory | '全部'>(
    modeCategories.length === 1 ? modeCategories[0] : '全部'
  )
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | '全部'>('全部')
  const [sortMode, setSortMode] = useState<SortMode>('默认')
  const [searchQuery, setSearchQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)

  // 当模式切换时，自动更新分类筛选
  useEffect(() => {
    if (modeCategories.length === 1) {
      setCategoryFilter(modeCategories[0])
    } else {
      setCategoryFilter('全部')
    }
  }, [currentMode, modeCategories])

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const list1 = categoryFilter === '全部' ? tasks : tasks.filter((t) => t.category === categoryFilter)
    const list2 = priorityFilter === '全部' ? list1 : list1.filter((t) => t.priority === priorityFilter)
    const list3 = !q ? list2 : list2.filter((t) => t.title.toLowerCase().includes(q))

    const sorted = [...list3].sort((a, b) => {
      // 统一规则：未完成优先展示
      if (a.completed !== b.completed) return a.completed ? 1 : -1

      // 同一完成状态内：按选择排序
      if (sortMode === '截止日期') {
        if (a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate)
        return b.updatedAt - a.updatedAt
      }

      if (sortMode === '优先级') {
        const pa = priorityRank(a.priority)
        const pb = priorityRank(b.priority)
        if (pa !== pb) return pb - pa
        if (a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate)
        return b.updatedAt - a.updatedAt
      }

      if (sortMode === '更新时间') {
        if (a.updatedAt !== b.updatedAt) return b.updatedAt - a.updatedAt
        if (a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate)
        return 0
      }

      // 默认：截止日期 -> 更新时间
      if (a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate)
      return b.updatedAt - a.updatedAt
    })

    return sorted
  }, [tasks, categoryFilter, priorityFilter, sortMode, searchQuery])

  const stats = useMemo(() => {
    const total = filteredTasks.length
    const completed = filteredTasks.filter((t) => t.completed).length
    const pending = total - completed
    return { total, completed, pending }
  }, [filteredTasks])

  const openAddModal = () => {
    setEditingTask(null)
    setModalOpen(true)
  }

  const openEditModal = (task: Task) => {
    setEditingTask(task)
    setModalOpen(true)
  }

  const initialValues: TaskFormValues = editingTask
    ? {
        title: editingTask.title,
        priority: editingTask.priority,
        category: editingTask.category,
        dueDate: editingTask.dueDate,
      }
    : {
        title: '',
        priority: '中',
        category: '读博核心',
        dueDate: format(new Date(), 'yyyy-MM-dd'),
      }

  const handleSubmit = (values: TaskFormValues) => {
    if (editingTask) {
      updateTask({ id: editingTask.id, ...values })
    } else {
      addTask(values)
    }
    setModalOpen(false)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold">任务管理</h1>
          <p className="mt-1 text-sm text-slate-600">使用 Zustand + localStorage 持久化。</p>
        </div>

        <div className="grid w-full grid-cols-1 gap-2 sm:w-auto sm:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="sr-only" htmlFor="taskSearch">
              搜索任务
            </label>
            <input
              id="taskSearch"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
              placeholder="搜索标题…"
            />
          </div>

          <div>
            <label className="sr-only" htmlFor="categoryFilter">
              分类筛选
            </label>
            <select
              id="categoryFilter"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as TaskCategory | '全部')}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
            >
              <option value="全部">全部分类</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="sr-only" htmlFor="priorityFilter">
              优先级筛选
            </label>
            <select
              id="priorityFilter"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | '全部')}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
            >
              <option value="全部">全部优先级</option>
              {priorities.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-sm text-slate-600">当前筛选：总任务</div>
          <div className="mt-1 text-2xl font-semibold">{stats.total}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-sm text-slate-600">未完成</div>
          <div className="mt-1 text-2xl font-semibold">{stats.pending}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-sm text-slate-600">已完成</div>
          <div className="mt-1 text-2xl font-semibold">{stats.completed}</div>
        </div>
        <div className="flex flex-col gap-2 sm:items-end">
          <div className="w-full">
            <label className="sr-only" htmlFor="sortMode">
              排序方式
            </label>
            <select
              id="sortMode"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
            >
              {sortModes.map((m) => (
                <option key={m} value={m}>
                  排序：{m}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            className="w-full rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
            onClick={openAddModal}
          >
            + 添加任务
          </button>
        </div>
      </div>

      {filteredTasks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-600">
          当前模式下暂无数据，请切换模式或添加任务。
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {filteredTasks.map((t) => (
            <TaskCard
              key={t.id}
              task={t}
              onEdit={() => openEditModal(t)}
              onDelete={() => {
                const ok = window.confirm(`确定删除任务「${t.title}」吗？`)
                if (ok) deleteTask(t.id)
              }}
              onToggleCompleted={() => toggleCompleted(t.id)}
            />
          ))}
        </div>
      )}

      <TaskModal
        open={modalOpen}
        title={editingTask ? '编辑任务' : '添加任务'}
        submitText={editingTask ? '保存修改' : '创建任务'}
        initialValues={initialValues}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmit}
      />
    </div>
  )
}
