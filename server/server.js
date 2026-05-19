import cors from 'cors'
import express from 'express'
import multer from 'multer'
import path from 'path'
import { existsSync } from 'fs'
import { promises as fs } from 'fs'
import { fileURLToPath } from 'url'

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

app.get('/api/health', (_req, res) => {
  res.json({ ok: true })
})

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

const port = process.env.PORT ? Number(process.env.PORT) : 3001
app.listen(port, async () => {
  await ensureStorage()
  // eslint-disable-next-line no-console
  console.log(`[server] listening on http://localhost:${port}`)
})

