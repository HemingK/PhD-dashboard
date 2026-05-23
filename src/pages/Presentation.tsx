import { useEffect, useMemo, useState } from 'react'

import type { PresentationProject } from '../store/presentationStore'
import { getChecklistProgress, usePresentationStore } from '../store/presentationStore'

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}

function safeInt(v: string) {
  const n = Number(v)
  return Number.isFinite(n) ? Math.floor(n) : 0
}

async function copyToClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.left = '-9999px'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  }
}

type ProjectForm = {
  title: string
  occasion: string
  date: string
  pptLink: string
  expectedMinutes: string
  practiceCount: string
}

function ProjectModal(props: {
  open: boolean
  mode: 'add' | 'edit'
  initial: ProjectForm
  onClose: () => void
  onSubmit: (v: ProjectForm) => void
}) {
  const { open, mode, initial, onClose, onSubmit } = props
  const [v, setV] = useState<ProjectForm>(initial)
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setV(initial)
      setError('')
    }
  }, [open, initial])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full max-w-2xl rounded-xl bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">{mode === 'add' ? '添加演示项目' : '编辑演示项目'}</h2>
            <p className="mt-1 text-sm text-slate-600">填写场合、日期、PPT 链接等信息。</p>
          </div>
          <button
            type="button"
            className="rounded-md px-2 py-1 text-sm text-slate-600 hover:bg-slate-100"
            onClick={onClose}
          >
            关闭
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="block md:col-span-2">
            <div className="mb-1 text-sm font-medium text-slate-700">标题</div>
            <input
              value={v.title}
              onChange={(e) => setV((s) => ({ ...s, title: e.target.value }))}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
              placeholder="例如：组会报告"
            />
          </label>

          <label className="block">
            <div className="mb-1 text-sm font-medium text-slate-700">场合</div>
            <input
              value={v.occasion}
              onChange={(e) => setV((s) => ({ ...s, occasion: e.target.value }))}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
              placeholder="例如：组会 / 答辩 / 面试"
            />
          </label>

          <label className="block">
            <div className="mb-1 text-sm font-medium text-slate-700">日期</div>
            <input
              type="date"
              value={v.date}
              onChange={(e) => setV((s) => ({ ...s, date: e.target.value }))}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
            />
          </label>

          <label className="block md:col-span-2">
            <div className="mb-1 text-sm font-medium text-slate-700">PPT 文件链接</div>
            <input
              value={v.pptLink}
              onChange={(e) => setV((s) => ({ ...s, pptLink: e.target.value }))}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
              placeholder="本地路径或网盘链接"
            />
          </label>

          <label className="block">
            <div className="mb-1 text-sm font-medium text-slate-700">预计时长（分钟）</div>
            <input
              value={v.expectedMinutes}
              onChange={(e) => setV((s) => ({ ...s, expectedMinutes: e.target.value }))}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
              inputMode="numeric"
            />
          </label>

          <label className="block">
            <div className="mb-1 text-sm font-medium text-slate-700">实际练习次数</div>
            <input
              value={v.practiceCount}
              onChange={(e) => setV((s) => ({ ...s, practiceCount: e.target.value }))}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
              inputMode="numeric"
            />
          </label>
        </div>

        {error ? <div className="mt-3 text-sm text-red-600">{error}</div> : null}

        <div className="mt-5 flex items-center justify-end gap-2">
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
              if (!v.title.trim()) {
                setError('标题不能为空')
                return
              }
              if (!v.date) {
                setError('请选择日期')
                return
              }
              const mins = safeInt(v.expectedMinutes)
              const pc = safeInt(v.practiceCount)
              if (mins <= 0) {
                setError('预计时长必须大于 0')
                return
              }
              if (pc < 0) {
                setError('练习次数不能为负数')
                return
              }
              setError('')
              onSubmit({
                ...v,
                title: v.title.trim(),
                occasion: v.occasion.trim(),
                pptLink: v.pptLink.trim(),
                expectedMinutes: String(mins),
                practiceCount: String(pc),
              })
            }}
          >
            {mode === 'add' ? '创建' : '保存'}
          </button>
        </div>
      </div>
    </div>
  )
}

