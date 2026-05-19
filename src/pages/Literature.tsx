import { useEffect, useMemo, useState } from 'react'

import type { Literature, ReadingStatus } from '../store/literatureStore'
import { useLiteratureStore } from '../store/literatureStore'

type StatusFilter = '全部' | ReadingStatus

const statuses: ReadingStatus[] = ['未读', '已读', '精读']
const importanceOptions = [1, 2, 3, 4, 5] as const

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}

function stars(n: number) {
  const full = '★'.repeat(Math.max(0, Math.min(5, n)))
  const empty = '☆'.repeat(Math.max(0, 5 - n))
  return `${full}${empty}`
}

function parseYear(v: string): number | undefined {
  const n = Number(v)
  if (!Number.isFinite(n)) return undefined
  if (n <= 0) return undefined
  return Math.floor(n)
}

function escapeBibTeX(value: string) {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\{/g, '\\{')
    .replace(/\}/g, '\\}')
    .replace(/\n/g, ' ')
    .trim()
}

function authorToBibTeX(authors: string) {
  const cleaned = authors.trim()
  if (!cleaned) return ''
  // 支持逗号/分号/换行分隔
  const parts = cleaned
    .split(/[\n;]+/g)
    .flatMap((x) => x.split(/,(?!\sJr\.|\sIII)/g))
    .map((x) => x.trim())
    .filter(Boolean)
  // 如果用户用逗号列作者（A, B, C），上面会拆成多段；用 "and" 连接
  return parts.join(' and ')
}

function makeCitationKey(item: Literature) {
  const year = item.year ?? new Date().getFullYear()
  const first = (item.authors || 'anon')
    .split(/[\n;,\s]+/g)
    .map((x) => x.trim())
    .filter(Boolean)[0]
  const base = `${first || 'anon'}${year}`.replace(/[^a-zA-Z0-9]+/g, '')
  return base || `paper${year}`
}

function toBibTeX(items: Literature[]) {
  return items
    .map((x) => {
      const key = makeCitationKey(x)
      const fields: Array<[string, string]> = []
      fields.push(['title', x.title])
      if (x.authors) fields.push(['author', authorToBibTeX(x.authors)])
      if (x.venue) fields.push(['journal', x.venue])
      if (x.year) fields.push(['year', String(x.year)])
      if (x.doi) fields.push(['doi', x.doi])
      const body = fields
        .map(([k, v]) => `  ${k} = {${escapeBibTeX(v)}}`)
        .join(',\n')
      return `@article{${key},\n${body}\n}\n`
    })
    .join('\n')
}

