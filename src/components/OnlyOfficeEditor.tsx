import { useEffect, useRef, useState } from 'react'

/* eslint-disable @typescript-eslint/no-explicit-any */

type OnlyOfficeEditorProps = {
  fileId: string
  onClose: () => void
}

export default function OnlyOfficeEditor({ fileId, onClose }: OnlyOfficeEditorProps) {
  const editorRef = useRef<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let mounted = true

    async function initEditor() {
      try {
        // 1. 加载 ONLYOFFICE API 脚本
        // 加载后全局变量为 window.DocsAPI.DocEditor
        const DocsAPI = (window as any).DocsAPI
        if (!DocsAPI || !DocsAPI.DocEditor) {
          await new Promise<void>((resolve, reject) => {
            if (document.getElementById('onlyoffice-api-script')) {
              // 脚本标签已存在，等一下再检查
              setTimeout(() => {
                if ((window as any).DocsAPI?.DocEditor) resolve()
                else reject(new Error('ONLYOFFICE API 脚本加载失败'))
              }, 2000)
              return
            }
            const script = document.createElement('script')
            script.id = 'onlyoffice-api-script'
            script.src = '/onlyoffice/web-apps/apps/api/documents/api.js'
            script.onload = () => {
              // 脚本加载后 DocsAPI 可能需要一点时间初始化
              setTimeout(resolve, 500)
            }
            script.onerror = () => reject(new Error('无法加载 ONLYOFFICE 编辑器，请确认 Docker 容器已启动（docker compose up -d）'))
            document.head.appendChild(script)
          })
        }

        if (!mounted) return

        // 2. 获取文档配置
        const configRes = await fetch(`/api/ppt/config/${fileId}`)
        if (!configRes.ok) {
          throw new Error('获取文档配置失败')
        }
        const config = await configRes.json()

        if (!mounted) return

        // 3. 创建编辑器实例 —— 使用 DocsAPI.DocEditor
        const DocEditorCtor = (window as any).DocsAPI?.DocEditor
        if (!DocEditorCtor) {
          throw new Error('ONLYOFFICE API 未正确加载（DocsAPI.DocEditor 不存在）')
        }

        const editor = new DocEditorCtor('onlyoffice-editor-container', {
          ...config,
          events: {
            onAppReady: () => {
              console.log('[OnlyOffice] onAppReady')
              if (mounted) setLoading(false)
            },
            onError: (eventData: any) => {
              console.error('[OnlyOffice] onError:', eventData)
              if (mounted) {
                setError('编辑器加载出错，请刷新重试')
                setLoading(false)
              }
            },
            onDocumentReady: () => {
              console.log('[OnlyOffice] onDocumentReady')
            },
          },
        })

        editorRef.current = editor
      } catch (e) {
        if (mounted) {
          setError(e instanceof Error ? e.message : '加载编辑器失败')
          setLoading(false)
        }
      }
    }

    initEditor()

    return () => {
      mounted = false
      if (editorRef.current) {
        try {
          editorRef.current.destroyEditor()
        } catch {
          // ignore
        }
        editorRef.current = null
      }
    }
  }, [fileId])

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-white">
      {/* 顶部工具栏 */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2">
        <div className="flex items-center gap-3">
          <div className="text-sm font-medium text-slate-700">PPT 编辑器</div>
          {loading && (
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              正在加载编辑器…
            </div>
          )}
        </div>
        <button
          type="button"
          className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm hover:bg-slate-50"
          onClick={onClose}
        >
          ✕ 关闭编辑器
        </button>
      </div>

      {/* ONLYOFFICE 编辑器容器 */}
      <div className="flex-1 relative">
        {error ? (
          <div className="flex h-full items-center justify-center">
            <div className="text-center">
              <div className="mb-3 text-4xl">⚠️</div>
              <div className="mb-2 text-lg font-medium text-red-600">{error}</div>
              <div className="text-sm text-slate-500">
                请确保 ONLYOFFICE Docker 容器已启动：
                <br />
                <code className="mt-1 inline-block rounded bg-slate-100 px-2 py-1 text-xs">
                  docker compose up -d
                </code>
              </div>
              <button
                type="button"
                className="mt-4 rounded-md bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
                onClick={onClose}
              >
                返回
              </button>
            </div>
          </div>
        ) : (
          <div
            id="onlyoffice-editor-container"
            className="h-full w-full"
          />
        )}
      </div>
    </div>
  )
}
