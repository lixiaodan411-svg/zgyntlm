import type { IncomingMessage, ServerResponse } from 'node:http'
import { URL } from 'node:url'
import Busboy from 'busboy'
import * as periodService from './services/period.js'
import * as workService from './services/work.js'
import * as voteService from './services/vote.js'
import * as imageService from './services/image.js'
import * as exportService from './services/export.js'
import * as tiebreakerService from './services/tiebreaker.js'
import * as notificationService from './services/notification.js'
import { ensureBucket } from './minio.js'
import { startScheduler } from './scheduler.js'
import type { RequestContext } from './types.js'

// Initialize on import
let initialized = false
async function init() {
  if (initialized) return
  initialized = true
  try {
    await ensureBucket()
    console.log('[Vote] MinIO bucket ready')
  } catch (err) {
    console.warn('[Vote] MinIO not available, image features disabled:', (err as Error).message)
  }
  startScheduler()
  console.log('[Vote] Server handler initialized')
}

// --- Helpers ---

function getContext(req: IncomingMessage): RequestContext {
  const userId = (req.headers['x-user-id'] as string) || ''
  const userName = decodeURIComponent((req.headers['x-user-name'] as string) || '')
  return { userId, userName }
}

function parseQuery(url: string): URLSearchParams {
  const parsed = new URL(url, 'http://localhost')
  return parsed.searchParams
}

function json(res: ServerResponse, data: unknown, status = 200) {
  res.writeHead(status, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(data))
}

function error(res: ServerResponse, message: string, status = 400) {
  json(res, { error: message }, status)
}

async function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    req.on('data', (chunk: Buffer) => chunks.push(chunk))
    req.on('end', () => resolve(Buffer.concat(chunks).toString()))
    req.on('error', reject)
  })
}

async function parseJson(req: IncomingMessage): Promise<unknown> {
  const body = await readBody(req)
  return JSON.parse(body)
}

interface ParsedFile {
  fieldname: string
  filename: string
  buffer: Buffer
  mimetype: string
}

async function parseMultipart(req: IncomingMessage): Promise<{ fields: Record<string, string>; files: ParsedFile[] }> {
  return new Promise((resolve, reject) => {
    const fields: Record<string, string> = {}
    const files: ParsedFile[] = []
    const busboy = Busboy({ headers: req.headers })

    busboy.on('field', (name: string, val: string) => {
      fields[name] = val
    })

    busboy.on('file', (name: string, stream: NodeJS.ReadableStream, info: { filename: string; mimeType: string }) => {
      const chunks: Buffer[] = []
      stream.on('data', (chunk: Buffer) => chunks.push(chunk))
      stream.on('end', () => {
        files.push({
          fieldname: name,
          filename: info.filename,
          buffer: Buffer.concat(chunks),
          mimetype: info.mimeType,
        })
      })
    })

    busboy.on('finish', () => resolve({ fields, files }))
    busboy.on('error', reject)
    req.pipe(busboy)
  })
}

// --- Route handler ---

// Strip the /api/vote prefix and match
type RouteHandler = (
  req: IncomingMessage,
  res: ServerResponse,
  ctx: RequestContext,
  params: { path: string; query: URLSearchParams; match: RegExpMatchArray | null }
) => Promise<void> | void

export async function handleRequest(req: IncomingMessage, res: ServerResponse): Promise<boolean> {
  await init()

  const url = req.url || '/'
  const method = req.method || 'GET'

  // Only handle /api/vote/* routes
  if (!url.startsWith('/api/vote/') && url !== '/api/vote') return false

  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,X-User-Id,X-User-Name')

  if (method === 'OPTIONS') {
    res.writeHead(204)
    res.end()
    return true
  }

  const ctx = getContext(req)
  const path = url.replace(/^\/api\/vote/, '').split('?')[0] || '/'
  const query = parseQuery(url)

  try {
    await route(method, path, req, res, ctx, query)
  } catch (err) {
    console.error('[Vote] Error:', err)
    error(res, 'Internal server error', 500)
  }

  return true
}

