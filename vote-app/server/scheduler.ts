import cron from 'node-cron'
import { autoTransitionPeriods } from './services/period.js'

let task: cron.ScheduledTask | null = null

export function startScheduler() {
  if (task) return
  // Every minute, check for period transitions
  task = cron.schedule('* * * * *', () => {
    try {
      autoTransitionPeriods()
    } catch (err) {
      console.error('[Scheduler] Error:', err)
    }
  })
  console.log('[Scheduler] Started — checking period transitions every minute')
}

export function stopScheduler() {
  if (task) {
    task.stop()
    task = null
  }
}
