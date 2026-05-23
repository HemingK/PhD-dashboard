import moment from 'moment'
import { useEffect, useMemo, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

import { useLiteratureStore } from '../store/literatureStore'
import { getProjectCurrentWords, useWritingStore, type WritingChapter } from '../store/writingStore'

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

function safeInt(v: string) {
  const n = Number(v)
  return Number.isFinite(n) ? Math.floor(n) : 0
}

type ChapterModalProps = {
  open: boolean
  mode: 'add' | 'edit'
  parentOptions: Array<{ id: string; title: string }>
  initial: {
    title: string
    targetWords: string
    currentWords: string
    parentId: string
  }
  onClose: () => void
  onSubmit: (v: { title: string; targetWords: number; currentWords: number; parentId?: string }) => void
}

function ChapterModal({ open, mode, parentOptions, initial, onClose, onSubmit }: ChapterModalProps) {
  const [v, setV] = useState(initial)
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
      <div className="relative w-full max-w-xl rounded-xl bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">{mode === 'add' ? '添加章节' : '编辑章节'}</h2>
            <p className="mt-1 text-sm text-slate-600">章节字数会自动汇总到项目进度。</p>
          </div>
          <button
            type="button"
            className="rounded-md px-2 py-1 text-sm text-slate-600 hover:bg-slate-100"
            onClick={onClose}
          >
            关闭
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <div className="mb-1 text-sm font-medium text-slate-700">章节标题</div>
            <input
              value={v.title}
              onChange={(e) => setV((s) => ({ ...s, title: e.target.value }))}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
            />
          </label>

          <label className="block">
            <div className="mb-1 text-sm font-medium text-slate-700">目标字数</div>
            <input
              value={v.targetWords}
              onChange={(e) => setV((s) => ({ ...s, targetWords: e.target.value }))}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
              inputMode="numeric"
            />
          </label>
          <label className="block">
            <div className="mb-1 text-sm font-medium text-slate-700">当前字数</div>
            <input
              value={v.currentWords}
              onChange={(e) => setV((s) => ({ ...s, currentWords: e.target.value }))}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
              inputMode="numeric"
            />
          </label>

          <label className="block sm:col-span-2">
            <div className="mb-1 text-sm font-medium text-slate-700">父章节（可选）</div>
            <select
              value={v.parentId}
              onChange={(e) => setV((s) => ({ ...s, parentId: e.target.value }))}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
            >
              <option value="">无（顶层章节）</option>
              {parentOptions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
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
                setError('章节标题不能为空')
                return
              }
              const t = safeInt(v.targetWords)
              const c = safeInt(v.currentWords)
              if (t < 0 || c < 0) {
                setError('字数不能为负数')
                return
              }
              setError('')
              onSubmit({
                title: v.title.trim(),
                targetWords: t,
                currentWords: c,
                parentId: v.parentId || undefined,
              })
            }}
          >
            {mode === 'add' ? '添加' : '保存'}
          </button>
        </div>
      </div>
    </div>
  )
}

function DeltaModal(props: { open: boolean; onClose: () => void; onSubmit: (delta: number) => void }) {
  const { open, onClose, onSubmit } = props
  const [delta, setDelta] = useState('0')
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setDelta('0')
      setError('')
    }
  }, [open])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">记录今日写作字数</h2>
            <p className="mt-1 text-sm text-slate-600">会自动累加到项目当前字数，并写入最近7天图表。</p>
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
          <div className="mb-1 text-sm font-medium text-slate-700">今天写了多少字？</div>
          <input
            value={delta}
            onChange={(e) => setDelta(e.target.value)}
            className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
            inputMode="numeric"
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
              const d = safeInt(delta)
              if (d <= 0) {
                setError('请输入大于 0 的数字')
                return
              }
              setError('')
              onSubmit(d)
              onClose()
            }}
          >
            记录
          </button>
        </div>
      </div>
    </div>
  )
}

