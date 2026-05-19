import 'react-big-calendar/lib/css/react-big-calendar.css'

import moment from 'moment'
import 'moment/locale/zh-cn'
import {
  Calendar,
  momentLocalizer,
  type SlotInfo,
  Views,
  type Event as RBCEvent,
} from 'react-big-calendar'
import { useEffect, useMemo, useState } from 'react'

import type { CalendarEvent, CalendarEventColor } from '../store/calendarStore'
import { useCalendarStore } from '../store/calendarStore'

moment.locale('zh-cn')

const localizer = momentLocalizer(moment)

type CalendarEventForm = {
  title: string
  start: string // datetime-local
  end: string // datetime-local
  color: CalendarEventColor
}

const colorOptions: Array<{ value: CalendarEventColor; label: string; className: string }> = [
  { value: 'blue', label: '蓝色', className: 'bg-blue-600' },
  { value: 'green', label: '绿色', className: 'bg-emerald-600' },
  { value: 'purple', label: '紫色', className: 'bg-purple-600' },
  { value: 'amber', label: '橙色', className: 'bg-amber-600' },
  { value: 'red', label: '红色', className: 'bg-red-600' },
]

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}

function colorToStyle(color: CalendarEventColor | undefined) {
  switch (color) {
    case 'green':
      return { backgroundColor: '#059669', borderColor: '#059669' }
    case 'purple':
      return { backgroundColor: '#7c3aed', borderColor: '#7c3aed' }
    case 'amber':
      return { backgroundColor: '#d97706', borderColor: '#d97706' }
    case 'red':
      return { backgroundColor: '#dc2626', borderColor: '#dc2626' }
    case 'blue':
    default:
      return { backgroundColor: '#2563eb', borderColor: '#2563eb' }
  }
}

function toDateTimeLocalValue(d: Date) {
  // yyyy-MM-ddTHH:mm (local)
  const pad = (n: number) => `${n}`.padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function EventModal(props: {
  open: boolean
  initial: CalendarEventForm
  title: string
  submitText: string
  onClose: () => void
  onSubmit: (values: CalendarEventForm) => void
}) {
  const { open, initial, title, submitText, onClose, onSubmit } = props
  const [values, setValues] = useState<CalendarEventForm>(initial)
  const [error, setError] = useState<string>('')

  useEffect(() => {
    if (open) {
      setValues(initial)
      setError('')
    }
  }, [open, initial.title, initial.start, initial.end, initial.color])

  if (!open) return null

  const handleSubmit = () => {
    if (!values.title.trim()) {
      setError('标题不能为空')
      return
    }
    if (!values.start || !values.end) {
      setError('请选择起止时间')
      return
    }
    const start = new Date(values.start)
    const end = new Date(values.end)
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      setError('时间格式不正确')
      return
    }
    if (end <= start) {
      setError('结束时间必须晚于开始时间')
      return
    }
    setError('')
    onSubmit({ ...values, title: values.title.trim() })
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
            <p className="mt-1 text-sm text-slate-600">点击空白区域可选择日期并创建时间块。</p>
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
              placeholder="例如：组会 / 写作 / 健身"
            />
          </label>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <div className="mb-1 text-sm font-medium text-slate-700">开始时间</div>
              <input
                type="datetime-local"
                value={values.start}
                onChange={(e) => setValues((v) => ({ ...v, start: e.target.value }))}
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
              />
            </label>
            <label className="block">
              <div className="mb-1 text-sm font-medium text-slate-700">结束时间</div>
              <input
                type="datetime-local"
                value={values.end}
                onChange={(e) => setValues((v) => ({ ...v, end: e.target.value }))}
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
              />
            </label>
          </div>

          <div>
            <div className="mb-2 text-sm font-medium text-slate-700">颜色</div>
            <div className="flex flex-wrap gap-2">
              {colorOptions.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  className={cn(
                    'inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm',
                    values.color === c.value
                      ? 'border-slate-900 bg-slate-50'
                      : 'border-slate-200 bg-white hover:bg-slate-50',
                  )}
                  onClick={() => setValues((v) => ({ ...v, color: c.value }))}
                >
                  <span className={cn('h-3 w-3 rounded-full', c.className)} />
                  {c.label}
                </button>
              ))}
            </div>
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

export default function CalendarPage() {
  const events = useCalendarStore((s) => s.events)
  const addEvent = useCalendarStore((s) => s.addEvent)
  const deleteEvent = useCalendarStore((s) => s.deleteEvent)

  const [modalOpen, setModalOpen] = useState(false)
  const [draft, setDraft] = useState<CalendarEventForm>(() => {
    const now = new Date()
    const start = new Date(now)
    start.setMinutes(0, 0, 0)
    const end = new Date(start)
    end.setHours(end.getHours() + 1)
    return {
      title: '',
      start: toDateTimeLocalValue(start),
      end: toDateTimeLocalValue(end),
      color: 'blue',
    }
  })

  const rbcEvents: Array<RBCEvent & { resource?: CalendarEvent }> = useMemo(() => {
    return events.map((e) => ({
      title: e.title,
      start: new Date(e.start),
      end: new Date(e.end),
      allDay: false,
      resource: e,
    }))
  }, [events])

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold">日历</h1>
          <p className="mt-1 text-sm text-slate-600">点击空白日期格添加时间块，支持月/周/日视图。</p>
        </div>
        <div className="text-sm text-slate-600">
          提示：点击事件可删除（后续可扩展编辑）。
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="h-[70vh] min-h-[560px]">
          <Calendar
            localizer={localizer}
            events={rbcEvents}
            defaultView={Views.MONTH}
            views={[Views.MONTH, Views.WEEK, Views.DAY]}
            selectable
            popup
            culture="zh-cn"
            messages={{
              date: '日期',
              time: '时间',
              event: '事件',
              allDay: '全天',
              week: '周',
              work_week: '工作周',
              day: '日',
              month: '月',
              previous: '上一页',
              next: '下一页',
              yesterday: '昨天',
              tomorrow: '明天',
              today: '今天',
              agenda: '议程',
              noEventsInRange: '暂无事件',
              showMore: (total: number) => `+${total} 更多`,
            }}
            onSelectSlot={(slotInfo: SlotInfo) => {
              const start = slotInfo.start as Date
              const end = slotInfo.end as Date
              setDraft({
                title: '',
                start: toDateTimeLocalValue(start),
                end: toDateTimeLocalValue(end > start ? end : new Date(start.getTime() + 60 * 60 * 1000)),
                color: 'blue',
              })
              setModalOpen(true)
            }}
            onSelectEvent={(event: RBCEvent) => {
              const raw = (event as unknown as { resource?: CalendarEvent }).resource
              if (!raw) return
              const ok = window.confirm(`删除时间块「${raw.title}」吗？`)
              if (ok) deleteEvent(raw.id)
            }}
            eventPropGetter={(event: RBCEvent) => {
              const raw = (event as unknown as { resource?: CalendarEvent }).resource
              const style = colorToStyle(raw?.color)
              return {
                style: {
                  ...style,
                  color: '#fff',
                  borderRadius: 8,
                  borderWidth: 1,
                  paddingLeft: 6,
                  paddingRight: 6,
                },
              }
            }}
          />
        </div>
      </div>

      <EventModal
        open={modalOpen}
        title="添加时间块"
        submitText="创建"
        initial={draft}
        onClose={() => setModalOpen(false)}
        onSubmit={(values) => {
          addEvent({
            title: values.title,
            start: new Date(values.start).toISOString(),
            end: new Date(values.end).toISOString(),
            color: values.color,
          })
          setModalOpen(false)
        }}
      />
    </div>
  )
}
