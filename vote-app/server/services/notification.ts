import db from '../db.js'

export function createNotification(data: {
  user_id?: string | null
  type: string
  title: string
  content?: string
  period_id?: number | null
}) {
  db.prepare(`
    INSERT INTO notifications (user_id, type, title, content, period_id)
    VALUES (?, ?, ?, ?, ?)
  `).run(
    data.user_id ?? null,
    data.type,
    data.title,
    data.content ?? '',
    data.period_id ?? null
  )
}

export function getNotifications(userId: string) {
  return db.prepare(`
    SELECT * FROM notifications
    WHERE user_id IS NULL OR user_id = ?
    ORDER BY created_at DESC LIMIT 50
  `).all(userId)
}

export function markRead(notificationId: number, userId: string) {
  // Only mark if it belongs to this user or is global
  db.prepare(`
    UPDATE notifications SET is_read = 1
    WHERE id = ? AND (user_id IS NULL OR user_id = ?)
  `).run(notificationId, userId)
}

export function broadcastNotification(type: string, title: string, content: string, periodId?: number) {
  createNotification({ user_id: null, type, title, content, period_id: periodId })
}
