import cors from 'cors'
import express from 'express'
import mammoth from 'mammoth'
import multer from 'multer'
import path from 'path'
import { existsSync } from 'fs'
import { promises as fs } from 'fs'
import { fileURLToPath } from 'url'
import crypto from 'crypto'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const projectRoot = path.resolve(__dirname, '..')
const uploadsDir = path.join(projectRoot, 'uploads')
const metadataPath = path.join(uploadsDir, 'metadata.json')

function generateId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

async function ensureStorage() {
  await fs.mkdir(uploadsDir, { recursive: true })
  if (!existsSync(metadataPath)) {
    await fs.writeFile(metadataPath, JSON.stringify({ files: [] }, null, 2), 'utf8')
  }
}

async function readMetadata() {
  await ensureStorage()
  const raw = await fs.readFile(metadataPath, 'utf8')
  try {
    const parsed = JSON.parse(raw)
    if (!parsed || !Array.isArray(parsed.files)) return { files: [] }
    return parsed
  } catch {
    return { files: [] }
  }
}

async function writeMetadata(meta) {
  await fs.writeFile(metadataPath, JSON.stringify(meta, null, 2), 'utf8')
}

const storage = multer.diskStorage({
  destination: async (_req, _file, cb) => {
    try {
      await ensureStorage()
      cb(null, uploadsDir)
    } catch (e) {
      cb(e, uploadsDir)
    }
  },
  filename: (_req, file, cb) => {
    const id = generateId()
    const ext = path.extname(file.originalname || '').slice(0, 10) || '.pdf'
    cb(null, `${id}${ext}`)
  },
})

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
})

const app = express()
app.use(cors())
app.use(express.json({ limit: '50mb' }))

app.get('/api/health', (_req, res) => {
  res.json({ ok: true })
})

function countWords(text) {
  // 规则：中文/日文/韩文字符按 1 个字计；英文数字按“单词序列”计 1
  if (!text) return 0
  let count = 0
  let inLatin = false
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0
    const isCJK =
      (code >= 0x4e00 && code <= 0x9fff) ||
      (code >= 0x3400 && code <= 0x4dbf) ||
      (code >= 0x3040 && code <= 0x30ff) ||
      (code >= 0xac00 && code <= 0xd7af)
    const isLatin = /[A-Za-z0-9]/.test(ch)
    if (isCJK) {
      count += 1
      inLatin = false
      continue
    }
    if (isLatin) {
      if (!inLatin) count += 1
      inLatin = true
      continue
    }
    inLatin = false
  }
  return count
}

function parseMarkdownToChapters(markdown) {
  // 仅用 Markdown 标题 #/##/... 作为章节层级
  const lines = markdown.split(/\r?\n/g)
  const headings = []
  for (let i = 0; i < lines.length; i++) {
    const m = /^(#{1,6})\s+(.+?)\s*$/.exec(lines[i])
    if (m) {
      headings.push({ idx: i, level: m[1].length, title: m[2].trim() })
    }
  }

  const sections = []
  if (headings.length === 0) {
    // 无标题：整个当作一个章节
    const title = (lines.find((l) => l.trim()) ?? '未命名章节').trim().slice(0, 50)
    const body = markdown
    sections.push({ title, level: 1, body })
    return sections
  }

  for (let i = 0; i < headings.length; i++) {
    const h = headings[i]
    const start = h.idx + 1
    const end = i + 1 < headings.length ? headings[i + 1].idx : lines.length
    const body = lines.slice(start, end).join('\n').trim()
    sections.push({ title: h.title, level: h.level, body })
  }
  return sections
}

function stripHtml(html) {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim()
}

function parseDocxHtmlToChapters(html) {
  // mammoth 通常会输出 <h1>..</h1> 等；用它们当章节
  const re = /<(h[1-6])[^>]*>([\s\S]*?)<\/\1>/gi
  const matches = []
  let m
  while ((m = re.exec(html))) {
    matches.push({ tag: m[1].toLowerCase(), title: stripHtml(m[2]), index: m.index })
  }

  if (matches.length === 0) {
    const body = stripHtml(html)
    const title = body.split(/[\.\n]/)[0]?.trim().slice(0, 50) || '未命名文档'
    return [{ title, level: 1, body }]
  }

  const sections = []
  for (let i = 0; i < matches.length; i++) {
    const cur = matches[i]
    const next = matches[i + 1]
    const start = cur.index + 1
    const end = next ? next.index : html.length
    const chunk = html.slice(start, end)
    const body = stripHtml(chunk)
    const level = Number(cur.tag.slice(1))
    sections.push({ title: cur.title || `章节${i + 1}`, level, body })
  }
  return sections
}

/**
 * 上传 PDF
 * form-data: file=<pdf>
 */
app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    const f = req.file
    if (!f) {
      res.status(400).json({ error: 'missing file' })
      return
    }

    const id = path.parse(f.filename).name
    const meta = await readMetadata()
    meta.files.unshift({
      id,
      originalName: f.originalname,
      filename: f.filename,
      mimeType: f.mimetype,
      size: f.size,
      createdAt: Date.now(),
    })
    await writeMetadata(meta)

    res.json({
      id,
      originalName: f.originalname,
      url: `/api/files/${id}`,
    })
  } catch (e) {
    res.status(500).json({ error: 'upload failed' })
  }
})

