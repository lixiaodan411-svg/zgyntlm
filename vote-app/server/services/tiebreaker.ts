import db from '../db.js'

export function createTiebreaker(periodId: number, categoryId: number, workIds: number[]) {
  const result = db.prepare(`
    INSERT INTO tiebreakers (period_id, category_id, work_ids) VALUES (?, ?, ?)
  `).run(periodId, categoryId, JSON.stringify(workIds))
  return db.prepare('SELECT * FROM tiebreakers WHERE id = ?').get(result.lastInsertRowid)
}

export function getCurrentTiebreaker(periodId: number) {
  return db.prepare(`
    SELECT t.*, c.name as category_name, c.label as category_label
    FROM tiebreakers t JOIN categories c ON t.category_id = c.id
    WHERE t.period_id = ? AND t.status = 'active'
    ORDER BY t.id DESC LIMIT 1
  `).get(periodId)
}

export function castTiebreakerVote(tiebreakerId: number, workId: number, voterId: string) {
  const existing = db.prepare(
    'SELECT id FROM tiebreaker_votes WHERE tiebreaker_id = ? AND voter_id = ?'
  ).get(tiebreakerId, voterId)
  if (existing) return { ok: false, error: '你已经在决赛中投过票了' }

  db.prepare(
    'INSERT INTO tiebreaker_votes (tiebreaker_id, work_id, voter_id) VALUES (?, ?, ?)'
  ).run(tiebreakerId, workId, voterId)
  return { ok: true }
}

export function getTiebreakerResults(tiebreakerId: number) {
  return db.prepare(`
    SELECT work_id, COUNT(*) as vote_count
    FROM tiebreaker_votes WHERE tiebreaker_id = ?
    GROUP BY work_id ORDER BY vote_count DESC
  `).all(tiebreakerId)
}

export function endTiebreaker(tiebreakerId: number) {
  db.prepare("UPDATE tiebreakers SET status = 'ended' WHERE id = ?").run(tiebreakerId)
}
