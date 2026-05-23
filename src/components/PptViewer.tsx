import { useEffect, useRef, useState } from 'react'

/* eslint-disable @typescript-eslint/no-explicit-any */

type PptViewerProps = {
  fileId: string
  fileName: string
  onClose: () => void
}

export default function PptViewer({ fileId, fileName, onClose }: PptViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [currentPage, setCurrentPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [slides, setSlides] = useState<HTMLDivElement[]>([])

  useEffect(() => {
    let mounted = true

    async function loadPpt() {
      try {
        // 1. 获取 PPT 文件
        const response = await fetch(`/api/files/${fileId}`)
        if (!response.ok) throw new Error('文件加载失败')

        const blob = await response.blob()
        const arrayBuffer = await blob.arrayBuffer()

        if (!mounted) return

        // 2. 使用 pptxjs 解析
        // 动态导入 pptxjs
        const PptxJs = (await import('pptxjs')).default

        if (!containerRef.current) return

        // 清空容器
        containerRef.current.innerHTML = ''

        // 创建 pptxjs 实例
        const pptx = new PptxJs(arrayBuffer, containerRef.current)

        // 加载并渲染
        pptx.load().then(() => {
          if (!mounted) return
          
          // 获取所有幻灯片
          const slideElements = containerRef.current?.querySelectorAll('.slide') || []
          setTotalPages(slideElements.length)
          
          // 将幻灯片转为数组便于导航
          const slideArray = Array.from(slideElements) as HTMLDivElement[]
          setSlides(slideArray)
          
          // 默认显示第一页
          if (slideArray.length > 0) {
            slideArray.forEach((s, i) => {
              s.style.display = i === 0 ? 'block' : 'none'
            })
            setCurrentPage(0)
          }
          
          setLoading(false)
        }).catch((err: Error) => {
          console.error('PPT 解析错误:', err)
          setError('PPT 文件解析失败，请确保文件格式正确')
          setLoading(false)
        })
      } catch (e) {
        if (mounted) {
          setError(e instanceof Error ? e.message : '加载失败')
          setLoading(false)
        }
      }
    }

    loadPpt()

    return () => {
      mounted = false
    }
  }, [fileId])

  // 翻页
  const goToPage = (page: number) => {
    if (page < 0 || page >= slides.length) return
    
    slides.forEach((s, i) => {
      s.style.display = i === page ? 'block' : 'none'
    })
    setCurrentPage(page)
  }

  // 下载文件
  const handleDownload = () => {
    window.open(`/api/files/${fileId}`, '_blank')
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-900">
      {/* 顶部工具栏 */}
      <div className="flex items-center justify-between bg-slate-800 px-4 py-2 text-white">
        <div className="flex items-center gap-4">
          <div className="text-sm font-medium">{fileName}</div>
          {totalPages > 0 && (
            <div className="text-sm text-slate-400">
              第 {currentPage + 1} / {totalPages} 页
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="rounded-md bg-blue-600 px-3 py-1.5 text-sm hover:bg-blue-700"
            onClick={handleDownload}
          >
            📥 下载编辑
          </button>
          <button
            type="button"
            className="rounded-md border border-slate-600 px-3 py-1.5 text-sm hover:bg-slate-700"
            onClick={onClose}
          >
            ✕ 关闭
          </button>
        </div>
      </div>

      {/* 内容区域 */}
      <div className="flex-1 relative overflow-hidden bg-slate-700">
        {loading ? (
          <div className="flex h-full items-center justify-center">
            <div className="text-center text-white">
              <svg className="mx-auto h-12 w-12 animate-spin text-blue-400" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <div className="mt-4 text-sm text-slate-300">正在加载 PPT...</div>
            </div>
          </div>
        ) : error ? (
          <div className="flex h-full items-center justify-center">
            <div className="text-center">
              <div className="mb-3 text-4xl">⚠️</div>
              <div className="mb-2 text-lg font-medium text-red-400">{error}</div>
              <button
                type="button"
                className="mt-4 rounded-md bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
                onClick={handleDownload}
              >
                下载到本地查看
              </button>
            </div>
          </div>
        ) : (
          <div className="flex h-full">
            {/* 左侧缩略图 */}
            <div className="w-32 overflow-y-auto border-r border-slate-600 bg-slate-800 p-2">
              {slides.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  className={`mb-2 w-full rounded border-2 p-1 text-xs ${
                    i === currentPage ? 'border-blue-500 bg-slate-700' : 'border-slate-600 bg-slate-900 hover:border-slate-500'
                  }`}
                  onClick={() => goToPage(i)}
                >
                  <div className="flex h-16 items-center justify-center bg-white text-slate-600">
                    {i + 1}
                  </div>
                </button>
              ))}
            </div>

            {/* 主内容区 */}
            <div className="flex-1 overflow-auto p-4">
              <div 
                ref={containerRef}
                className="mx-auto bg-white shadow-xl"
                style={{ maxWidth: '900px' }}
              />
            </div>
          </div>
        )}
      </div>

      {/* 底部导航 */}
      {!loading && !error && totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 bg-slate-800 px-4 py-3">
          <button
            type="button"
            className="rounded-md border border-slate-600 px-4 py-2 text-sm text-white hover:bg-slate-700 disabled:opacity-50"
            onClick={() => goToPage(currentPage - 1)}
            disabled={currentPage === 0}
          >
            ← 上一页
          </button>
          <div className="flex gap-1">
            {Array.from({ length: Math.min(totalPages, 10) }, (_, i) => (
              <button
                key={i}
                type="button"
                className={`h-2 w-2 rounded-full ${i === currentPage ? 'bg-blue-500' : 'bg-slate-500 hover:bg-slate-400'}`}
                onClick={() => goToPage(i)}
              />
            ))}
            {totalPages > 10 && <span className="text-slate-400">...</span>}
          </div>
          <button
            type="button"
            className="rounded-md border border-slate-600 px-4 py-2 text-sm text-white hover:bg-slate-700 disabled:opacity-50"
            onClick={() => goToPage(currentPage + 1)}
            disabled={currentPage === totalPages - 1}
          >
            下一页 →
          </button>
        </div>
      )}
    </div>
  )
}
