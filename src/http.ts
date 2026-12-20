import { existsSync } from 'node:fs'
import { createServer as createHttpServer, type Server as HttpServer } from 'node:http'
import {
  localhostHostValidation,
  localhostOriginValidation,
  toNodeHandler,
} from '@modelcontextprotocol/node'
import { createMcpHandler } from '@modelcontextprotocol/server'
import { loadConfig, type BaroSageConfig } from './config.ts'
import { openDatabase } from './db/schema.ts'
import { createServer, SERVER_NAME, SERVER_VERSION } from './server.ts'
import { collectIndexStatus } from './tools/get-index-status.ts'

function readHealthPayload(config: BaroSageConfig): Record<string, unknown> {
  if (!existsSync(config.dbPath)) {
    return {
      status: 'ok',
      service: SERVER_NAME,
      version: SERVER_VERSION,
      index: collectIndexStatus(null, config),
    }
  }

  let db = null
  try {
    db = openDatabase(config.dbPath, { readonly: true })
    return {
      status: 'ok',
      service: SERVER_NAME,
      version: SERVER_VERSION,
      index: collectIndexStatus(db, config),
    }
  } finally {
    try {
      db?.close()
    } catch {
      // Ignore close errors.
    }
  }
}

export function createBaroSageHttpServer(config: BaroSageConfig = loadConfig()): HttpServer {
  const validateHost = localhostHostValidation()
  const validateOrigin = localhostOriginValidation()

  const mcpHandler = createMcpHandler(
    () => createServer({ config }),
    {
      onerror: error => {
        console.error(`[${SERVER_NAME}] mcp error:`, error)
      },
    },
  )

  const nodeHandler = toNodeHandler(mcpHandler, {
    onerror: error => {
      console.error(`[${SERVER_NAME}] http adapter error:`, error)
    },
  })

  return createHttpServer((req, res) => {
    if (!validateHost(req, res) || !validateOrigin(req, res)) {
      return
    }

    const pathname = new URL(req.url ?? '/', 'http://127.0.0.1').pathname

    if (pathname === '/health') {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.writeHead(405, { 'content-type': 'application/json', allow: 'GET, HEAD' })
        res.end(JSON.stringify({ error: 'Method not allowed' }))
        return
      }
      try {
        const payload = JSON.stringify(readHealthPayload(config))
        res.writeHead(200, { 'content-type': 'application/json' })
        res.end(req.method === 'HEAD' ? undefined : payload)
      } catch (error) {
        console.error(`[${SERVER_NAME}] health check error:`, error)
        res.writeHead(500, { 'content-type': 'application/json' })
        res.end(
          JSON.stringify({
            status: 'error',
            error: error instanceof Error ? error.message : String(error),
          }),
        )
      }
      return
    }

    if (pathname === '/mcp') {
      void nodeHandler(req, res)
      return
    }

    res.writeHead(404, { 'content-type': 'application/json' })
    res.end(
      JSON.stringify({
        error: 'Not found',
        endpoints: ['/health', '/mcp'],
      }),
    )
  })
}

if (import.meta.main) {
  const config = loadConfig()
  const httpServer = createBaroSageHttpServer(config)

  httpServer.listen(config.port, config.host, () => {
    console.error(
      `[${SERVER_NAME}] v${SERVER_VERSION} listening on http://${config.host}:${config.port} (endpoints: /health, /mcp)`,
    )
  })

  let shuttingDown = false
  const shutdown = (): void => {
    if (shuttingDown) return
    shuttingDown = true
    httpServer.close(() => {
      process.exit(0)
    })
  }

  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
}