function AiWritingModal(props: { open: boolean; onClose: () => void }) {
  const { open, onClose } = props
  const [chapter, setChapter] = useState('')
  const [topic, setTopic] = useState('')
  const [prompt, setPrompt] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (open) {
      setChapter('')
      setTopic('')
      setPrompt('')
      setCopied(false)
    }
  }, [open])

  if (!open) return null

  const gen = async () => {
    const p = `我正在写博士论文的[章节名: ${chapter || 'XXX'}]，主题是[用户输入的主题: ${
      topic || '（请填写主题）'
    }]。请帮我写出一个段落大纲，包含3个要点，并提供每个要点的学术表达句式。`
    setPrompt(p)
    const ok = await copyToClipboard(p)
    setCopied(ok)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full max-w-2xl rounded-xl bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">✍️ AI辅助写作</h2>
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

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <div className="mb-1 text-sm font-medium text-slate-700">章节名</div>
            <input
              value={chapter}
              onChange={(e) => setChapter(e.target.value)}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
              placeholder="例如：相关工作"
            />
          </label>
          <label className="block sm:col-span-2">
            <div className="mb-1 text-sm font-medium text-slate-700">主题/要点</div>
            <input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
              placeholder="例如：基于图神经网络的表示学习对比…"
            />
          </label>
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

function buildChapterTree(projectChapters: WritingChapter[]) {
  const map = new Map<string, WritingChapter[]>()
  for (const c of projectChapters) {
    const key = c.parentId ?? ''
    const arr = map.get(key) ?? []
    arr.push(c)
    map.set(key, arr)
  }
  for (const [k, arr] of map.entries()) {
    arr.sort((a, b) => a.order - b.order || b.updatedAt - a.updatedAt)
    map.set(k, arr)
  }
  const result: Array<{ chapter: WritingChapter; level: number }> = []
  const walk = (parentId: string, level: number) => {
    const arr = map.get(parentId) ?? []
    for (const c of arr) {
      result.push({ chapter: c, level })
      walk(c.id, level + 1)
    }
  }
  walk('', 0)
  return result
}

export default function WritingProject() {
  const navigate = useNavigate()
  const params = useParams()
  const projectId = params.projectId ?? ''

  const projects = useWritingStore((s) => s.projects)
  const chapters = useWritingStore((s) => s.chapters)
  const daily = useWritingStore((s) => s.daily)
  const drafts = useWritingStore((s) => s.drafts)

  const addChapter = useWritingStore((s) => s.addChapter)
  const updateChapter = useWritingStore((s) => s.updateChapter)
  const deleteChapter = useWritingStore((s) => s.deleteChapter)
  const addTodayDelta = useWritingStore((s) => s.addTodayDelta)
  const setDraft = useWritingStore((s) => s.setDraft)
  const updateProject = useWritingStore((s) => s.updateProject)

  const literature = useLiteratureStore((s) => s.items)

  const project = useMemo(() => projects.find((p) => p.id === projectId) ?? null, [projects, projectId])
  const projectChapters = useMemo(() => chapters.filter((c) => c.projectId === projectId), [chapters, projectId])

  const currentWords = useMemo(
    () => getProjectCurrentWords(projectId, chapters, projects),
    [projectId, chapters, projects],
  )
  const percent = useMemo(() => {
    if (!project || project.targetWords <= 0) return 0
    return Math.min(100, Math.round((currentWords / project.targetWords) * 100))
  }, [project, currentWords])

  const chapterRows = useMemo(() => buildChapterTree(projectChapters), [projectChapters])
  const draft = drafts[projectId] ?? ''

  const relatedLiterature = useMemo(() => {
    if (!project) return []
    const set = new Set(project.relatedLiteratureIds ?? [])
    return literature.filter((x) => set.has(x.id))
  }, [project, literature])

  const chartData = useMemo(() => {
    const start = moment().subtract(6, 'day').startOf('day')
    const days = Array.from({ length: 7 }).map((_, i) => start.clone().add(i, 'day'))
    const map = new Map<string, number>()
    daily
      .filter((d) => d.projectId === projectId)
      .forEach((d) => {
        map.set(d.date, (map.get(d.date) ?? 0) + d.delta)
      })
    return days.map((d) => {
      const key = d.format('YYYY-MM-DD')
      return { date: key, label: d.format('MM/DD'), delta: map.get(key) ?? 0 }
    })
  }, [daily, projectId])

  const [chapterModalOpen, setChapterModalOpen] = useState(false)
  const [editingChapterId, setEditingChapterId] = useState<string | null>(null)
  const editingChapter = useMemo(
    () => projectChapters.find((c) => c.id === editingChapterId) ?? null,
    [projectChapters, editingChapterId],
  )

  const [deltaOpen, setDeltaOpen] = useState(false)
  const [aiOpen, setAiOpen] = useState(false)

  if (!project) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-600">
        项目不存在或已被删除。<Link className="text-blue-600 hover:underline" to="/writing">返回写作项目列表</Link>
      </div>
    )
  }

  const parentOptions = projectChapters
    .filter((c) => c.id !== editingChapterId)
    .map((c) => ({ id: c.id, title: c.title }))

  const chapterInitial = editingChapter
    ? {
        title: editingChapter.title,
        targetWords: String(editingChapter.targetWords),
        currentWords: String(editingChapter.currentWords),
        parentId: editingChapter.parentId ?? '',
      }
    : { title: '', targetWords: '1000', currentWords: '0', parentId: '' }

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-sm hover:bg-slate-50"
              onClick={() => navigate('/writing')}
            >
              ← 返回
            </button>
            <h1 className="truncate text-2xl font-semibold">{project.title}</h1>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-600">
            <span>截止：{project.dueDate}</span>
            <span className="text-slate-300">·</span>
            <span>
              进度：{currentWords} / {project.targetWords}（{percent}%）
            </span>
          </div>
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <button
            type="button"
            className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
            onClick={() => setDeltaOpen(true)}
          >
            记录今日写作字数
          </button>
          <button
            type="button"
            className="rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
            onClick={() => setAiOpen(true)}
          >
            ✍️ AI辅助写作
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold">最近 7 天写作增量</h2>
            <div className="text-sm text-slate-600">{moment().format('YYYY-MM-DD')}</div>
          </div>
          <div className="mt-4 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="delta" name="增量" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <aside className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold">关联文献</h2>
          <p className="mt-1 text-sm text-slate-600">共 {relatedLiterature.length} 篇</p>
          {relatedLiterature.length === 0 ? (
            <div className="mt-4 text-sm text-slate-600">暂无数据。</div>
          ) : (
            <ul className="mt-4 space-y-2">
              {relatedLiterature.slice(0, 6).map((x) => (
                <li key={x.id} className="rounded-lg border border-slate-200 bg-white px-3 py-2">
                  <div className="truncate text-sm font-medium text-slate-900">{x.title}</div>
                  <div className="truncate text-xs text-slate-600">{x.authors || '（无作者）'}</div>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-3 text-xs text-slate-500">
            说明：关联关系可在「写作项目列表页」编辑项目时调整。
          </div>
        </aside>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold">章节（树形）</h2>
            <p className="mt-1 text-sm text-slate-600">支持父章节（可选），删除父章节会同时删除子章节。</p>
          </div>
          <button
            type="button"
            className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
            onClick={() => {
              setEditingChapterId(null)
              setChapterModalOpen(true)
            }}
          >
            + 添加章节
          </button>
        </div>

        {chapterRows.length === 0 ? (
          <div className="mt-4 rounded-lg border border-dashed border-slate-300 p-8 text-center text-slate-600">
            暂无章节。点击右上角「添加章节」开始。
          </div>
        ) : (
          <div className="mt-4 space-y-2">
            {chapterRows.map(({ chapter, level }) => (
              <div
                key={chapter.id}
                className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <div className="text-slate-300" aria-hidden="true" style={{ width: level * 12 }} />
                    <div className="truncate text-sm font-semibold text-slate-900">{chapter.title}</div>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-700">
                    <span className="rounded-full bg-slate-100 px-2 py-1 ring-1 ring-inset ring-slate-200">
                      {chapter.currentWords} / {chapter.targetWords} 字
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    className="rounded-md border border-slate-200 bg-white px-2 py-1 text-sm hover:bg-slate-50"
                    onClick={() => {
                      setEditingChapterId(chapter.id)
                      setChapterModalOpen(true)
                    }}
                  >
                    编辑
                  </button>
                  <button
                    type="button"
                    className="rounded-md border border-slate-200 bg-white px-2 py-1 text-sm hover:bg-slate-50"
                    onClick={() => {
                      const ok = window.confirm('确定删除该章节吗？其子章节也会被删除。')
                      if (ok) deleteChapter(chapter.id)
                    }}
                  >
                    删除
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="text-sm font-medium text-slate-900">同步项目目标字数（可选）</div>
            <button
              type="button"
              className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm hover:bg-slate-50"
              onClick={() => {
                const sumTargets = projectChapters.reduce((sum, c) => sum + c.targetWords, 0)
                const ok = window.confirm(`将项目总目标字数设置为所有章节目标之和：${sumTargets}？`)
                if (ok) updateProject({ id: project.id, targetWords: sumTargets })
              }}
            >
              用章节目标汇总
            </button>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold">Markdown 草稿</h2>
          <div className="text-sm text-slate-600">自动保存到本地</div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div>
            <div className="mb-2 text-sm font-medium text-slate-700">编辑</div>
            <textarea
              value={draft}
              onChange={(e) => setDraft(projectId, e.target.value)}
              className="h-80 w-full rounded-md border border-slate-200 bg-white px-3 py-2 font-mono text-sm outline-none focus:border-slate-400"
              placeholder="用 Markdown 写草稿…"
            />
          </div>
          <div>
            <div className="mb-2 text-sm font-medium text-slate-700">预览</div>
            <div className="prose prose-slate max-w-none rounded-md border border-slate-200 bg-white p-3">
              {draft.trim() ? <ReactMarkdown>{draft}</ReactMarkdown> : <div className="text-slate-600">暂无内容。</div>}
            </div>
          </div>
        </div>
      </section>

      <ChapterModal
        open={chapterModalOpen}
        mode={editingChapter ? 'edit' : 'add'}
        parentOptions={parentOptions}
        initial={chapterInitial}
        onClose={() => setChapterModalOpen(false)}
        onSubmit={(v) => {
          if (editingChapter) {
            updateChapter({
              id: editingChapter.id,
              title: v.title,
              targetWords: v.targetWords,
              currentWords: v.currentWords,
              parentId: v.parentId,
            })
          } else {
            addChapter({
              projectId,
              title: v.title,
              targetWords: v.targetWords,
              currentWords: v.currentWords,
              parentId: v.parentId,
            })
          }
          setChapterModalOpen(false)
        }}
      />

      <DeltaModal
        open={deltaOpen}
        onClose={() => setDeltaOpen(false)}
        onSubmit={(d) => addTodayDelta(projectId, d)}
      />

      <AiWritingModal open={aiOpen} onClose={() => setAiOpen(false)} />
    </div>
  )
}