async function route(
  method: string,
  path: string,
  req: IncomingMessage,
  res: ServerResponse,
  ctx: RequestContext,
  query: URLSearchParams
) {
  let match: RegExpMatchArray | null

  // === PERIODS ===

  if (method === 'GET' && path === '/periods') {
    return json(res, periodService.listPeriods())
  }

  if (method === 'GET' && path === '/periods/current') {
    const current = periodService.getCurrentPeriod()
    if (!current) return json(res, null)
    return json(res, current)
  }

  if (method === 'POST' && path === '/admin/periods') {
    const body = await parseJson(req) as {
      title: string; submit_start: string; submit_end: string
      vote_start: string; vote_end: string
      max_votes_per_category?: number; max_unvotes_per_category?: number
      categories: { name: string; label: string }[]
    }
    const period = periodService.createPeriod(body)
    return json(res, period, 201)
  }

  match = path.match(/^\/admin\/periods\/(\d+)$/)
  if (match && method === 'PUT') {
    const body = await parseJson(req) as Record<string, unknown>
    const period = periodService.updatePeriod(Number(match[1]), body as Parameters<typeof periodService.updatePeriod>[1])
    if (!period) return error(res, 'Period not found', 404)
    return json(res, period)
  }

  match = path.match(/^\/admin\/periods\/(\d+)\/status$/)
  if (match && method === 'PUT') {
    const body = await parseJson(req) as { status: string }
    const period = periodService.updatePeriodStatus(Number(match[1]), body.status as Parameters<typeof periodService.updatePeriodStatus>[1])
    if (!period) return error(res, 'Period not found', 404)
    return json(res, period)
  }

  match = path.match(/^\/admin\/periods\/(\d+)\/publish$/)
  if (match && method === 'PUT') {
    const period = periodService.updatePeriodStatus(Number(match[1]), 'published')
    if (!period) return error(res, 'Period not found', 404)
    notificationService.broadcastNotification(
      'published', `${period.title} 结果已公布`, '快来查看本月评优结果！', period.id
    )
    return json(res, period)
  }

  // === WORKS ===

  if (method === 'GET' && path === '/works') {
    const periodId = Number(query.get('period_id'))
    const category = query.get('category') || undefined
    if (!periodId) return error(res, 'period_id required')
    const works = workService.listWorks(periodId, category)

    // If period is in voting status, hide vote_count
    const period = periodService.getPeriod(periodId)
    if (period?.status === 'voting') {
      return json(res, works.map(w => ({ ...w, vote_count: -1 })))
    }
    return json(res, works)
  }

  match = path.match(/^\/works\/(\d+)$/)
  if (match && method === 'GET') {
    const work = workService.getWork(Number(match[1]))
    if (!work) return error(res, 'Work not found', 404)
    return json(res, work)
  }

  if (method === 'GET' && path === '/my-works') {
    const periodId = Number(query.get('period_id'))
    if (!periodId) return error(res, 'period_id required')
    if (!ctx.userId) return error(res, 'Not authenticated', 401)
    return json(res, workService.getMyWorks(periodId, ctx.userId))
  }

  if (method === 'POST' && path === '/works') {
    if (!ctx.userId) return error(res, 'Not authenticated', 401)
    const { fields, files } = await parseMultipart(req)

    const periodId = Number(fields.period_id)
    const categoryId = Number(fields.category_id)
    const period = periodService.getPeriod(periodId)
    if (!period || period.status !== 'submitting') {
      return error(res, '当前不在提交期')
    }

    const work = workService.createWork({
      period_id: periodId,
      category_id: categoryId,
      submitter_id: ctx.userId,
      submitter_name: ctx.userName,
      sku: fields.sku || '',
      highlights: fields.highlights || '',
    })

    // Upload images
    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      const uuid = imageService.generateUuid()
      const ext = file.filename.split('.').pop() || 'jpg'
      const key = `${imageService.getMinioKeyPrefix(periodId, work.id)}/original/${uuid}.${ext}`

      await imageService.uploadStorage(file.buffer, key, file.mimetype)

      const label = fields[`label_${i}`] || '原图'
      const promptText = fields[`prompt_${i}`] || undefined

      const img = workService.addImage({
        work_id: work.id,
        label,
        original_key: key,
        sort_order: i,
        prompt_text: promptText,
        file_size: file.buffer.length,
        original_name: file.filename,
      })

      // Schedule thumbnail generation
      imageService.scheduleThumbnails(img.id, file.buffer, key)
    }

    // Set cover image
    if (fields.cover_index !== undefined) {
      const images = workService.getWorkImages(work.id)
      const coverIdx = Number(fields.cover_index)
      if (images[coverIdx]) {
        workService.updateWork(work.id, ctx.userId, { cover_image_id: images[coverIdx].id })
      }
    }

    const fullWork = workService.getWork(work.id)
    return json(res, fullWork, 201)
  }

  match = path.match(/^\/works\/(\d+)$/)
  if (match && method === 'PUT') {
    if (!ctx.userId) return error(res, 'Not authenticated', 401)
    const body = await parseJson(req) as { sku?: string; highlights?: string; cover_image_id?: number }
    const work = workService.updateWork(Number(match[1]), ctx.userId, body)
    if (!work) return error(res, 'Work not found or not yours', 404)
    return json(res, work)
  }

  match = path.match(/^\/admin\/works\/(\d+)\/hide$/)
  if (match && method === 'PUT') {
    const body = await parseJson(req) as { hidden: boolean }
    workService.hideWork(Number(match[1]), body.hidden)
    return json(res, { ok: true })
  }

  // === UPLOAD ===

  if (method === 'POST' && path === '/upload') {
    if (!ctx.userId) return error(res, 'Not authenticated', 401)
    const { fields, files } = await parseMultipart(req)
    const periodId = Number(fields.period_id)
    const workId = Number(fields.work_id)

    const uploaded: { id: number; original_key: string }[] = []
    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      const uuid = imageService.generateUuid()
      const ext = file.filename.split('.').pop() || 'jpg'
      const key = `${imageService.getMinioKeyPrefix(periodId, workId)}/original/${uuid}.${ext}`

      await imageService.uploadStorage(file.buffer, key, file.mimetype)

      const label = fields[`label_${i}`] || '原图'
      const promptText = fields[`prompt_${i}`] || undefined

      const img = workService.addImage({
        work_id: workId,
        label,
        original_key: key,
        sort_order: i,
        prompt_text: promptText,
        file_size: file.buffer.length,
        original_name: file.filename,
      })

      imageService.scheduleThumbnails(img.id, file.buffer, key)
      uploaded.push({ id: img.id, original_key: key })
    }

    return json(res, uploaded, 201)
  }

  // === IMAGE PROXY ===

  match = path.match(/^\/images\/(.+)$/)
  if (match && method === 'GET') {
    try {
      const key = decodeURIComponent(match[1])
      const { stream, contentType, size } = await imageService.getFromStorage(key)
      res.writeHead(200, {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000',
        'Content-Length': String(size),
      })
      stream.pipe(res)
    } catch {
      error(res, 'Image not found', 404)
    }
    return
  }

  // === VOTES ===

  if (method === 'GET' && path === '/my-votes') {
    const periodId = Number(query.get('period_id'))
    if (!periodId) return error(res, 'period_id required')
    if (!ctx.userId) return error(res, 'Not authenticated', 401)
    const myVotes = voteService.getMyVotes(periodId, ctx.userId)
    const voteCounts = voteService.getVoteCountsByCategory(periodId)
    return json(res, { votes: myVotes, voterCounts: voteCounts })
  }

  if (method === 'POST' && path === '/votes') {
    if (!ctx.userId) return error(res, 'Not authenticated', 401)
    const body = await parseJson(req) as { work_id: number; reason: string }
    const work = workService.getWork(body.work_id)
    if (!work) return error(res, 'Work not found', 404)

    const period = periodService.getPeriod(work.period_id)
    if (!period || period.status !== 'voting') return error(res, '当前不在投票期')

    const result = voteService.castVote({
      work_id: body.work_id,
      voter_id: ctx.userId,
      voter_name: ctx.userName,
      reason: body.reason,
      period_id: work.period_id,
      category_id: work.category_id,
      max_votes: period.max_votes_per_category,
    })

    if (!result.ok) return error(res, result.error!)
    return json(res, { ok: true })
  }

  match = path.match(/^\/votes\/(\d+)$/)
  if (match && method === 'DELETE') {
    if (!ctx.userId) return error(res, 'Not authenticated', 401)
    const body = await parseJson(req) as { reason: string }
    const workId = Number(match[1])
    const work = workService.getWork(workId)
    if (!work) return error(res, 'Work not found', 404)

    const period = periodService.getPeriod(work.period_id)
    if (!period || period.status !== 'voting') return error(res, '当前不在投票期')

    const result = voteService.removeVote({
      work_id: workId,
      voter_id: ctx.userId,
      reason: body.reason,
      period_id: work.period_id,
      category_id: work.category_id,
      max_unvotes: period.max_unvotes_per_category,
    })

    if (!result.ok) return error(res, result.error!)
    return json(res, { ok: true })
  }

  // === TIEBREAKERS ===

  if (method === 'POST' && path === '/admin/tiebreakers') {
    const body = await parseJson(req) as { period_id: number; category_id: number; work_ids: number[] }
    const tb = tiebreakerService.createTiebreaker(body.period_id, body.category_id, body.work_ids)
    return json(res, tb, 201)
  }

  if (method === 'GET' && path === '/tiebreakers/current') {
    const periodId = Number(query.get('period_id'))
    if (!periodId) return error(res, 'period_id required')
    const tb = tiebreakerService.getCurrentTiebreaker(periodId)
    return json(res, tb || null)
  }

  match = path.match(/^\/tiebreakers\/(\d+)\/vote$/)
  if (match && method === 'POST') {
    if (!ctx.userId) return error(res, 'Not authenticated', 401)
    const body = await parseJson(req) as { work_id: number }
    const result = tiebreakerService.castTiebreakerVote(Number(match[1]), body.work_id, ctx.userId)
    if (!result.ok) return error(res, result.error!)
    return json(res, { ok: true })
  }

  // === EXPORT ===

  if (method === 'GET' && path === '/admin/export/excel') {
    const periodId = Number(query.get('period_id'))
    if (!periodId) return error(res, 'period_id required')

    const XLSX = await import('xlsx')
    const categories = periodService.getCategories(periodId)
    const wb = XLSX.utils.book_new()

    for (const cat of categories) {
      const works = workService.listWorks(periodId, cat.name)
      const data = works.map((w, i) => ({
        '排名': i + 1,
        '编号': w.serial_no,
        '提交人': w.submitter_name,
        'SKU': w.sku,
        '亮点': w.highlights,
        '票数': w.vote_count,
        '图片数': w.images.length,
      }))
      // Sort by vote_count desc
      data.sort((a, b) => b['票数'] - a['票数'])
      data.forEach((d, i) => d['排名'] = i + 1)

      const ws = XLSX.utils.json_to_sheet(data)
      XLSX.utils.book_append_sheet(wb, ws, cat.label)
    }

    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })
    res.writeHead(200, {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="vote-export-${periodId}.xlsx"`,
    })
    res.end(buf)
    return
  }

  // === LIVE / RESULTS ===

  if (method === 'GET' && path === '/live/results') {
    const periodId = Number(query.get('period_id'))
    if (!periodId) return error(res, 'period_id required')
    const results = exportService.getResults(periodId)
    if (!results) return error(res, 'Results not available', 404)
    return json(res, results)
  }

  if (method === 'GET' && path === '/live/reveal') {
    const periodId = Number(query.get('period_id'))
    if (!periodId) return error(res, 'period_id required')
    const sequence = exportService.getRevealSequence(periodId)
    if (!sequence) return error(res, 'Results not available', 404)
    return json(res, sequence)
  }

  // === NOTIFICATIONS ===

  if (method === 'GET' && path === '/notifications') {
    if (!ctx.userId) return error(res, 'Not authenticated', 401)
    return json(res, notificationService.getNotifications(ctx.userId))
  }

  match = path.match(/^\/notifications\/(\d+)\/read$/)
  if (match && method === 'PUT') {
    if (!ctx.userId) return error(res, 'Not authenticated', 401)
    notificationService.markRead(Number(match[1]), ctx.userId)
    return json(res, { ok: true })
  }

  // === 404 ===
  error(res, 'Not found', 404)
}