/**
 * 下载/打开文件
 */
app.get('/api/files/:id', async (req, res) => {
  const id = req.params.id
  const meta = await readMetadata()
  const found = meta.files.find((x) => x.id === id)
  if (!found) {
    res.status(404).send('Not found')
    return
  }
  const abs = path.join(uploadsDir, found.filename)
  if (!existsSync(abs)) {
    res.status(404).send('Not found')
    return
  }
  res.sendFile(abs)
})

app.get('/api/files/:id/meta', async (req, res) => {
  const id = req.params.id
  const meta = await readMetadata()
  const found = meta.files.find((x) => x.id === id)
  if (!found) {
    res.status(404).json({ error: 'Not found' })
    return
  }
  res.json(found)
})

// ============ ONLYOFFICE 配置 ============
const ONLYOFFICE_URL = process.env.ONLYOFFICE_URL || 'http://localhost:8080'
const JWT_SECRET = process.env.JWT_SECRET || 'phd_dashboard_onlyoffice_secret_2024'

// 生成 ONLYOFFICE JWT Token
function generateOnlyOfficeToken(payload) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const signature = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64url')
  return `${header}.${body}.${signature}`
}

/**
 * 获取 ONLYOFFICE 文档编辑器配置
 * GET /api/ppt/config/:fileId
 */
app.get('/api/ppt/config/:fileId', async (req, res) => {
  try {
    const fileId = req.params.fileId
    const meta = await readMetadata()
    const found = meta.files.find((x) => x.id === fileId)
    if (!found) {
      res.status(404).json({ error: 'File not found' })
      return
    }

    const fileName = found.originalName
    const ext = path.extname(fileName).toLowerCase()
    const fileType = ext.replace('.', '') // pptx

    // 文档类型映射
    const documentType = 'presentation'

    // 构建 ONLYOFFICE 编辑器配置
    const config = {
      type: 'desktop', // desktop | mobile | embedded
      width: '100%',
      height: '100%',
      documentType,
      document: {
        title: fileName,
        url: `http://host.docker.internal:3001/api/files/${fileId}`,
        fileType,
        key: `${fileId}_${Date.now()}`, // 每次打开都用新 key，避免缓存旧结果
        permissions: {
          download: true,
          edit: true,
          print: true,
          review: false,
        },
      },
      editorConfig: {
        mode: 'edit',
        lang: 'zh-CN',
        callbackUrl: `http://host.docker.internal:3001/api/ppt/callback/${fileId}`,
        customization: {
          autosave: true,
          chat: false,
          comments: true,
          compactHeader: true,
          compactToolbar: true,
          feedback: false,
          forcesave: true,
          help: false,
          hideRightMenu: false,
          logo: {
            image: '',
            imageEmbedded: '',
            url: '',
          },
          toolbarNoTabs: false,
          uiTheme: 'theme-classic-light',
        },
      },
    }

    // JWT 已禁用，不需要 token
    // const token = generateOnlyOfficeToken(config)
    // config.token = token

    res.json(config)
  } catch (e) {
    console.error('[ppt/config] error:', e)
    res.status(500).json({ error: 'Failed to get document config' })
  }
})

/**
 * ONLYOFFICE 文档保存回调
 * POST /api/ppt/callback/:fileId
 */