function ChecklistEditor(props: { project: PresentationProject }) {
  const { project } = props
  const toggleChecklist = usePresentationStore((s) => s.toggleChecklist)
  const addChecklistItem = usePresentationStore((s) => s.addChecklistItem)
  const updateChecklistItem = usePresentationStore((s) => s.updateChecklistItem)
  const deleteChecklistItem = usePresentationStore((s) => s.deleteChecklistItem)

  const [newItem, setNewItem] = useState('')

  return (
    <div className="space-y-2">
      <div className="text-sm font-semibold text-slate-900">准备清单</div>
      <div className="space-y-2">
        {project.checklist.map((it) => (
          <div key={it.id} className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={it.done}
              onChange={() => toggleChecklist(project.id, it.id)}
            />
            <input
              value={it.title}
              onChange={(e) => updateChecklistItem(project.id, it.id, e.target.value)}
              className="flex-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-sm outline-none focus:border-slate-400"
            />
            {it.isCustom ? (
              <button
                type="button"
                className="rounded-md border border-slate-200 bg-white px-2 py-1 text-sm hover:bg-slate-50"
                onClick={() => deleteChecklistItem(project.id, it.id)}
              >
                删除
              </button>
            ) : null}
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2 pt-2">
        <input
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          className="flex-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-sm outline-none focus:border-slate-400"
          placeholder="新增清单项…"
        />
        <button
          type="button"
          className={cn(
            'rounded-md px-3 py-2 text-sm font-medium',
            newItem.trim() ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-slate-100 text-slate-400',
          )}
          disabled={!newItem.trim()}
          onClick={() => {
            addChecklistItem(project.id, newItem)
            setNewItem('')
          }}
        >
          添加
        </button>
      </div>
    </div>
  )
}

function AiSpeechModal(props: { open: boolean; onClose: () => void }) {
  const { open, onClose } = props
  const [topic, setTopic] = useState('')
  const [p1, setP1] = useState('')
  const [p2, setP2] = useState('')
  const [p3, setP3] = useState('')
  const [prompt, setPrompt] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (open) {
      setTopic('')
      setP1('')
      setP2('')
      setP3('')
      setPrompt('')
      setCopied(false)
    }
  }, [open])

  if (!open) return null

  const gen = async () => {
    const text = `请为一张PPT页面（主题：${topic || 'XXX'}，三个观点：1.${p1 || '...'} 2.${p2 || '...'} 3.${
      p3 || '...'
    }）写一段1分钟的演讲脚本，要求口语化、有过渡语、结尾有总结。`
    setPrompt(text)
    const ok = await copyToClipboard(text)
    setCopied(ok)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full max-w-2xl rounded-xl bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">🎤 AI生成演讲稿</h2>
            <p className="mt-1 text-sm text-slate-600">生成提示词并复制到剪贴板。</p>
          </div>
          <button
            type="button"
            className="rounded-md px-2 py-1 text-sm text-slate-600 hover:bg-slate-100"
            onClick={onClose}
          >
            关闭
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4">
          <label className="block">
            <div className="mb-1 text-sm font-medium text-slate-700">PPT页面主题</div>
            <input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
            />
          </label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="block">
              <div className="mb-1 text-sm font-medium text-slate-700">观点 1</div>
              <input
                value={p1}
                onChange={(e) => setP1(e.target.value)}
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
              />
            </label>
            <label className="block">
              <div className="mb-1 text-sm font-medium text-slate-700">观点 2</div>
              <input
                value={p2}
                onChange={(e) => setP2(e.target.value)}
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
              />
            </label>
            <label className="block">
              <div className="mb-1 text-sm font-medium text-slate-700">观点 3</div>
              <input
                value={p3}
                onChange={(e) => setP3(e.target.value)}
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
              />
            </label>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-end gap-2">
          <button
            type="button"
            className="rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
            onClick={gen}
          >
            生成并复制
          </button>
        </div>

        {prompt ? (
          <div className="mt-4 space-y-2">
            <div className="text-sm text-slate-600">{copied ? '已复制到剪贴板。' : '复制失败，请手动复制。'}</div>
            <textarea
              readOnly
              value={prompt}
              className="min-h-32 w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none"
            />
          </div>
        ) : null}
      </div>
    </div>
  )
}

function AiQuestionsModal(props: { open: boolean; onClose: () => void }) {
  const { open, onClose } = props
  const [subject, setSubject] = useState('')
  const [prompt, setPrompt] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (open) {
      setSubject('')
      setPrompt('')
      setCopied(false)
    }
  }, [open])

  if (!open) return null

  const gen = async () => {
    const text = `我的报告主题是[用户输入的主题: ${subject || 'XXX'}]，请模拟5个听众可能提出的尖锐问题，并给出简短回答建议。`
    setPrompt(text)
    const ok = await copyToClipboard(text)
    setCopied(ok)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full max-w-2xl rounded-xl bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">🧠 AI模拟提问</h2>
            <p className="mt-1 text-sm text-slate-600">输入报告主题，生成提示词并复制。</p>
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
          <div className="mb-1 text-sm font-medium text-slate-700">报告主题</div>
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
            placeholder="例如：基于图神经网络的表示学习"
          />
        </label>

        <div className="mt-4 flex items-center justify-end gap-2">
          <button
            type="button"
            className="rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
            onClick={gen}
          >
            生成并复制
          </button>
        </div>

        {prompt ? (
          <div className="mt-4 space-y-2">
            <div className="text-sm text-slate-600">{copied ? '已复制到剪贴板。' : '复制失败，请手动复制。'}</div>
            <textarea
              readOnly
              value={prompt}
              className="min-h-32 w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none"
            />
          </div>
        ) : null}
      </div>
    </div>
  )
}

