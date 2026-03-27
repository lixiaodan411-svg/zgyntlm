import db from '../db.js'
import type { DbWork, DbImage, DbCategory } from '../types.js'

interface WorkWithImages extends DbWork {
  images: DbImage[]
  category_name: string
  category_label: string
}

export function listWorks(periodId: number, categoryName?: string): WorkWithImages[] {
  let works: (DbWork & { category_name: string; category_label: string })[]

  if (categoryName) {
    works = db.prepare(`
      SELECT w.*, c.name as category_name, c.label as category_label
      FROM works w JOIN categories c ON w.category_id = c.id
      WHERE w.period_id = ? AND c.name = ? AND w.is_hidden = 0
      ORDER BY w.serial_no
    `).all(periodId, categoryName) as typeof works
  } else {
    works = db.prepare(`
      SELECT w.*, c.name as category_name, c.label as category_label
      FROM works w JOIN categories c ON w.category_id = c.id
      WHERE w.period_id = ? AND w.is_hidden = 0
      ORDER BY c.sort_order, w.serial_no
    `).all(periodId) as typeof works
  }

  return works.map(w => ({
    ...w,
    images: getWorkImages(w.id),
  }))
}

export function getWork(id: number): WorkWithImages | null {
  const work = db.prepare(`
    SELECT w.*, c.name as category_name, c.label as category_label
    FROM works w JOIN categories c ON w.category_id = c.id
    WHERE w.id = ?
  `).get(id) as (DbWork & { category_name: string; category_label: string }) | undefined
  if (!work) return null
  return { ...work, images: getWorkImages(id) }
}

export function getWorkImages(workId: number): DbImage[] {
  return db.prepare(
    'SELECT * FROM images WHERE work_id = ? ORDER BY sort_order'
  ).all(workId) as DbImage[]
}

export function getMyWorks(periodId: number, submitterId: string): WorkWithImages[] {
  const works = db.prepare(`
    SELECT w.*, c.name as category_name, c.label as category_label
    FROM works w JOIN categories c ON w.category_id = c.id
    WHERE w.period_id = ? AND w.submitter_id = ?
    ORDER BY c.sort_order
  `).all(periodId, submitterId) as (DbWork & { category_name: string; category_label: string })[]

  return works.map(w => ({
    ...w,
    images: getWorkImages(w.id),
  }))
}

export function createWork(data: {
  period_id: number
  category_id: number
  submitter_id: string
  submitter_name: string
  sku: string
  highlights: string
}): DbWork {
  // Generate serial number: count existing works in this category + 1
  const count = db.prepare(
    'SELECT COUNT(*) as cnt FROM works WHERE period_id = ? AND category_id = ?'
  ).get(data.period_id, data.category_id) as { cnt: number }

  const serialNo = count.cnt + 1

  const result = db.prepare(`
    INSERT INTO works (period_id, category_id, serial_no, submitter_id, submitter_name, sku, highlights)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    data.period_id, data.category_id, serialNo,
    data.submitter_id, data.submitter_name, data.sku, data.highlights
  )

  return db.prepare('SELECT * FROM works WHERE id = ?').get(result.lastInsertRowid) as DbWork
}

export function updateWork(id: number, submitterId: string, data: {
  sku?: string
  highlights?: string
  cover_image_id?: number
}): DbWork | null {
  const existing = db.prepare('SELECT * FROM works WHERE id = ? AND submitter_id = ?').get(id, submitterId) as DbWork | undefined
  if (!existing) return null

  const fields: string[] = []
  const values: unknown[] = []
  for (const [key, val] of Object.entries(data)) {
    if (val !== undefined) {
      fields.push(`${key} = ?`)
      values.push(val)
    }
  }
  if (fields.length === 0) return existing
  values.push(id)
  db.prepare(`UPDATE works SET ${fields.join(', ')} WHERE id = ?`).run(...values)
  return db.prepare('SELECT * FROM works WHERE id = ?').get(id) as DbWork
}

export function addImage(data: {
  work_id: number
  label: string
  original_key: string
  sort_order: number
  prompt_text?: string
  classification?: string
  confidence?: number
  file_size?: number
  original_name?: string
}): DbImage {
  const result = db.prepare(`
    INSERT INTO images (work_id, label, original_key, sort_order, prompt_text, classification, confidence, file_size, original_name)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    data.work_id, data.label, data.original_key, data.sort_order,
    data.prompt_text ?? null, data.classification ?? null,
    data.confidence ?? null, data.file_size ?? null, data.original_name ?? null
  )
  return db.prepare('SELECT * FROM images WHERE id = ?').get(result.lastInsertRowid) as DbImage
}

export function updateImageKeys(imageId: number, keys: { medium_key?: string; thumb_key?: string }) {
  const fields: string[] = []
  const values: unknown[] = []
  if (keys.medium_key) { fields.push('medium_key = ?'); values.push(keys.medium_key) }
  if (keys.thumb_key) { fields.push('thumb_key = ?'); values.push(keys.thumb_key) }
  if (fields.length === 0) return
  values.push(imageId)
  db.prepare(`UPDATE images SET ${fields.join(', ')} WHERE id = ?`).run(...values)
}

export function deleteWorkImages(workId: number) {
  db.prepare('DELETE FROM images WHERE work_id = ?').run(workId)
}

export function hideWork(id: number, hidden: boolean) {
  db.prepare('UPDATE works SET is_hidden = ? WHERE id = ?').run(hidden ? 1 : 0, id)
}

export function getNextSerialNo(periodId: number, categoryId: number): number {
  const result = db.prepare(
    'SELECT COALESCE(MAX(serial_no), 0) + 1 as next FROM works WHERE period_id = ? AND category_id = ?'
  ).get(periodId, categoryId) as { next: number }
  return result.next
}