app.post('/api/ppt/callback/:fileId', async (req, res) => {
  try {
    const fileId = req.params.fileId
    const body = req.body

    // 验证 status
    const status = body.status

    // status = 2: 文档已关闭，无修改
    // status = 3: 文档已关闭，有修改，需要保存
    // status = 6: 文档编辑中，强制保存
    if (status === 2 || status === 3 || status === 6) {
      const downloadUrl = body.url
      if (downloadUrl && (status === 3 || status === 6)) {
        // 从 ONLYOFFICE 下载修改后的文件
        const response = await fetch(downloadUrl)
        if (response.ok) {
          const buffer = Buffer.from(await response.arrayBuffer())
          const meta = await readMetadata()
          const found = meta.files.find((x) => x.id === fileId)
          if (found) {
            const abs = path.join(uploadsDir, found.filename)
            await fs.writeFile(abs, buffer)
            // 更新 key 以便下次打开时刷新缓存
            found.updatedAt = Date.now()
            await writeMetadata(meta)
            console.log(`[ppt/callback] saved updated file: ${found.originalName}`)
          }
        }
      }
      // 返回 0 表示成功处理
      res.json({ error: 0 })
      return
    }

    // 其他状态直接返回成功
    res.json({ error: 0 })
  } catch (e) {
    console.error('[ppt/callback] error:', e)
    res.status(500).json({ error: 'Callback processing failed' })
  }
})

/**
 * 上传 PPT 文件（专用端点）
 * POST /api/ppt/upload
 * form-data: file=<pptx>
 */
app.post('/api/ppt/upload', upload.single('file'), async (req, res) => {
  try {
    const f = req.file
    if (!f) {
      res.status(400).json({ error: 'missing file' })
      return
    }

    // 验证文件类型
    const ext = path.extname(f.originalname || '').toLowerCase()
    if (ext !== '.pptx' && ext !== '.ppt') {
      res.status(400).json({ error: '仅支持 .pptx 格式的 PowerPoint 文件' })
      return
    }

    const id = path.parse(f.filename).name
    const meta = await readMetadata()
    meta.files.unshift({
      id,
      originalName: f.originalname,
      filename: f.filename,
      mimeType: f.mimetype,
      size: f.size,
      createdAt: Date.now(),
    })
    await writeMetadata(meta)

    res.json({
      id,
      originalName: f.originalname,
      url: `/api/files/${id}`,
      configUrl: `/api/ppt/config/${id}`,
    })
  } catch (e) {
    console.error('[ppt/upload] error:', e)
    res.status(500).json({ error: 'upload failed' })
  }
})

const port = process.env.PORT ? Number(process.env.PORT) : 3001

/**
 * 导入写作稿（docx / md）
 * form-data: file=<docx|md>
 */
app.post('/api/writing/import', upload.single('file'), async (req, res) => {
  try {
    const f = req.file
    if (!f) {
      res.status(400).json({ error: 'missing file' })
      return
    }
    const ext = path.extname(f.originalname || '').toLowerCase()
    const abs = path.join(uploadsDir, f.filename)

    let title = path.parse(f.originalname).name || '未命名写作稿'
    let draft = ''
    let sections = []

    if (ext === '.md' || ext === '.markdown') {
      draft = await fs.readFile(abs, 'utf8')
      const parsed = parseMarkdownToChapters(draft)
      sections = parsed.map((s) => ({
        title: s.title,
        level: s.level,
        words: countWords(s.body),
      }))
      if (parsed[0]?.title) title = parsed[0].title
    } else if (ext === '.docx') {
      const result = await mammoth.convertToHtml({ path: abs })
      const html = result.value || ''
      const parsed = parseDocxHtmlToChapters(html)
      sections = parsed.map((s) => ({
        title: s.title,
        level: s.level,
        words: countWords(s.body),
      }))
      draft = parsed
        .map((s) => `${'#'.repeat(Math.min(6, Math.max(1, s.level)))} ${s.title}\n\n${s.body}\n`)
        .join('\n')
      if (parsed[0]?.title) title = parsed[0].title
    } else {
      res.status(400).json({ error: 'unsupported file type' })
      return
    }

    const totalWords = sections.reduce((sum, x) => sum + (Number.isFinite(x.words) ? x.words : 0), 0)

    res.json({
      title,
      totalWords,
      sections,
      draft,
      file: { originalName: f.originalname, id: path.parse(f.filename).name },
    })
  } catch (e) {
    res.status(500).json({ error: 'import failed' })
  }
})

app.listen(port, async () => {
  await ensureStorage()
  // eslint-disable-next-line no-console
  console.log(`[server] listening on http://localhost:${port}`)
  console.log(`[server] ONLYOFFICE URL: ${ONLYOFFICE_URL}`)
})
