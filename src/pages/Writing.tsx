import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { useLiteratureStore } from '../store/literatureStore'
import { getProjectCurrentWords, useWritingStore } from '../store/writingStore'

type ProjectForm = {
  title: string
  targetWords: string
  dueDate: string
  relatedLiteratureIds: string[]
}

function ProjectModal(props: {
  open: boolean
  mode: 'add' | 'edit'
  initial: ProjectForm
  literatureOptions: Array<{ id: string; title: string; authors: string; year?: number }>
  onClose: () => void
  onSubmit: (values: ProjectForm) => void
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
            <h2 className="text-lg font-semibold">{mode === 'add' ? '添加写作项目' : '编辑写作项目'}</h2>
            <p className="mt-1 text-sm text-slate-600">支持关联文献（多选）。</p>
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
              placeholder="例如：博士论文写作"
            />
          </label>
          <label className="block">
            <div className="mb-1 text-sm font-medium text-slate-700">总目标字数</div>
            <input
              value={v.targetWords}
              onChange={(e) => setV((s) => ({ ...s, targetWords: e.target.value }))}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
              inputMode="numeric"
              placeholder="例如：60000"
            />
          </label>
          <label className="block">
            <div className="mb-1 text-sm font-medium text-slate-700">截止日期</div>
            <input
              type="date"
              value={v.dueDate}
              onChange={(e) => setV((s) => ({ ...s, dueDate: e.target.value }))}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
            />
          </label>

          <div className="md:col-span-2">
            <div className="mb-2 text-sm font-medium text-slate-700">关联文献（多选）</div>
            <div className="max-h-48 overflow-auto rounded-md border border-slate-200 p-2">
              {props.literatureOptions.length === 0 ? (
                <div className="p-2 text-sm text-slate-600">暂无文献可选。</div>
              ) : (
                <div className="grid grid-cols-1 gap-1">
                  {props.literatureOptions.map((lit) => {
                    const checked = v.relatedLiteratureIds.includes(lit.id)
                    return (
                      <label key={lit.id} className="flex items-start gap-2 rounded-md p-2 hover:bg-slate-50">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            setV((s) => {
                              const has = s.relatedLiteratureIds.includes(lit.id)
                              return {
                                ...s,
                                relatedLiteratureIds: has
                                  ? s.relatedLiteratureIds.filter((x) => x !== lit.id)
                                  : [...s.relatedLiteratureIds, lit.id],
                              }
                            })
                          }}
                        />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-slate-900">{lit.title}</div>
                          <div className="truncate text-xs text-slate-600">
                            {lit.authors || '（无作者）'} {lit.year ? `· ${lit.year}` : ''}
                          </div>
                        </div>
                      </label>
                    )
                  })}
                </div>
              )}
            </div>
            <div className="mt-2 text-xs text-slate-500">说明：目前仅用于显示数量与后续扩展。</div>
          </div>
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
              const target = Number(v.targetWords)
              if (!Number.isFinite(target) || target <= 0) {
                setError('总目标字数必须是大于 0 的数字')
                return
              }
              if (!v.dueDate) {
                setError('请选择截止日期')
                return
              }
              setError('')
              onSubmit({
                ...v,
                title: v.title.trim(),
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

async function importWritingFile(file: File): Promise<{
  title: string
  totalWords: number
  sections: Array<{ title: string; level: number; words: number }>
  draft: string
}> {
  const fd = new FormData()
  fd.append('file', file)
  const res = await fetch('/api/writing/import', { method: 'POST', body: fd })
  if (!res.ok) throw new Error('import failed')
  return (await res.json()) as {
    title: string
    totalWords: number
    sections: Array<{ title: string; level: number; words: number }>
    draft: string
  }
}

function estimateTargetWords(currentWords: number) {
  // 简单策略：至少 60000；否则按当前字数 * 1.5 向上取整
  const a = Math.ceil(currentWords * 1.5)
  return Math.max(60000, a)
}

export default function Writing() {
  const navigate = useNavigate()
  const projects = useWritingStore((s) => s.projects)
  const chapters = useWritingStore((s) => s.chapters)
  const addProject = useWritingStore((s) => s.addProject)
  const updateProject = useWritingStore((s) => s.updateProject)
  const deleteProject = useWritingStore((s) => s.deleteProject)
  const addChapter = useWritingStore((s) => s.addChapter)
  const setDraft = useWritingStore((s) => s.setDraft)

  const literature = useLiteratureStore((s) => s.items)

  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  const [importing, setImporting] = useState(false)
  const [importError, setImportError] = useState('')

  const editingProject = useMemo(
    () => projects.find((p) => p.id === editingId) ?? null,
    [projects, editingId],
  )

  const [form, setForm] = useState<ProjectForm>({
    title: '',
    targetWords: '60000',
    dueDate: new Date().toISOString().slice(0, 10),
    relatedLiteratureIds: [],
  })

  useEffect(() => {
    if (!modalOpen) return
    if (editingProject) {
      setForm({
        title: editingProject.title,
        targetWords: String(editingProject.targetWords),
        dueDate: editingProject.dueDate,
        relatedLiteratureIds: editingProject.relatedLiteratureIds ?? [],
      })
    } else {
      setForm({
        title: '',
        targetWords: '60000',
        dueDate: new Date().toISOString().slice(0, 10),
        relatedLiteratureIds: [],
      })
    }
  }, [modalOpen, editingProject])

  const sortedProjects = useMemo(() => {
    return [...projects].sort((a, b) => b.updatedAt - a.updatedAt)
  }, [projects])

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold">写作项目</h1>
          <p className="mt-1 text-sm text-slate-600">
            支持导入现有 Word/Markdown：自动识别章节并统计字数。
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <label className="inline-flex cursor-pointer items-center justify-center rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
            {importing ? '导入中…' : '导入写作稿'}
            <input
              type="file"
              accept=".docx,.md,.markdown"
              className="hidden"
              disabled={importing}
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.currentTarget.value = ''
                if (!file) return
                ;(async () => {
                  setImportError('')
                  setImporting(true)
                  try {
                    const imported = await importWritingFile(file)
                    const currentWords = imported.totalWords
                    const id = addProject({
                      title: imported.title || file.name,
                      targetWords: estimateTargetWords(currentWords),
                      dueDate: new Date().toISOString().slice(0, 10),
                      relatedLiteratureIds: [],
                      extraWords: 0,
                    })

                    // 章节：按 level 做树；使用简单栈匹配父章节
                    const stack: Array<{ level: number; id: string }> = []
                    for (const s of imported.sections) {
                      while (stack.length && stack[stack.length - 1].level >= s.level) stack.pop()
                      const parentId = stack.length ? stack[stack.length - 1].id : undefined
                      const chapterId = addChapter({
                        projectId: id,
                        title: s.title || '未命名章节',
                        targetWords: Math.max(0, s.words),
                        currentWords: Math.max(0, s.words),
                        parentId,
                      })
                      stack.push({ level: s.level, id: chapterId })
                    }

                    // 草稿
                    setDraft(id, imported.draft || '')
                    navigate(`/writing/${id}`)
                  } catch (err) {
                    setImportError('导入失败：请确认本地后端已启动（npm run dev:server），并且文件格式为 .docx 或 .md。')
                  } finally {
                    setImporting(false)
                  }
                })()
              }}
            />
          </label>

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
      </div>

      {importError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{importError}</div>
      ) : null}

      {sortedProjects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-600">
          暂无写作项目。点击右上角「添加项目」开始。
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {sortedProjects.map((p) => {
            const current = getProjectCurrentWords(p.id, chapters, projects)
            const percent = p.targetWords === 0 ? 0 : Math.min(100, Math.round((current / p.targetWords) * 100))
            const relatedCount = p.relatedLiteratureIds?.length ?? 0
            return (
              <div key={p.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <button
                      type="button"
                      className="w-full text-left"
                      onClick={() => navigate(`/writing/${p.id}`)}
                      title="进入项目详情"
                    >
                      <div className="truncate text-base font-semibold text-slate-900">{p.title}</div>
                    </button>
                    <div className="mt-1 text-sm text-slate-600">截止：{p.dueDate}</div>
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
                        const ok = window.confirm('确定删除该写作项目吗？（章节、草稿、字数记录会一起删除）')
                        if (ok) deleteProject(p.id)
                      }}
                    >
                      删除
                    </button>
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">
                      {current} / {p.targetWords} 字
                    </span>
                    <span className="font-medium text-slate-900">{percent}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div className="h-full rounded-full bg-emerald-600" style={{ width: `${percent}%` }} />
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-700">
                    <span className="rounded-full bg-slate-100 px-2 py-1 ring-1 ring-inset ring-slate-200">
                      关联文献：{relatedCount}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-1 ring-1 ring-inset ring-slate-200">
                      章节：{chapters.filter((c) => c.projectId === p.id).length}
                    </span>
                    <Link className="text-blue-600 hover:underline" to={`/writing/${p.id}`}>
                      进入详情 →
                    </Link>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <ProjectModal
        open={modalOpen}
        mode={editingProject ? 'edit' : 'add'}
        initial={form}
        literatureOptions={literature.map((x) => ({ id: x.id, title: x.title, authors: x.authors, year: x.year }))}
        onClose={() => setModalOpen(false)}
        onSubmit={(v) => {
          const targetWords = Math.floor(Number(v.targetWords))
          if (editingProject) {
            updateProject({
              id: editingProject.id,
              title: v.title,
              targetWords,
              dueDate: v.dueDate,
              relatedLiteratureIds: v.relatedLiteratureIds,
            })
            setModalOpen(false)
            return
          }
          const id = addProject({
            title: v.title,
            targetWords,
            dueDate: v.dueDate,
            relatedLiteratureIds: v.relatedLiteratureIds,
          })
          setModalOpen(false)
          navigate(`/writing/${id}`)
        }}
      />
    </div>
  )
}
