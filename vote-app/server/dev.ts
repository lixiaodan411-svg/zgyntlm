// Standalone development server for vote-app backend
// Run with: npx tsx server/dev.ts

import http from 'node:http'
import { handleRequest } from './handler.js'

const PORT = 3457

const server = http.createServer(async (req, res) => {
  const handled = await handleRequest(req, res)
  if (!handled) {
    res.writeHead(404, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: 'Not found' }))
  }
})

server.listen(PORT, () => {
  console.log(`[Vote API] Dev server running on http://localhost:${PORT}`)
  console.log('[Vote API] Routes: /api/vote/*')
})
