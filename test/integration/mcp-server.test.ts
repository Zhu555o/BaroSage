import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import http from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { after, before, describe, it } from 'node:test'
import { Client, InMemoryTransport } from '@modelcontextprotocol/client'
import { loadConfig, type BaroSageConfig } from '../../src/config.ts'
import { initSchema, openDatabase, rebuildFts, setMeta } from '../../src/db/schema.ts'
import { createBaroSageHttpServer } from '../../src/http.ts'
import { createServer } from '../../src/server.ts'
import { TOOL_CATALOG } from '../../src/tools/catalog.ts'
import { MultiRootSandbox } from '../../src/utils/path-sandbox.ts'

function writeFixture(base: string, relPath: string, content: string): void {
  const full = join(base, relPath)
  mkdirSync(join(full, '..'), { recursive: true })
  writeFileSync(full, content, 'utf8')
}

function rawHttpGet(
  port: number,
  path: string,
  headers: Record<string, string>,
): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path, method: 'GET', headers }, res => {
      let body = ''
      res.on('data', chunk => {
        body += chunk
      })
      res.on('end', () => resolve({ status: res.statusCode ?? 0, body }))
    })
    req.on('error', reject)
    req.end()
  })
}

describe('MCP server & HTTP transport integration', () => {
  let rootDir: string
  let config: BaroSageConfig
  let sandbox: MultiRootSandbox
  let db: DatabaseSync

  before(() => {
    rootDir = mkdtempSync(join(tmpdir(), 'barosage-mcp-int-'))
    const btDir = join(rootDir, 'Barotrauma')
    const luacsDir = join(rootDir, 'LuaCs')
    const modDocDir = join(rootDir, 'BaroModDoc')
    const basePluginDir = join(rootDir, 'BaseBaroPlugin')
    const docsDir = join(rootDir, 'docs')
    const dataDir = join(rootDir, 'data')

    writeFixture(
      btDir,
      'Barotrauma/BarotraumaShared/SharedSource/Items/Item.cs',
      'namespace Barotrauma\n{\n    public partial class Item\n    {\n        public void Use() {}\n    }\n}\n',
    )
    writeFixture(luacsDir, 'SharedProject/SharedSource/Plugin.cs', 'public class Plugin {}\n')
    writeFixture(
      modDocDir,
      'docs/Plugins/Services/IBarotraumaPlugin.md',
      '# IBarotraumaPlugin\nDisk fallback plugin service doc.\n',
    )
    writeFixture(
      basePluginDir,
      'SharedProject/SharedSource/Plugin.cs',
      'namespace ExampleMod { public partial class Plugin {} }\n',
    )
    writeFixture(docsDir, 'ARCHITECTURE.md', '# BaroSage Architecture\nOverview.\n')
    writeFixture(docsDir, 'generated/TOOLS.md', '# MCP Tools Catalog\nNested doc content.\n')
    writeFixture(docsDir, 'notes.txt', 'Plain text should not be exposed as doc resource.\n')
    mkdirSync(dataDir, { recursive: true })

    config = loadConfig({
      projectRoot: rootDir,
      barotraumaRepoDir: btDir,
      luacsRepoDir: luacsDir,
      baroModDocRepoDir: modDocDir,
      baseBaroPluginRepoDir: basePluginDir,
      barotraumaContentDir: null,
      dataDir,
      docsDir,
    })

    sandbox = new MultiRootSandbox({
      barotrauma: btDir,
      luacs: luacsDir,
      baromoddoc: modDocDir,
      basebaroplugin: basePluginDir,
      docs: docsDir,
    })

    db = openDatabase(':memory:')
    initSchema(db)
    setMeta(db, 'schema_version', '2')
    setMeta(db, 'indexed_at', '2026-12-20T12:00:00.000Z')
    db.prepare(`
      INSERT INTO csharp_symbols (
        repo, project, side, realm, namespace, typeName, fullName, kind,
        filePath, startLine, endLine, isPartial, baseTypesJson, attributesJson,
        docSummary, membersJson, memberNamesText
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'barotrauma', 'shared', 'shared', 'shared', 'Barotrauma', 'Item', 'Barotrauma.Item', 'class',
      'Barotrauma/BarotraumaShared/SharedSource/Items/Item.cs', 3, 6, 1, '[]', '[]',
      'Game item.', '[]', 'Use',
    )
    db.prepare(`
      INSERT INTO xml_defs (
        repo, category, contentType, identifier, name, displayName, variantOf,
        isOverride, tagsJson, tagsText, filePath, startLine, endLine, rawXml,
        summary, referencedHooksJson
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'barotrauma', 'Items', 'Item', 'wrench', 'Wrench', 'Wrench', null,
      0, '["tool"]', 'tool', 'items.xml', 1, 1, '<Item identifier="wrench" />',
      'Fixes machines.', '[]',
    )
    db.prepare(`
      INSERT INTO lua_hooks (
        luaName, eventInterface, eventMethod, targetType, targetMethod,
        realm, returnBehavior, signature, docSummary, sourceKind, filePath, line
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'item.use', 'IEventItemUse', 'OnItemUse', 'Barotrauma.Item', 'Use',
      'shared', 'Return true to cancel', '(Item item)', 'Item used', 'alias', 'Events.cs', 10,
    )
    db.prepare(`
      INSERT INTO mod_docs (repo, docPath, title, category, headingsText, linksJson, summary, content)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'baromoddoc',
      'Plugins/Services/IBarotraumaPlugin.md',
      'IBarotraumaPlugin',
      'Plugins/Services',
      '# IBarotraumaPlugin\n## Methods',
      '["Plugins/GettingStarted.md"]',
      'Core plugin lifecycle interface.',
      '# IBarotraumaPlugin\n\nCore plugin lifecycle interface.\n',
    )
    rebuildFts(db)
  })

  after(() => {
    db.close()
    rmSync(rootDir, { recursive: true, force: true })
  })

  it('registers all 13 tools, 5 resources/templates, and serves tool & nested doc/moddoc calls over InMemoryTransport', async () => {
    const server = createServer({ config, db, sandbox })
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair()
    const client = new Client({ name: 'integration-test', version: '1.0.0' })
    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)])

    try {
      const { tools } = await client.listTools()
      assert.equal(tools.length, 13)
      assert.deepEqual(
        tools.map(t => t.name).sort(),
        TOOL_CATALOG.map(t => t.name).sort(),
      )

      const { resources } = await client.listResources()
      const uris = resources.map(r => r.uri)
      assert.ok(uris.includes('barosage://status'))
      assert.ok(uris.includes('barosage://docs/index'))
      assert.ok(uris.includes('barosage://moddocs/index'))
      assert.ok(uris.includes('barosage://docs/ARCHITECTURE.md'))
      assert.ok(uris.includes('barosage://docs/generated/TOOLS.md'))
      assert.ok(uris.includes('barosage://moddocs/Plugins/Services/IBarotraumaPlugin.md'))
      assert.ok(!uris.includes('barosage://docs/notes.txt'))

      const { resourceTemplates } = await client.listResourceTemplates()
      assert.ok(resourceTemplates.some(t => t.uriTemplate === 'barosage://docs/{+docPath}'))
      assert.ok(resourceTemplates.some(t => t.uriTemplate === 'barosage://moddocs/{+docPath}'))

      const statusRes = await client.readResource({ uri: 'barosage://status' })
      const statusText = 'text' in statusRes.contents[0] ? statusRes.contents[0].text : ''
      assert.ok(!statusText.includes(rootDir), 'barosage://status must not leak host rootDir')
      const statusJson = JSON.parse(statusText) as { counts: { csharpSymbols: number; luaHooks: number; modDocs: number } }
      assert.equal(statusJson.counts.csharpSymbols, 1)
      assert.equal(statusJson.counts.luaHooks, 1)
      assert.equal(statusJson.counts.modDocs, 1)

      const modDocsIndexRes = await client.readResource({ uri: 'barosage://moddocs/index' })
      const modDocsIndexText = 'text' in modDocsIndexRes.contents[0] ? modDocsIndexRes.contents[0].text : ''
      assert.ok(!modDocsIndexText.includes(rootDir), 'barosage://moddocs/index must not leak host rootDir')
      const modDocsIndex = JSON.parse(modDocsIndexText) as { count: number; docs: Array<{ docPath: string }> }
      assert.equal(modDocsIndex.count, 1)
      assert.equal(modDocsIndex.docs[0].docPath, 'Plugins/Services/IBarotraumaPlugin.md')

      const nestedModDoc = await client.readResource({ uri: 'barosage://moddocs/Plugins/Services/IBarotraumaPlugin.md' })
      const nestedModDocText = 'text' in nestedModDoc.contents[0] ? nestedModDoc.contents[0].text : ''
      assert.match(nestedModDocText, /Core plugin lifecycle interface/)

      await assert.rejects(() => client.readResource({ uri: 'barosage://moddocs/../BaroAutoDoc/Program.cs' }))
      await assert.rejects(() => client.readResource({ uri: 'barosage://moddocs/notes.txt' }))

      const docsIndexRes = await client.readResource({ uri: 'barosage://docs/index' })
      const docsIndexText = 'text' in docsIndexRes.contents[0] ? docsIndexRes.contents[0].text : ''
      assert.ok(!docsIndexText.includes(rootDir), 'barosage://docs/index must not leak host rootDir')
      const docsIndex = JSON.parse(docsIndexText) as { count: number; docs: Array<{ relativePath: string }> }
      assert.equal(docsIndex.count, 2)
      assert.ok(docsIndex.docs.some(d => d.relativePath === 'generated/TOOLS.md'))

      const nestedDoc = await client.readResource({ uri: 'barosage://docs/generated/TOOLS.md' })
      const nestedText = 'text' in nestedDoc.contents[0] ? nestedDoc.contents[0].text : ''
      assert.match(nestedText, /Nested doc content/)

      await assert.rejects(() => client.readResource({ uri: 'barosage://docs/notes.txt' }))
      await assert.rejects(() => client.readResource({ uri: 'barosage://docs/../data/index.db' }))

      const symRes = await client.callTool({ name: 'search_csharp_symbols', arguments: { query: 'Item' } })
      assert.equal(Boolean(symRes.isError), false)
      assert.match((symRes.content as Array<{ text: string }>)[0].text, /Barotrauma\.Item/)

      const readSym = await client.callTool({ name: 'read_csharp_symbol', arguments: { type_name: 'Item', include_patches: true } })
      assert.equal(Boolean(readSym.isError), false)
      assert.match((readSym.content as Array<{ text: string }>)[0].text, /public void Use/)
      assert.match((readSym.content as Array<{ text: string }>)[0].text, /item\.use/)

      const xmlRes = await client.callTool({ name: 'get_xml_def', arguments: { identifier: 'wrench' } })
      assert.equal(Boolean(xmlRes.isError), false)
      assert.match((xmlRes.content as Array<{ text: string }>)[0].text, /<Item identifier="wrench" \/>/)

      const hookRes = await client.callTool({ name: 'search_lua_hooks', arguments: { query: 'item.use' } })
      assert.equal(Boolean(hookRes.isError), false)
      assert.match((hookRes.content as Array<{ text: string }>)[0].text, /IEventItemUse\.OnItemUse/)

      const srcRes = await client.callTool({ name: 'search_source', arguments: { query: 'partial class Item', repo: 'barotrauma' } })
      assert.equal(Boolean(srcRes.isError), false)
      assert.match((srcRes.content as Array<{ text: string }>)[0].text, /Item\.cs/)

      const dirRes = await client.callTool({ name: 'list_directory', arguments: { path: 'docs:' } })
      assert.equal(Boolean(dirRes.isError), false)
      assert.match((dirRes.content as Array<{ text: string }>)[0].text, /generated\//)

      const statusTool = await client.callTool({ name: 'get_index_status', arguments: {} })
      assert.equal(Boolean(statusTool.isError), false)
      assert.match((statusTool.content as Array<{ text: string }>)[0].text, /lua_hooks:\s+1/)
      assert.match((statusTool.content as Array<{ text: string }>)[0].text, /mod_docs:\s+1/)

      const modDocSearch = await client.callTool({ name: 'search_mod_docs', arguments: { query: 'IBarotraumaPlugin' } })
      assert.equal(Boolean(modDocSearch.isError), false)
      assert.match((modDocSearch.content as Array<{ text: string }>)[0].text, /Plugins\/Services\/IBarotraumaPlugin\.md/)

      const modDocGet = await client.callTool({ name: 'get_mod_doc', arguments: { doc_path: 'Plugins/Services/IBarotraumaPlugin' } })
      assert.equal(Boolean(modDocGet.isError), false)
      assert.match((modDocGet.content as Array<{ text: string }>)[0].text, /Core plugin lifecycle interface/)

      const baseRead = await client.callTool({ name: 'read_file', arguments: { path: 'basebaroplugin:SharedProject/SharedSource/Plugin.cs' } })
      assert.equal(Boolean(baseRead.isError), false)
      assert.match((baseRead.content as Array<{ text: string }>)[0].text, /namespace ExampleMod/)

      const badRead = await client.callTool({ name: 'read_file', arguments: { path: 'docs:../Barotrauma/missing.cs' } })
      assert.equal(badRead.isError, true)
      assert.ok(!(badRead.content as Array<{ text: string }>)[0].text.includes(rootDir), 'traversal error must not leak host rootDir')
    } finally {
      await client.close()
      await server.close()
    }
  })

  it('handles missing index database gracefully with isError: true on DB tools', async () => {
    const server = createServer({ config, db: null, sandbox })
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair()
    const client = new Client({ name: 'missing-db-test', version: '1.0.0' })
    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)])

    try {
      const dbErr = await client.callTool({ name: 'search_lua_hooks', arguments: { query: 'item' } })
      assert.equal(dbErr.isError, true)
      const dbErrText = (dbErr.content as Array<{ text: string }>)[0].text
      assert.match(dbErrText, /npm run refresh/)
      assert.ok(!dbErrText.includes(rootDir), 'missing DB error must not leak host rootDir')

      const statusTool = await client.callTool({ name: 'get_index_status', arguments: {} })
      assert.equal(Boolean(statusTool.isError), false)
      const statusToolText = (statusTool.content as Array<{ text: string }>)[0].text
      assert.match(statusToolText, /MISSING/)
      assert.ok(!statusToolText.includes(rootDir), 'get_index_status must not leak host rootDir')
    } finally {
      await client.close()
      await server.close()
    }
  })

  it('serves /health, /mcp initialize, 404, 405, and rejects invalid Host/Origin headers with 403', async () => {
    const httpServer = createBaroSageHttpServer(config)
    await new Promise<void>(resolve => httpServer.listen(0, '127.0.0.1', resolve))

    try {
      const addr = httpServer.address()
      assert.ok(addr && typeof addr !== 'string')
      const base = `http://127.0.0.1:${addr.port}`

      const healthRes = await fetch(`${base}/health`)
      assert.equal(healthRes.status, 200)
      const healthRaw = await healthRes.text()
      assert.ok(!healthRaw.includes(rootDir), '/health must not leak host rootDir')
      assert.ok(!healthRaw.includes(rootDir.replaceAll('\\', '\\\\')), '/health JSON must not leak escaped host rootDir')
      const healthBody = JSON.parse(healthRaw) as { status: string; service: string; index: { overallStatus: string } }
      assert.equal(healthBody.status, 'ok')
      assert.equal(healthBody.service, 'barosage')
      assert.equal(healthBody.index.overallStatus, 'missing')

      const badMethod = await fetch(`${base}/health`, { method: 'POST' })
      assert.equal(badMethod.status, 405)

      const notFound = await fetch(`${base}/does-not-exist`)
      assert.equal(notFound.status, 404)

      const badHost = await rawHttpGet(addr.port, '/health', { Host: 'evil.example' })
      assert.equal(badHost.status, 403)

      const badOrigin = await rawHttpGet(addr.port, '/health', {
        Host: `127.0.0.1:${addr.port}`,
        Origin: 'https://evil.example',
      })
      assert.equal(badOrigin.status, 403)

      const goodOrigin = await rawHttpGet(addr.port, '/health', {
        Host: `127.0.0.1:${addr.port}`,
        Origin: 'http://localhost:3000',
      })
      assert.equal(goodOrigin.status, 200)

      const mcpInit = await fetch(`${base}/mcp`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          accept: 'application/json, text/event-stream',
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'initialize',
          params: {
            protocolVersion: '2025-03-26',
            capabilities: {},
            clientInfo: { name: 'http-test', version: '1.0.0' },
          },
        }),
      })
      assert.equal(mcpInit.status, 200)
      const initText = await mcpInit.text()
      assert.match(initText, /"barosage"/)
    } finally {
      await new Promise<void>(resolve => httpServer.close(() => resolve()))
    }
  })
})
