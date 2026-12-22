import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { McpServer, ResourceTemplate } from '@modelcontextprotocol/server'
import { loadConfig, type BaroSageConfig } from './config.ts'
import { openDatabase } from './db/schema.ts'
import {
  collectIndexStatus,
  getIndexStatusImpl,
  getIndexStatusInputSchema,
} from './tools/get-index-status.ts'
import { getModDocImpl, getModDocInputSchema } from './tools/get-mod-doc.ts'
import { getXmlDefImpl, getXmlDefInputSchema } from './tools/get-xml-def.ts'
import { listDirectoryImpl, listDirectoryInputSchema } from './tools/list-directory.ts'
import { readCSharpSymbolImpl, readCSharpSymbolInputSchema } from './tools/read-csharp-symbol.ts'
import { readFileImpl, readFileInputSchema } from './tools/read-file.ts'
import {
  searchCSharpSymbolsImpl,
  searchCSharpSymbolsInputSchema,
} from './tools/search-csharp-symbols.ts'
import {
  searchLuaBindingsImpl,
  searchLuaBindingsInputSchema,
} from './tools/search-lua-bindings.ts'
import { searchLuaHooksImpl, searchLuaHooksInputSchema } from './tools/search-lua-hooks.ts'
import { searchModDocsImpl, searchModDocsInputSchema } from './tools/search-mod-docs.ts'
import { searchSourceImpl, searchSourceInputSchema } from './tools/search-source.ts'
import { searchXmlDefsImpl, searchXmlDefsInputSchema } from './tools/search-xml-defs.ts'
import { searchXmlSchemaImpl, searchXmlSchemaInputSchema } from './tools/search-xml-schema.ts'
import { errorResponse, type McpToolResponse } from './utils/mcp-response.ts'
import { MultiRootSandbox } from './utils/path-sandbox.ts'
import { sanitizeText, toSafeDisplayPath } from './utils/sanitize.ts'

export const SERVER_NAME = 'barosage'
export const SERVER_VERSION = '0.1.0'

export interface BaroSageServerContext {
  config?: BaroSageConfig
  /**
   * Optional pre-opened SQLite database (useful for tests with `:memory:`).
   * Pass `null` to simulate a missing database. Leave `undefined` to lazily open `config.dbPath`.
   */
  db?: DatabaseSync | null
  sandbox?: MultiRootSandbox
}

interface DocEntry {
  relativePath: string
  uri: string
  title: string
  sizeBytes: number
}

function createSandboxFromConfig(config: BaroSageConfig): MultiRootSandbox {
  return new MultiRootSandbox({
    barotrauma: config.barotraumaRepoDir,
    luacs: config.luacsRepoDir,
    baromoddoc: config.baroModDocRepoDir,
    basebaroplugin: config.baseBaroPluginRepoDir,
    content: config.barotraumaContentDir,
    docs: config.docsDir,
  })
}

function extractMarkdownTitle(filePath: string, fallback: string): string {
  try {
    const content = readFileSync(filePath, 'utf8')
    const match = content.match(/^#\s+(.+)$/m)
    return match ? match[1].trim() : fallback
  } catch {
    return fallback
  }
}

function listMarkdownDocs(docsRoot: string): DocEntry[] {
  if (!existsSync(docsRoot)) return []
  const results: DocEntry[] = []
  const stack = [docsRoot]

  while (stack.length > 0) {
    const current = stack.pop()!
    let entries
    try {
      entries = readdirSync(current, { withFileTypes: true })
    } catch {
      continue
    }

    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue
      const fullPath = join(current, entry.name)
      if (entry.isDirectory()) {
        stack.push(fullPath)
      } else if (entry.name.toLowerCase().endsWith('.md')) {
        const rel = relative(docsRoot, fullPath).replaceAll('\\', '/')
        let sizeBytes = 0
        try {
          sizeBytes = statSync(fullPath).size
        } catch {
          sizeBytes = 0
        }
        results.push({
          relativePath: rel,
          uri: `barosage://docs/${rel}`,
          title: extractMarkdownTitle(fullPath, rel),
          sizeBytes,
        })
      }
    }
  }

  return results.sort((a, b) => a.relativePath.localeCompare(b.relativePath))
}