export default function Presentation() {
  const projects = usePresentationStore((s) => s.projects)
  const addProject = usePresentationStore((s) => s.addProject)
  const updateProject = usePresentationStore((s) => s.updateProject)
  const deleteProject = usePresentationStore((s) => s.deleteProject)

  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const editing = useMemo(() => projects.find((p) => p.id === editingId) ?? null, [projects, editingId])

  const [aiSpeechOpen, setAiSpeechOpen] = useState(false)
  const [aiQOpen, setAiQOpen] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  // PPT 上传状态
  const [uploadingId, setUploadingId] = useState<string | null>(null)

  // PPT 上传处理
  const handlePptUpload = async (e: React.ChangeEvent<HTMLInputElement>, projectId: string) => {
    const file = e.target.files?.[0]
    if (!file) return

    // 验证文件类型
    if (!file.name.toLowerCase().endsWith('.pptx')) {
      alert('仅支持 .pptx 格式的 PowerPoint 文件')
      return
    }

    setUploadingId(projectId)
    try {
      const formData = new FormData()
      formData.append('file', file)

      const res = await fetch('/api/ppt/upload', {
        method: 'POST',
        body: formData,
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || '上传失败')
      }

      const data = await res.json()

      // 更新项目关联的 PPT 文件
      updateProject({
        id: projectId,
        pptFileId: data.id,
        pptFileName: data.originalName,
      })
    } catch (err) {
      alert(err instanceof Error ? err.message : '上传失败，请重试')
    } finally {
      setUploadingId(null)
      // 重置 input 以允许重复上传同一文件
      e.target.value = ''
    }
  }

  const initialForm: ProjectForm = editing
    ? {
        title: editing.title,
        occasion: editing.occasion,
        date: editing.date,
        pptLink: editing.pptLink,
        expectedMinutes: String(editing.expectedMinutes),
        practiceCount: String(editing.practiceCount),
      }
    : {
        title: '',
        occasion: '',
        date: new Date().toISOString().slice(0, 10),
        pptLink: '',
        expectedMinutes: '20',
        practiceCount: '0',
      }

  const sorted = useMemo(() => [...projects].sort((a, b) => b.updatedAt - a.updatedAt), [projects])

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold">演示管理</h1>
          <p className="mt-1 text-sm text-slate-600">项目、准备清单、以及 AI 辅助提示词。</p>
        </div>
        <button
          type="button"
          className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
          onClick={() => {
            setEditingId(null)
            setModalOpen(true)
          }}
        >
          + 添加项目
        </button>
      </div>

      {sorted.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-600">
          暂无演示项目。点击右上角「添加项目」开始。
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {sorted.map((p) => {
            const prog = getChecklistProgress(p)
            const percent = prog.total === 0 ? 0 : Math.round((prog.done / prog.total) * 100)
            return (
              <div key={p.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate text-base font-semibold text-slate-900">{p.title}</div>
                    <div className="mt-1 text-sm text-slate-600">
                      场合：{p.occasion || '（未填写）'} · 日期：{p.date}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      className="rounded-md border border-slate-200 bg-white px-2 py-1 text-sm hover:bg-slate-50"
                      onClick={() => {
                        setEditingId(p.id)
                        setModalOpen(true)
                      }}
                    >
                      编辑
                    </button>
                    <button
                      type="button"
                      className="rounded-md border border-slate-200 bg-white px-2 py-1 text-sm hover:bg-slate-50"
                      onClick={() => {
                        const ok = window.confirm('确定删除该演示项目吗？')
                        if (ok) deleteProject(p.id)
                      }}
                    >
                      删除
                    </button>
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-700">
                    <span className="rounded-full bg-slate-100 px-2 py-1 ring-1 ring-inset ring-slate-200">
                      预计时长：{p.expectedMinutes} 分钟
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-1 ring-1 ring-inset ring-slate-200">
                      练习次数：{p.practiceCount}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-1 ring-1 ring-inset ring-slate-200">
                      清单进度：{prog.done}/{prog.total}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">准备清单</span>
                    <span className="font-medium text-slate-900">{percent}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div className="h-full rounded-full bg-emerald-600" style={{ width: `${percent}%` }} />
                  </div>

                  {uploadingId === p.id ? (
                    <div className="flex items-center gap-2 text-sm text-blue-600">
                      <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      正在上传…
                    </div>
                  ) : p.pptFileId ? (
                    <div className="flex items-center gap-2">
                      <span className="flex-1 truncate text-sm text-slate-600" title={p.pptFileName}>
                        📄 {p.pptFileName}
                      </span>
                      <label className="cursor-pointer rounded-md border border-slate-200 bg-white px-2 py-1 text-xs hover:bg-slate-50">
                        更换文件
                        <input
                          type="file"
                          accept=".pptx"
                          className="hidden"
                          onChange={(e) => handlePptUpload(e, p.id)}
                        />
                      </label>
                    </div>
                  ) : p.pptLink ? (
                    <a className="text-sm text-blue-600 hover:underline" href={p.pptLink} target="_blank" rel="noreferrer">
                      打开 PPT 链接
                    </a>
                  ) : (
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-dashed border-blue-300 bg-blue-50 px-3 py-2 text-sm text-blue-600 hover:bg-blue-100">
                      📤 上传 PPT 文件
                      <input
                        type="file"
                        accept=".pptx"
                        className="hidden"
                        onChange={(e) => handlePptUpload(e, p.id)}
                      />
                    </label>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    className="rounded-md bg-slate-900 px-2 py-1 text-sm font-medium text-white hover:bg-slate-800"
                    onClick={() => setAiSpeechOpen(true)}
                  >
                    🎤 AI生成演讲稿
                  </button>
                  <button
                    type="button"
                    className="rounded-md bg-slate-900 px-2 py-1 text-sm font-medium text-white hover:bg-slate-800"
                    onClick={() => setAiQOpen(true)}
                  >
                    🧠 AI模拟提问
                  </button>
                  <button
                    type="button"
                    className="rounded-md border border-slate-200 bg-white px-2 py-1 text-sm hover:bg-slate-50"
                    onClick={() => setExpandedId((cur) => (cur === p.id ? null : p.id))}
                  >
                    {expandedId === p.id ? '收起清单' : '展开清单'}
                  </button>
                </div>

                {expandedId === p.id ? (
                  <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
                    <ChecklistEditor project={p} />
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>
      )}

      <ProjectModal
        open={modalOpen}
        mode={editing ? 'edit' : 'add'}
        initial={initialForm}
        onClose={() => setModalOpen(false)}
        onSubmit={(v) => {
          if (editing) {
            updateProject({
              id: editing.id,
              title: v.title,
              occasion: v.occasion,
              date: v.date,
              pptLink: v.pptLink,
              expectedMinutes: safeInt(v.expectedMinutes),
              practiceCount: safeInt(v.practiceCount),
            })
            setModalOpen(false)
            return
          }
          addProject({
            title: v.title,
            occasion: v.occasion,
            date: v.date,
            pptLink: v.pptLink,
            pptFileId: '',
            pptFileName: '',
            expectedMinutes: safeInt(v.expectedMinutes),
            practiceCount: safeInt(v.practiceCount),
          })
          setModalOpen(false)
        }}
      />

      <AiSpeechModal open={aiSpeechOpen} onClose={() => setAiSpeechOpen(false)} />
      <AiQuestionsModal open={aiQOpen} onClose={() => setAiQOpen(false)} />
    </div>
  )
}

