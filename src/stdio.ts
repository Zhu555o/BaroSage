import { serveStdio } from '@modelcontextprotocol/server/stdio'
import { loadConfig } from './config.ts'
import { createServer, SERVER_NAME, SERVER_VERSION } from './server.ts'

const config = loadConfig()

const handle = serveStdio(
  () => createServer({ config }),
  {
    onerror: error => {
      console.error(`[${SERVER_NAME}] stdio error:`, error)
    },
  },
)

console.error(`[${SERVER_NAME}] v${SERVER_VERSION} listening on stdio`)

let shuttingDown = false
const shutdown = (): void => {
  if (shuttingDown) return
  shuttingDown = true
  void handle.close().finally(() => {
    process.exit(0)
  })
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