function downloadText(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

async function copyToClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // fallback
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

async function uploadPdf(file: File): Promise<{ id: string; originalName: string; url: string }> {
  const fd = new FormData()
  fd.append('file', file)
  const res = await fetch('/api/upload', { method: 'POST', body: fd })
  if (!res.ok) throw new Error('upload failed')
  return (await res.json()) as { id: string; originalName: string; url: string }
}

type LiteratureFormValues = {
  title: string
  authors: string
  venue: string
  year: string
  doi: string
  abstract: string
  status: ReadingStatus
  importance: 1 | 2 | 3 | 4 | 5
  notes: string
  pdfFile: File | null
  pdfId?: string
  pdfName?: string
}

function LiteratureModal(props: {
  open: boolean
  mode: 'add' | 'edit'
  initial: LiteratureFormValues
  onClose: () => void
  onSubmit: (values: LiteratureFormValues) => Promise<void> | void
}) {
  const { open, mode, initial, onClose, onSubmit } = props
  const [v, setV] = useState<LiteratureFormValues>(initial)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    if (open) {
      setV(initial)
      setError('')
      setSaving(false)
      setUploading(false)
    }
  }, [open, initial])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/40" onClick={onClose} />

      <div className="relative flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl bg-white shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold">{mode === 'add' ? '添加文献' : '编辑文献'}</h2>
            <p className="mt-1 text-sm text-slate-600">
              提示：PDF 上传区域已放到靠前位置；保存时会自动上传（也可手动点“上传PDF”）。
            </p>
          </div>
          <button
            type="button"
            className="rounded-md px-2 py-1 text-sm text-slate-600 hover:bg-slate-100"
            onClick={onClose}
          >
            关闭
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-4 overflow-y-auto px-5 py-4 md:grid-cols-2">
          <label className="block md:col-span-2">
            <div className="mb-1 text-sm font-medium text-slate-700">
              标题 <span className="text-red-600">*</span>
            </div>
            <input
              value={v.title}
              onChange={(e) => setV((s) => ({ ...s, title: e.target.value }))}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
              placeholder="必填"
            />
          </label>

          <label className="block md:col-span-2">
            <div className="mb-1 text-sm font-medium text-slate-700">上传 PDF（可选）</div>
            <div className="rounded-md border border-slate-200 bg-white p-3">
              <div className="text-sm text-slate-600">
                当前：{v.pdfName ? v.pdfName : '未上传'}
                {v.pdfId ? (
                  <>
                    {' '}
                    ·{' '}
                    <a
                      className="text-blue-600 hover:underline"
                      href={`/api/files/${v.pdfId}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      打开
                    </a>
                  </>
                ) : null}
              </div>

              <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null
                    setV((s) => ({
                      ...s,
                      pdfFile: file,
                      // 选择新文件后，先清空旧的 id/name，避免误以为已关联
                      pdfId: file ? undefined : s.pdfId,
                      pdfName: file ? undefined : s.pdfName,
                    }))
                  }}
                  className="block w-full text-sm"
                />

                <button
                  type="button"
                  className={cn(
                    'rounded-md px-3 py-2 text-sm font-medium',
                    v.pdfFile
                      ? 'bg-blue-600 text-white hover:bg-blue-700'
                      : 'bg-slate-100 text-slate-400',
                  )}
                  disabled={!v.pdfFile || uploading}
                  onClick={() => {
                    ;(async () => {
                      if (!v.pdfFile || uploading) return
                      setUploading(true)
                      setError('')
                      try {
                        const uploaded = await uploadPdf(v.pdfFile)
                        setV((s) => ({
                          ...s,
                          pdfId: uploaded.id,
                          pdfName: uploaded.originalName,
                          pdfFile: null,
                        }))
                      } catch {
                        setError('PDF 上传失败，请确认后端已启动并重试。')
                      } finally {
                        setUploading(false)
                      }
                    })()
                  }}
                >
                  {uploading ? '上传中…' : '上传PDF'}
                </button>
              </div>

              {v.pdfFile ? (
                <div className="mt-2 text-xs text-slate-500">待上传：{v.pdfFile.name}</div>
              ) : null}
            </div>
          </label>

          <label className="block">
            <div className="mb-1 text-sm font-medium text-slate-700">作者</div>
            <input
              value={v.authors}
              onChange={(e) => setV((s) => ({ ...s, authors: e.target.value }))}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
              placeholder="例如：Alice; Bob"
            />
          </label>

          <label className="block">
            <div className="mb-1 text-sm font-medium text-slate-700">期刊/会议</div>
            <input
              value={v.venue}
              onChange={(e) => setV((s) => ({ ...s, venue: e.target.value }))}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
            />
          </label>

          <label className="block">
            <div className="mb-1 text-sm font-medium text-slate-700">年份</div>
            <input
              value={v.year}
              onChange={(e) => setV((s) => ({ ...s, year: e.target.value }))}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
              inputMode="numeric"
              placeholder="例如：2024"
            />
          </label>

          <label className="block">
            <div className="mb-1 text-sm font-medium text-slate-700">DOI</div>
            <input
              value={v.doi}
              onChange={(e) => setV((s) => ({ ...s, doi: e.target.value }))}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
            />
          </label>

          <label className="block">
            <div className="mb-1 text-sm font-medium text-slate-700">阅读状态</div>
            <select
              value={v.status}
              onChange={(e) => setV((s) => ({ ...s, status: e.target.value as ReadingStatus }))}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
            >
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <div className="mb-1 text-sm font-medium text-slate-700">重要度</div>
            <select
              value={v.importance}
              onChange={(e) => setV((s) => ({ ...s, importance: Number(e.target.value) as 1 | 2 | 3 | 4 | 5 }))}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
            >
              {importanceOptions.map((x) => (
                <option key={x} value={x}>
                  {x} 星
                </option>
              ))}
            </select>
          </label>

          <label className="block md:col-span-2">
            <div className="mb-1 text-sm font-medium text-slate-700">摘要</div>
            <textarea
              value={v.abstract}
              onChange={(e) => setV((s) => ({ ...s, abstract: e.target.value }))}
              className="min-h-24 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
              placeholder="可粘贴摘要"
            />
          </label>

          <label className="block md:col-span-2">
            <div className="mb-1 text-sm font-medium text-slate-700">我的笔记</div>
            <textarea
              value={v.notes}
              onChange={(e) => setV((s) => ({ ...s, notes: e.target.value }))}
              className="min-h-24 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
              placeholder="记录你的思考、可引用句子、疑问等"
            />
          </label>
        </div>

        {error ? <div className="px-5 pb-3 text-sm text-red-600">{error}</div> : null}

        <div className="flex items-center justify-end gap-2 border-t px-5 py-4">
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
              ;(async () => {
                if (saving) return
                if (!v.title.trim()) {
                  setError('标题为必填项')
                  return
                }
                setError('')
                setSaving(true)
                try {
                  // 若用户选择了文件但还没点“上传PDF”，保存时自动上传一次
                  let next = v
                  if (v.pdfFile && !v.pdfId) {
                    setUploading(true)
                    const uploaded = await uploadPdf(v.pdfFile)
                    next = {
                      ...v,
                      pdfId: uploaded.id,
                      pdfName: uploaded.originalName,
                      pdfFile: null,
                    }
                    setV(next)
                    setUploading(false)
                  }

                  await onSubmit({
                    ...next,
                    title: next.title.trim(),
                    authors: next.authors.trim(),
                    venue: next.venue.trim(),
                    doi: next.doi.trim(),
                  })
                } catch {
                  setError('保存失败，请确认后端已启动并重试。')
                } finally {
                  setSaving(false)
                  setUploading(false)
                }
              })()
            }}
            disabled={saving || uploading}
          >
            {saving ? '保存中…' : mode === 'add' ? '添加' : '保存'}
          </button>
        </div>
      </div>
    </div>
  )
}

function AiHelpModal(props: { open: boolean; prompt: string; onClose: () => void }) {
  const { open, prompt, onClose } = props
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!open) return
    setCopied(false)
    copyToClipboard(prompt).then((ok) => setCopied(ok))
  }, [open, prompt])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full max-w-2xl rounded-xl bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">🤖 AI帮读（提示词已复制）</h2>
            <p className="mt-1 text-sm text-slate-600">
              {copied ? '已自动复制到剪贴板，直接粘贴到你的 AI 工具里即可。' : '复制失败，请手动复制。'}
            </p>
          </div>
          <button
            type="button"
            className="rounded-md px-2 py-1 text-sm text-slate-600 hover:bg-slate-100"
            onClick={onClose}
          >
            关闭
          </button>
        </div>

        <textarea
          readOnly
          value={prompt}
          className="min-h-64 w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none"
        />

        <div className="mt-4 flex items-center justify-end gap-2">
          <button
            type="button"
            className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm hover:bg-slate-50"
            onClick={() => copyToClipboard(prompt).then((ok) => setCopied(ok))}
          >
            再复制一次
          </button>
          <button
            type="button"
            className="rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
            onClick={onClose}
          >
            我知道了
          </button>
        </div>
      </div>
    </div>
  )
}

export default function LiteraturePage() {
  const items = useLiteratureStore((s) => s.items)
  const add = useLiteratureStore((s) => s.add)
  const update = useLiteratureStore((s) => s.update)
  const remove = useLiteratureStore((s) => s.remove)

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('全部')
  const [importanceFilter, setImportanceFilter] = useState<number | '全部'>('全部')
  const [query, setQuery] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Literature | null>(null)

  const [aiOpen, setAiOpen] = useState(false)
  const [aiPrompt, setAiPrompt] = useState('')
  const [pageError, setPageError] = useState<string>('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items
      .filter((x) => (statusFilter === '全部' ? true : x.status === statusFilter))
      .filter((x) => (importanceFilter === '全部' ? true : x.importance === importanceFilter))
      .filter((x) => {
        if (!q) return true
        return (
          x.title.toLowerCase().includes(q) ||
          (x.authors || '').toLowerCase().includes(q) ||
          (x.venue || '').toLowerCase().includes(q)
        )
      })
      .sort((a, b) => b.updatedAt - a.updatedAt)
  }, [items, statusFilter, importanceFilter, query])

  const initialValues: LiteratureFormValues = editing
    ? {
        title: editing.title,
        authors: editing.authors,
        venue: editing.venue,
        year: editing.year ? String(editing.year) : '',
        doi: editing.doi,
        abstract: editing.abstract,
        status: editing.status,
        importance: editing.importance,
        notes: editing.notes,
        pdfFile: null,
        pdfId: editing.pdfId,
        pdfName: editing.pdfName,
      }
    : {
        title: '',
        authors: '',
        venue: '',
        year: '',
        doi: '',
        abstract: '',
        status: '未读',
        importance: 3,
        notes: '',
        pdfFile: null,
        pdfId: undefined,
        pdfName: undefined,
      }

  const exportBib = () => {
    const bib = toBibTeX(items)
    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '')
    downloadText(`literature_${stamp}.bib`, bib || '% empty\n')
  }

  const openAi = (x: Literature) => {
    const prompt = `请帮我总结以下文献的核心问题、方法、结果和局限，并生成三个可以写在论文中的关键句。\n文献标题：${x.title}\n摘要：${x.abstract || '（无摘要）'}`
    setAiPrompt(prompt)
    setAiOpen(true)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold">文献管理</h1>
          <p className="mt-1 text-sm text-slate-600">新增/编辑/筛选/导出 BibTeX。</p>
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <button
            type="button"
            className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
            onClick={exportBib}
          >
            导出 BibTeX
          </button>
          <button
            type="button"
            className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
            onClick={() => {
              setEditing(null)
              setModalOpen(true)
            }}
          >
            + 添加文献
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:grid-cols-4">
        <label className="block lg:col-span-2">
          <div className="mb-1 text-sm font-medium text-slate-700">搜索</div>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
            placeholder="按标题 / 作者 / 期刊会议 搜索…"
          />
        </label>

        <label className="block">
          <div className="mb-1 text-sm font-medium text-slate-700">阅读状态</div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
          >
            <option value="全部">全部</option>
            {statuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <div className="mb-1 text-sm font-medium text-slate-700">重要度</div>
          <select
            value={importanceFilter}
            onChange={(e) => {
              const v = e.target.value
              setImportanceFilter(v === '全部' ? '全部' : Number(v))
            }}
            className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
          >
            <option value="全部">全部</option>
            {importanceOptions.map((x) => (
              <option key={x} value={x}>
                {x} 星
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">文献列表</h2>
          <div className="text-sm text-slate-600">共 {filtered.length} 条</div>
        </div>

        {filtered.length === 0 ? (
          <div className="mt-4 rounded-lg border border-dashed border-slate-300 p-10 text-center text-slate-600">
            暂无数据。点击右上角「添加文献」开始记录。
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {filtered.map((x) => (
              <div key={x.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="truncate text-base font-semibold text-slate-900">{x.title}</div>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                      {x.authors ? (
                        <span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-700 ring-1 ring-inset ring-slate-200">
                          作者：{x.authors}
                        </span>
                      ) : null}
                      {x.year ? (
                        <span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-700 ring-1 ring-inset ring-slate-200">
                          年份：{x.year}
                        </span>
                      ) : null}
                      <span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-700 ring-1 ring-inset ring-slate-200">
                        状态：{x.status}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-700 ring-1 ring-inset ring-slate-200">
                        重要度：{stars(x.importance)}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-700 ring-1 ring-inset ring-slate-200">
                        关联任务：{x.relatedTaskIds?.length ?? 0}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {x.pdfId ? (
                      <a
                        className="rounded-md border border-slate-200 bg-white px-2 py-1 text-sm hover:bg-slate-50"
                        href={`/api/files/${x.pdfId}`}
                        target="_blank"
                        rel="noreferrer"
                        title={x.pdfName || '打开 PDF'}
                      >
                        PDF
                      </a>
                    ) : null}
                    <button
                      type="button"
                      className="rounded-md border border-slate-200 bg-white px-2 py-1 text-sm hover:bg-slate-50"
                      onClick={() => {
                        setEditing(x)
                        setModalOpen(true)
                      }}
                    >
                      编辑
                    </button>
                    <button
                      type="button"
                      className="rounded-md border border-slate-200 bg-white px-2 py-1 text-sm hover:bg-slate-50"
                      onClick={() => {
                        const ok = window.confirm('确定删除该文献吗？')
                        if (ok) remove(x.id)
                      }}
                    >
                      删除
                    </button>
                    <button
                      type="button"
                      className="rounded-md bg-slate-900 px-2 py-1 text-sm font-medium text-white hover:bg-slate-800"
                      onClick={() => openAi(x)}
                    >
                      🤖 AI帮读
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <LiteratureModal
        open={modalOpen}
        mode={editing ? 'edit' : 'add'}
        initial={initialValues}
        onClose={() => setModalOpen(false)}
        onSubmit={async (v) => {
          const year = parseYear(v.year)
          if (editing) {
            update({
              id: editing.id,
              title: v.title,
              authors: v.authors,
              venue: v.venue,
              year,
              doi: v.doi,
              abstract: v.abstract,
              status: v.status,
              importance: v.importance,
              notes: v.notes,
              pdfId: v.pdfId,
              pdfName: v.pdfName,
            })
          } else {
            add({
              title: v.title,
              authors: v.authors,
              venue: v.venue,
              year,
              doi: v.doi,
              abstract: v.abstract,
              status: v.status,
              importance: v.importance,
              notes: v.notes,
              pdfId: v.pdfId,
              pdfName: v.pdfName,
              relatedTaskIds: [],
            })
          }
          setModalOpen(false)
          setPageError('')
        }}
      />

      <AiHelpModal open={aiOpen} prompt={aiPrompt} onClose={() => setAiOpen(false)} />

      {pageError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {pageError}
        </div>
      ) : null}
    </div>
  )
}