function toCallToolResult(res: McpToolResponse): { content: McpToolResponse['content']; isError?: true } {
  return res.isError ? { content: res.content, isError: true } : { content: res.content }
}

function missingDbResponse(config: BaroSageConfig): McpToolResponse {
  const safeDbPath = toSafeDisplayPath(config.dbPath, config.projectRoot, 'data/index.db')
  return errorResponse(
    `Index database not found at "${safeDbPath}". Run \`npm run refresh\` (or \`npm run index && npm run docs:update\`) to build it first.`,
  )
}

export function createServer(ctx: BaroSageServerContext = {}): McpServer {
  const config = ctx.config ?? loadConfig()
  const sandbox = ctx.sandbox ?? createSandboxFromConfig(config)
  const injectedDb = ctx.db

  const withReadonlyDb = <T>(fn: (db: DatabaseSync | null) => T): T => {
    if (injectedDb !== undefined) {
      return fn(injectedDb)
    }
    if (!existsSync(config.dbPath)) {
      return fn(null)
    }
    let db: DatabaseSync | null = null
    try {
      db = openDatabase(config.dbPath, { readonly: true })
      return fn(db)
    } finally {
      try {
        db?.close()
      } catch {
        // Ignore close errors.
      }
    }
  }

  const runDbTool = (fn: (db: DatabaseSync) => McpToolResponse): McpToolResponse => {
    try {
      return withReadonlyDb(db => (db ? fn(db) : missingDbResponse(config)))
    } catch (error) {
      const sensitiveRoots = [
        { path: config.projectRoot, label: '<project>' },
        { path: config.barotraumaRepoDir, label: 'barotrauma:' },
        { path: config.luacsRepoDir, label: 'luacs:' },
        { path: config.baroModDocRepoDir, label: 'baromoddoc:' },
        { path: config.baseBaroPluginRepoDir, label: 'basebaroplugin:' },
        ...(config.barotraumaContentDir
          ? [{ path: config.barotraumaContentDir, label: 'content:' }]
          : []),
        { path: config.docsDir, label: 'docs:' },
      ]
      return errorResponse(
        sanitizeText(error instanceof Error ? error.message : String(error), sensitiveRoots),
      )
    }
  }

  const server = new McpServer(
    {
      name: SERVER_NAME,
      version: SERVER_VERSION,
    },
    {
      capabilities: {
        tools: {},
        resources: {},
      },
      instructions:
        'BaroSage provides indexed search and cross-referencing across Barotrauma C# source, LuaCsForBarotraumaPlugin hooks/globals/Harmony patches, BaseBaroPlugin template source, official BaroModDoc guides, [Serialize] XML schemas, XML definitions, and generated docs. Always prefer get_index_status or barosage://status to verify freshness when debugging version-specific APIs.',
    },
  )

  // --- 13 Tools ---

  server.registerTool(
    'search_source',
    {
      title: 'Search Source Code',
      description:
        'Regex/text search across Barotrauma, LuaCsForBarotraumaPlugin, BaroModDoc, BaseBaroPlugin, optional vanilla Content XML, and docs using ripgrep (rg). Excludes .git and vendored Libraries/ (except BarotraumaCore) by default.',
      inputSchema: searchSourceInputSchema,
    },
    async args => toCallToolResult(await searchSourceImpl(config, sandbox, args)),
  )

  server.registerTool(
    'read_file',
    {
      title: 'Read File',
      description:
        'Safely read a line slice from a file inside Barotrauma, LuaCsForBarotraumaPlugin, vanilla Content, or docs using MultiRootSandbox.',
      inputSchema: readFileInputSchema,
    },
    async args => toCallToolResult(readFileImpl(sandbox, args)),
  )

  server.registerTool(
    'list_directory',
    {
      title: 'List Directory',
      description:
        'List non-hidden entries inside a sandboxed repository directory (directories first, then alphabetical). Lists configured roots when path is empty.',
      inputSchema: listDirectoryInputSchema,
    },
    async args => toCallToolResult(listDirectoryImpl(sandbox, args)),
  )

  server.registerTool(
    'search_csharp_symbols',
    {
      title: 'Search C# Symbols',
      description:
        'Full-text search across indexed C# types and member names from Barotrauma and LuaCsForBarotraumaPlugin.',
      inputSchema: searchCSharpSymbolsInputSchema,
    },
    async args => toCallToolResult(runDbTool(db => searchCSharpSymbolsImpl(db, args))),
  )

  server.registerTool(
    'read_csharp_symbol',
    {
      title: 'Read C# Symbol',
      description:
        'Read all matching partial declarations of a C# type (or a specific member across partials) from disk, summarized cleanly with optional targeting Harmony patches and Lua hooks.',
      inputSchema: readCSharpSymbolInputSchema,
    },
    async args => toCallToolResult(runDbTool(db => readCSharpSymbolImpl(db, sandbox, args))),
  )

  server.registerTool(
    'search_xml_defs',
    {
      title: 'Search XML Definitions',
      description:
        'Full-text search across indexed XML definitions from Barotrauma, LuaCs ContentPackageBuilder, and optional vanilla BAROTRAUMA_CONTENT_DIR.',
      inputSchema: searchXmlDefsInputSchema,
    },
    async args => toCallToolResult(runDbTool(db => searchXmlDefsImpl(db, config, args))),
  )

  server.registerTool(
    'get_xml_def',
    {
      title: 'Get XML Definition',
      description:
        'Fetch verbatim XML definition(s) by exact identifier (case-insensitive) with optional recursive variantOf parent chain resolution.',
      inputSchema: getXmlDefInputSchema,
    },
    async args => toCallToolResult(runDbTool(db => getXmlDefImpl(db, args))),
  )

  server.registerTool(
    'search_xml_schema',
    {
      title: 'Search XML [Serialize] Schema',
      description:
        'Search authoritative Barotrauma C# [Serialize(...)] XML attribute names, types, defaults, descriptions, and source locations.',
      inputSchema: searchXmlSchemaInputSchema,
    },
    async args => toCallToolResult(runDbTool(db => searchXmlSchemaImpl(db, args))),
  )

  server.registerTool(
    'search_lua_hooks',
    {
      title: 'Search Lua Hooks',
      description:
        'Full-text search across indexed LuaCs hooks/events with C# IEvent signatures, return/cancel docs, and Harmony targets.',
      inputSchema: searchLuaHooksInputSchema,
    },
    async args => toCallToolResult(runDbTool(db => searchLuaHooksImpl(db, args))),
  )

  server.registerTool(
    'search_lua_bindings',
    {
      title: 'Search Lua Bindings',
      description:
        'Search LuaCs Lua globals (cross-linked to Barotrauma C# types), Harmony patches targeting Barotrauma methods, and console commands.',
      inputSchema: searchLuaBindingsInputSchema,
    },
    async args => toCallToolResult(runDbTool(db => searchLuaBindingsImpl(db, args))),
  )

  server.registerTool(
    'search_mod_docs',
    {
      title: 'Search Official BaroModDoc',
      description:
        'Full-text search across indexed official BaroModDoc Markdown guides, XML component/event references, and native C# plugin service docs.',
      inputSchema: searchModDocsInputSchema,
    },
    async args => toCallToolResult(runDbTool(db => searchModDocsImpl(db, args))),
  )

  server.registerTool(
    'get_mod_doc',
    {
      title: 'Get Official BaroModDoc Page',
      description:
        'Fetch an official BaroModDoc Markdown page by docPath (with or without .md) or title, returning line-sliced content and related internal links.',
      inputSchema: getModDocInputSchema,
    },
    async args => toCallToolResult(runDbTool(db => getModDocImpl(db, args))),
  )

  server.registerTool(
    'get_index_status',
    {
      title: 'Get Index Status',
      description:
        'Inspect SQLite index metadata, live table row counts, and staleness against local git HEADs.',
      inputSchema: getIndexStatusInputSchema,
    },
    async () => toCallToolResult(withReadonlyDb(db => getIndexStatusImpl(db, config))),
  )

  // --- 5 Resources ---

  server.registerResource(
    'status',
    'barosage://status',
    {
      title: 'BaroSage Index Status',
      description:
        'Live JSON index status including metadata, row counts, repo commits/versions, and staleness against local git HEADs.',
      mimeType: 'application/json',
    },
    async uri => {
      const status = withReadonlyDb(db => collectIndexStatus(db, config))
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: 'application/json',
            text: JSON.stringify(status, null, 2),
          },
        ],
      }
    },
  )

  server.registerResource(
    'docs-index',
    'barosage://docs/index',
    {
      title: 'BaroSage Docs Index',
      description:
        'JSON index of all Markdown documentation files available under docs/ (including docs/generated/).',
      mimeType: 'application/json',
    },
    async uri => {
      const docsRoot = sandbox.getRoot('docs')
      const docs = docsRoot ? listMarkdownDocs(docsRoot) : []
      const safeDocsDir = docsRoot
        ? toSafeDisplayPath(config.docsDir, config.projectRoot, 'docs')
        : null
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: 'application/json',
            text: JSON.stringify({ docsDir: safeDocsDir, count: docs.length, docs }, null, 2),
          },
        ],
      }
    },
  )

  const docsTemplate = new ResourceTemplate('barosage://docs/{+docPath}', {
    list: async () => {
      const docsRoot = sandbox.getRoot('docs')
      const docs = docsRoot ? listMarkdownDocs(docsRoot) : []
      return {
        resources: docs.map(doc => ({
          uri: doc.uri,
          name: doc.relativePath,
          title: doc.title,
          mimeType: 'text/markdown',
        })),
      }
    },
  })

  server.registerResource(
    'docs',
    docsTemplate,
    {
      title: 'BaroSage Documentation',
      description:
        'Read a Markdown documentation file from docs/ safely via MultiRootSandbox (supports nested paths such as generated/LUA_HOOKS.md).',
      mimeType: 'text/markdown',
    },
    async (uri, variables) => {
      const rawVar = variables.docPath
      const joined = Array.isArray(rawVar) ? rawVar.join('/') : String(rawVar ?? '')
      let decoded: string
      try {
        decoded = decodeURIComponent(joined)
      } catch {
        throw new Error(`Invalid URL encoding in docPath: "${joined}"`)
      }

      if (!decoded.toLowerCase().endsWith('.md')) {
        throw new Error(`Only Markdown (.md) documentation files are exposed: "${decoded}"`)
      }

      const fullPath = sandbox.validateAndResolve('docs', decoded)
      if (!existsSync(fullPath)) {
        throw new Error(`Documentation file not found: docs:${decoded}`)
      }
      const stat = statSync(fullPath)
      if (stat.isDirectory()) {
        throw new Error(`Documentation path is a directory: docs:${decoded}`)
      }

      const text = readFileSync(fullPath, 'utf8')
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: 'text/markdown',
            text,
          },
        ],
      }
    },
  )

  const listModDocResources = (): Array<{
    docPath: string
    uri: string
    title: string
    category: string
  }> => {
    const fromDb = withReadonlyDb(db => {
      if (!db) return null
      try {
        return db
          .prepare('SELECT docPath, title, category FROM mod_docs ORDER BY category, docPath')
          .all() as unknown as Array<{ docPath: string; title: string; category: string }>
      } catch {
        return null
      }
    })
    if (fromDb && fromDb.length > 0) {
      return fromDb.map(row => ({
        docPath: row.docPath,
        uri: `barosage://moddocs/${row.docPath}`,
        title: row.title,
        category: row.category,
      }))
    }
    const modDocsRoot = sandbox.getRoot('baromoddoc')
    if (!modDocsRoot) return []
    const docsDir = join(modDocsRoot, 'docs')
    return listMarkdownDocs(docsDir).map(entry => ({
      docPath: entry.relativePath,
      uri: `barosage://moddocs/${entry.relativePath}`,
      title: entry.title,
      category: entry.relativePath.includes('/')
        ? entry.relativePath.startsWith('Plugins/Services/')
          ? 'Plugins/Services'
          : entry.relativePath.split('/')[0]
        : 'root',
    }))
  }

  server.registerResource(
    'moddocs-index',
    'barosage://moddocs/index',
    {
      title: 'Official BaroModDoc Index',
      description: 'JSON index of all official BaroModDoc Markdown pages indexed in mod_docs.',
      mimeType: 'application/json',
    },
    async uri => {
      const docs = listModDocResources()
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: 'application/json',
            text: JSON.stringify({ count: docs.length, docs }, null, 2),
          },
        ],
      }
    },
  )

  const modDocsTemplate = new ResourceTemplate('barosage://moddocs/{+docPath}', {
    list: async () => {
      const docs = listModDocResources()
      return {
        resources: docs.map(doc => ({
          uri: doc.uri,
          name: doc.docPath,
          title: doc.title,
          mimeType: 'text/markdown',
        })),
      }
    },
  })

  server.registerResource(
    'moddocs',
    modDocsTemplate,
    {
      title: 'Official BaroModDoc Page',
      description:
        'Read an official BaroModDoc Markdown page from mod_docs (or safely via baromoddoc:docs/...) including nested paths like Plugins/Services/IBarotraumaPlugin.md.',
      mimeType: 'text/markdown',
    },
    async (uri, variables) => {
      const rawVar = variables.docPath
      const joined = Array.isArray(rawVar) ? rawVar.join('/') : String(rawVar ?? '')
      let decoded: string
      try {
        decoded = decodeURIComponent(joined)
      } catch {
        throw new Error(`Invalid URL encoding in docPath: "${joined}"`)
      }

      if (decoded.includes('\0') || decoded.split(/[\\/]/).includes('..')) {
        throw new Error(`Path traversal detected in moddoc path: "${decoded}"`)
      }
      if (!decoded.toLowerCase().endsWith('.md')) {
        throw new Error(`Only Markdown (.md) BaroModDoc files are exposed: "${decoded}"`)
      }

      const normalized = decoded.replaceAll('\\', '/').replace(/^\/+/, '')
      const fromDb = withReadonlyDb(db => {
        if (!db) return null
        try {
          return db
            .prepare('SELECT content FROM mod_docs WHERE LOWER(docPath) = LOWER(?) LIMIT 1')
            .get(normalized) as unknown as { content: string } | undefined ?? null
        } catch {
          return null
        }
      })

      if (fromDb) {
        return {
          contents: [
            {
              uri: uri.href,
              mimeType: 'text/markdown',
              text: fromDb.content,
            },
          ],
        }
      }

      const fullPath = sandbox.validateAndResolve('baromoddoc', `docs/${normalized}`)
      if (!existsSync(fullPath)) {
        throw new Error(`BaroModDoc page not found: baromoddoc:docs/${normalized}`)
      }
      const stat = statSync(fullPath)
      if (stat.isDirectory()) {
        throw new Error(`BaroModDoc path is a directory: baromoddoc:docs/${normalized}`)
      }

      const text = readFileSync(fullPath, 'utf8')
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: 'text/markdown',
            text,
          },
        ],
      }
    },
  )

  return server
}
