import db from '../db.js'
import type { DbPeriod, DbCategory } from '../types.js'

export function listPeriods(): DbPeriod[] {
  return db.prepare('SELECT * FROM periods ORDER BY created_at DESC').all() as DbPeriod[]
}

export function getPeriod(id: number): DbPeriod | undefined {
  return db.prepare('SELECT * FROM periods WHERE id = ?').get(id) as DbPeriod | undefined
}

export function getCurrentPeriod(): (DbPeriod & { categories: DbCategory[] }) | null {
  // Active period = not draft, not published, most recent
  const period = db.prepare(
    `SELECT * FROM periods WHERE status NOT IN ('draft','published') ORDER BY created_at DESC LIMIT 1`
  ).get() as DbPeriod | undefined
  if (!period) return null
  const categories = db.prepare(
    'SELECT * FROM categories WHERE period_id = ? ORDER BY sort_order'
  ).all(period.id) as DbCategory[]
  return { ...period, categories }
}

export function createPeriod(data: {
  title: string
  submit_start: string
  submit_end: string
  vote_start: string
  vote_end: string
  max_votes_per_category?: number
  max_unvotes_per_category?: number
  categories: { name: string; label: string }[]
}): DbPeriod {
  const result = db.prepare(`
    INSERT INTO periods (title, submit_start, submit_end, vote_start, vote_end, max_votes_per_category, max_unvotes_per_category)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    data.title,
    data.submit_start,
    data.submit_end,
    data.vote_start,
    data.vote_end,
    data.max_votes_per_category ?? 3,
    data.max_unvotes_per_category ?? 1
  )
  const periodId = result.lastInsertRowid as number

  const insertCat = db.prepare(
    'INSERT INTO categories (period_id, name, label, sort_order) VALUES (?, ?, ?, ?)'
  )
  data.categories.forEach((cat, i) => {
    insertCat.run(periodId, cat.name, cat.label, i)
  })

  return getPeriod(periodId)!
}

export function updatePeriod(id: number, data: Partial<{
  title: string
  submit_start: string
  submit_end: string
  vote_start: string
  vote_end: string
  max_votes_per_category: number
  max_unvotes_per_category: number
}>): DbPeriod | null {
  const existing = getPeriod(id)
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
  db.prepare(`UPDATE periods SET ${fields.join(', ')} WHERE id = ?`).run(...values)
  return getPeriod(id)!
}

export function updatePeriodStatus(id: number, status: DbPeriod['status']): DbPeriod | null {
  const existing = getPeriod(id)
  if (!existing) return null
  db.prepare('UPDATE periods SET status = ? WHERE id = ?').run(status, id)
  return getPeriod(id)!
}

export function getCategories(periodId: number): DbCategory[] {
  return db.prepare('SELECT * FROM categories WHERE period_id = ? ORDER BY sort_order').all(periodId) as DbCategory[]
}

// Auto-transition: called by scheduler
export function autoTransitionPeriods() {
  const now = new Date().toISOString().slice(0, 19).replace('T', ' ')

  // submitting → locked when submit_end reached
  db.prepare(
    `UPDATE periods SET status = 'locked' WHERE status = 'submitting' AND submit_end <= ?`
  ).run(now)

  // locked → voting when vote_start reached
  db.prepare(
    `UPDATE periods SET status = 'voting' WHERE status = 'locked' AND vote_start <= ?`
  ).run(now)

  // voting → ended when vote_end reached
  db.prepare(
    `UPDATE periods SET status = 'ended' WHERE status = 'voting' AND vote_end <= ?`
  ).run(now)

  // draft → submitting when submit_start reached
  db.prepare(
    `UPDATE periods SET status = 'submitting' WHERE status = 'draft' AND submit_start <= ?`
  ).run(now)
}
