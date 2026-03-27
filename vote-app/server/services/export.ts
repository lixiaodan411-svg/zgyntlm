import db from '../db.js'

export function getResults(periodId: number) {
  // Only for ended/published periods
  const period = db.prepare('SELECT * FROM periods WHERE id = ?').get(periodId) as { status: string } | undefined
  if (!period || !['ended', 'published'].includes(period.status)) {
    return null
  }

  const categories = db.prepare(
    'SELECT * FROM categories WHERE period_id = ? ORDER BY sort_order'
  ).all(periodId) as { id: number; name: string; label: string }[]

  const results: Record<string, unknown[]> = {}
  for (const cat of categories) {
    results[cat.name] = db.prepare(`
      SELECT w.id, w.serial_no, w.submitter_name, w.sku, w.vote_count, w.highlights,
             c.name as category_name, c.label as category_label
      FROM works w JOIN categories c ON w.category_id = c.id
      WHERE w.period_id = ? AND w.category_id = ? AND w.is_hidden = 0
      ORDER BY w.vote_count DESC, w.serial_no ASC
    `).all(periodId, cat.id)
  }

  return { period, categories, results }
}

export function getRevealSequence(periodId: number) {
  const results = getResults(periodId)
  if (!results) return null

  // Build reveal sequence: bottom rank → top rank per category
  const sequence: { step: number; category: string; work: unknown }[] = []
  let step = 0

  for (const [catName, works] of Object.entries(results.results)) {
    const reversed = [...(works as unknown[])].reverse()
    for (const work of reversed) {
      sequence.push({ step: step++, category: catName, work })
    }
  }

  return { sequence, categories: results.categories }
}
