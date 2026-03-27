import db from '../db.js'
import type { DbVote, DbUnvoteLog } from '../types.js'

interface VoteResult {
  ok: boolean
  error?: string
}

export function castVote(data: {
  work_id: number
  voter_id: string
  voter_name: string
  reason: string
  period_id: number
  category_id: number
  max_votes: number
}): VoteResult {
  // Check: not already voted on this work
  const existing = db.prepare(
    'SELECT id FROM votes WHERE work_id = ? AND voter_id = ?'
  ).get(data.work_id, data.voter_id)
  if (existing) return { ok: false, error: '你已经投过这件作品' }

  // Check: not exceeding max votes in this category
  const categoryVoteCount = db.prepare(`
    SELECT COUNT(*) as cnt FROM votes v
    JOIN works w ON v.work_id = w.id
    WHERE v.voter_id = ? AND w.period_id = ? AND w.category_id = ?
  `).get(data.voter_id, data.period_id, data.category_id) as { cnt: number }

  if (categoryVoteCount.cnt >= data.max_votes) {
    return { ok: false, error: `该类目最多投 ${data.max_votes} 票` }
  }

  db.prepare(`
    INSERT INTO votes (work_id, voter_id, voter_name, reason) VALUES (?, ?, ?, ?)
  `).run(data.work_id, data.voter_id, data.voter_name, data.reason)

  return { ok: true }
}

export function removeVote(data: {
  work_id: number
  voter_id: string
  reason: string
  period_id: number
  category_id: number
  max_unvotes: number
}): VoteResult {
  // Check: vote exists
  const existing = db.prepare(
    'SELECT id FROM votes WHERE work_id = ? AND voter_id = ?'
  ).get(data.work_id, data.voter_id)
  if (!existing) return { ok: false, error: '未找到投票记录' }

  // Check: unvote count limit per category
  const unvoteCount = db.prepare(`
    SELECT COUNT(*) as cnt FROM unvote_logs ul
    JOIN works w ON ul.work_id = w.id
    WHERE ul.voter_id = ? AND w.period_id = ? AND w.category_id = ?
  `).get(data.voter_id, data.period_id, data.category_id) as { cnt: number }

  if (unvoteCount.cnt >= data.max_unvotes) {
    return { ok: false, error: `该类目最多撤票 ${data.max_unvotes} 次` }
  }

  // Delete vote + log unvote in a transaction
  const doUnvote = db.transaction(() => {
    db.prepare('DELETE FROM votes WHERE work_id = ? AND voter_id = ?')
      .run(data.work_id, data.voter_id)
    db.prepare('INSERT INTO unvote_logs (work_id, voter_id, reason) VALUES (?, ?, ?)')
      .run(data.work_id, data.voter_id, data.reason)
  })
  doUnvote()

  return { ok: true }
}

export function getMyVotes(periodId: number, voterId: string): Record<string, DbVote[]> {
  const votes = db.prepare(`
    SELECT v.*, c.name as category_name FROM votes v
    JOIN works w ON v.work_id = w.id
    JOIN categories c ON w.category_id = c.id
    WHERE w.period_id = ? AND v.voter_id = ?
  `).all(periodId, voterId) as (DbVote & { category_name: string })[]

  const grouped: Record<string, DbVote[]> = {}
  for (const v of votes) {
    const cat = (v as { category_name: string }).category_name
    if (!grouped[cat]) grouped[cat] = []
    grouped[cat].push(v)
  }
  return grouped
}

export function getVoteCountsByCategory(periodId: number): Record<string, number> {
  const rows = db.prepare(`
    SELECT c.name, COUNT(DISTINCT v.voter_id) as cnt
    FROM votes v
    JOIN works w ON v.work_id = w.id
    JOIN categories c ON w.category_id = c.id
    WHERE w.period_id = ?
    GROUP BY c.name
  `).all(periodId) as { name: string; cnt: number }[]

  const result: Record<string, number> = {}
  for (const r of rows) result[r.name] = r.cnt
  return result
}

export function getUnvoteCount(voterId: string, periodId: number, categoryId: number): number {
  const row = db.prepare(`
    SELECT COUNT(*) as cnt FROM unvote_logs ul
    JOIN works w ON ul.work_id = w.id
    WHERE ul.voter_id = ? AND w.period_id = ? AND w.category_id = ?
  `).get(voterId, periodId, categoryId) as { cnt: number }
  return row.cnt
}
