import { useEffect, useState } from 'react'

type PptEditorProps = {
  fileId: string
  fileName: string
  onClose: () => void
}

export default function PptEditor({ fileId, fileName, onClose }: PptEditorProps) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editUrl, setEditUrl] = useState('')

  useEffect(() => {
    let mounted = true

    async function init() {
      try {
        // 获取文件下载链接
        const fileUrl = `http://localhost:3001/api/files/${fileId}`
        
        // 使用微软 Office Online Viewer/Editor
        // 注意：这需要在公网可访问的 URL，本地开发时可以用 ngrok 或类似工具
        // 作为替代方案，我们使用本地预览 + 下载编辑的方式
        
        if (!mounted) return
        
        // 由于 Office Online 需要公网 URL，这里改用本地方式：
        // 1. 提供下载链接让用户用本地 PowerPoint 打开
        // 2. 或者使用简单的 PPTX 预览库
        
        setEditUrl(fileUrl)
        setLoading(false)
      } catch (e) {
        if (mounted) {
          setError(e instanceof Error ? e.message : '加载失败')
          setLoading(false)
        }
      }
    }

    init()
  }, [fileId])

  const handleDownload = () => {
    window.open(editUrl, '_blank')
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-white">
      {/* 顶部工具栏 */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2">
        <div className="flex items-center gap-3">
          <div className="text-sm font-medium text-slate-700">PPT 查看器</div>
          {loading && (
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              正在加载…
            </div>
          )}
        </div>
        <button
          type="button"
          className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm hover:bg-slate-50"
          onClick={onClose}
        >
          ✕ 关闭
        </button>
      </div>

      {/* 内容区域 */}
      <div className="flex-1 relative flex items-center justify-center bg-slate-100">
        {error ? (
          <div className="text-center">
            <div className="mb-3 text-4xl">⚠️</div>
            <div className="mb-2 text-lg font-medium text-red-600">{error}</div>
          </div>
        ) : (
          <div className="text-center">
            <div className="mb-6 text-6xl">📊</div>
            <div className="mb-2 text-lg font-medium">{fileName}</div>
            <div className="mb-6 text-sm text-slate-500">
              由于浏览器安全限制，在线编辑 PPT 需要额外的配置。
            </div>
            <div className="space-y-3">
              <button
                type="button"
                className="block w-full rounded-md bg-blue-600 px-6 py-3 text-sm font-medium text-white hover:bg-blue-700"
                onClick={handleDownload}
              >
                📥 下载到本地用 PowerPoint 编辑
              </button>
              <button
                type="button"
                className="block w-full rounded-md border border-slate-200 bg-white px-6 py-3 text-sm hover:bg-slate-50"
                onClick={onClose}
              >
                返回
              </button>
            </div>
            <div className="mt-6 text-xs text-slate-400 max-w-md">
              提示：编辑完成后，您可以重新上传文件到本项目。
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
