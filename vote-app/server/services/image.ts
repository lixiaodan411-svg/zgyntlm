import sharp from 'sharp'
import { Readable } from 'node:stream'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { minioClient, getBucket } from '../minio.js'
import { updateImageKeys } from './work.js'

// Thumbnail generation queue
const queue: Array<() => Promise<void>> = []
let running = 0
const MAX_CONCURRENT = 3

function enqueue(task: () => Promise<void>) {
  queue.push(task)
  drain()
}

function drain() {
  while (running < MAX_CONCURRENT && queue.length > 0) {
    running++
    const task = queue.shift()!
    task().finally(() => {
      running--
      drain()
    })
  }
}

export function generateUuid(): string {
  return crypto.randomUUID()
}

export function getMinioKeyPrefix(periodId: number, workId: number): string {
  return `vote/${periodId}/${workId}`
}

// Local filesystem fallback storage
const LOCAL_STORAGE = path.join(import.meta.dirname, '..', 'data', 'uploads')
let minioAvailable: boolean | null = null

async function isMinioAvailable(): Promise<boolean> {
  if (minioAvailable !== null) return minioAvailable
  try {
    await minioClient.bucketExists(getBucket())
    minioAvailable = true
  } catch {
    minioAvailable = false
    console.warn('[Image] MinIO not available, using local filesystem fallback')
  }
  return minioAvailable
}

export async function uploadStorage(
  buffer: Buffer,
  key: string,
  _contentType: string
): Promise<void> {
  if (await isMinioAvailable()) {
    const stream = Readable.from(buffer)
    await minioClient.putObject(getBucket(), key, stream, buffer.length, {
      'Content-Type': _contentType,
    })
  } else {
    // Local filesystem fallback
    const filePath = path.join(LOCAL_STORAGE, key)
    fs.mkdirSync(path.dirname(filePath), { recursive: true })
    fs.writeFileSync(filePath, buffer)
  }
}

export async function getFromStorage(key: string): Promise<{ stream: Readable; contentType: string; size: number }> {
  if (await isMinioAvailable()) {
    const stat = await minioClient.statObject(getBucket(), key)
    const stream = await minioClient.getObject(getBucket(), key)
    return {
      stream,
      contentType: stat.metaData?.['content-type'] || 'image/jpeg',
      size: stat.size,
    }
  } else {
    const filePath = path.join(LOCAL_STORAGE, key)
    const stat = fs.statSync(filePath)
    const stream = fs.createReadStream(filePath) as unknown as Readable
    const ext = path.extname(key).toLowerCase().slice(1)
    return {
      stream,
      contentType: getContentType(key),
      size: stat.size,
    }
  }
}

// Schedule thumbnail generation (async, non-blocking)
export function scheduleThumbnails(imageId: number, originalBuffer: Buffer, originalKey: string) {
  const basePath = originalKey.replace('/original/', '').replace(/\/[^/]+$/, '')

  enqueue(async () => {
    try {
      const uuid = generateUuid()

      // Medium: 1200px wide, webp
      const mediumBuffer = await sharp(originalBuffer)
        .resize(1200, undefined, { withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer()
      const mediumKey = `${basePath}/medium/${uuid}.webp`
      await uploadStorage(mediumBuffer, mediumKey, 'image/webp')

      // Thumb: 300px wide, webp
      const thumbBuffer = await sharp(originalBuffer)
        .resize(300, undefined, { withoutEnlargement: true })
        .webp({ quality: 70 })
        .toBuffer()
      const thumbKey = `${basePath}/thumb/${uuid}.webp`
      await uploadStorage(thumbBuffer, thumbKey, 'image/webp')

      // Update DB
      updateImageKeys(imageId, { medium_key: mediumKey, thumb_key: thumbKey })
      console.log(`[Thumb] Generated for image ${imageId}`)
    } catch (err) {
      console.error(`[Thumb] Failed for image ${imageId}:`, err)
    }
  })
}

// Get content type from extension
export function getContentType(filename: string): string {
  const ext = filename.toLowerCase().split('.').pop()
  const map: Record<string, string> = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    gif: 'image/gif',
    webp: 'image/webp',
    bmp: 'image/bmp',
    tiff: 'image/tiff',
    tif: 'image/tiff',
    svg: 'image/svg+xml',
    pdf: 'application/pdf',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    txt: 'text/plain',
  }
  return map[ext || ''] || 'application/octet-stream'
}
