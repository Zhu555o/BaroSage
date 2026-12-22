import { existsSync, readdirSync, statSync } from 'node:fs'
import type { McpServer } from '@modelcontextprotocol/server'
import * as z from 'zod/v4'
import type { SandboxRootName } from '../types.ts'
import { errorResponse, textResponse, type McpToolResponse } from '../utils/mcp-response.ts'
import type { MultiRootSandbox } from '../utils/path-sandbox.ts'
import { sanitizeText } from '../utils/sanitize.ts'

export const listDirectoryInputSchema = z.object({
  path: z
    .string()
    .default('')
    .describe(
      'Scoped directory path (e.g. "barotrauma:Barotrauma/BarotraumaShared/SharedSource/Items", "luacs:SharedProject", "docs:"). Empty lists configured roots.',
    ),
  repo: z
    .enum(['barotrauma', 'luacs', 'baromoddoc', 'basebaroplugin', 'content', 'docs'])
    .optional()
    .describe('Optional default sandbox root when path has no scope prefix.'),
  limit: z
    .number()
    .int()
    .min(1)
    .max(500)
    .default(100)
    .describe('Maximum entries to return (default 100, max 500).'),
})

export type ListDirectoryInput = z.infer<typeof listDirectoryInputSchema>

export function listDirectoryImpl(
  sandbox: MultiRootSandbox,
  args: Partial<ListDirectoryInput> = {},
): McpToolResponse {
  const rawPath = (args.path ?? '').trim()
  const limit = Math.min(500, Math.max(1, args.limit ?? 100))
  const defaultRoot: SandboxRootName | undefined = args.repo

  if (rawPath.length === 0 && !defaultRoot) {
    const roots = sandbox.listRoots()
    if (roots.length === 0) {
      return errorResponse('No sandbox roots are configured.')
    }
    const lines = [
      'Configured roots:',
      ...roots.map(r => `  ${r}:`),
      '\n(Tip: Pass e.g. path="barotrauma:" or path="luacs:SharedProject/SharedSource".)',
    ]
    return textResponse(lines.join('\n'))
  }

  const sensitiveRoots = sandbox.listRoots().map(name => ({
    path: sandbox.getRoot(name) ?? undefined,
    label: `${name}:`,
  }))

  let resolved
  try {
    resolved = sandbox.resolveScoped(rawPath, defaultRoot)
  } catch (error) {
    return errorResponse(
      sanitizeText(error instanceof Error ? error.message : String(error), sensitiveRoots),
    )
  }

  if (!existsSync(resolved.fullPath)) {
    return errorResponse(`Directory not found: ${resolved.root}:${resolved.relativePath}`)
  }

  let stat
  try {
    stat = statSync(resolved.fullPath)
  } catch (error) {
    return errorResponse(
      `Unable to stat "${resolved.root}:${resolved.relativePath}": ${sanitizeText(error instanceof Error ? error.message : String(error), sensitiveRoots)}`,
    )
  }

  if (!stat.isDirectory()) {
    return errorResponse(
      `"${resolved.root}:${resolved.relativePath}" is a file. Use read_file instead.`,
    )
  }

  let dirents
  try {
    dirents = readdirSync(resolved.fullPath, { withFileTypes: true })
  } catch (error) {
    return errorResponse(
      `Unable to read directory "${resolved.root}:${resolved.relativePath}": ${sanitizeText(error instanceof Error ? error.message : String(error), sensitiveRoots)}`,
    )
  }

  const visible = dirents
    .filter(entry => !entry.name.startsWith('.'))
    .map(entry => ({
      name: entry.name,
      isDir: entry.isDirectory(),
    }))
    .sort((a, b) => {
      if (a.isDir !== b.isDir) return a.isDir ? -1 : 1
      return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
    })

  const displayPath = `${resolved.root}:${resolved.relativePath || ''}`
  if (visible.length === 0) {
    return textResponse(`${displayPath} (0 visible entries)`)
  }

  const shown = visible.slice(0, limit)
  const out: string[] = [
    `${displayPath} (${shown.length} of ${visible.length} entries)`,
    ...shown.map(e => (e.isDir ? `  ${e.name}/` : `  ${e.name}`)),
  ]

  if (visible.length > limit) {
    out.push(
      `\n[TRUNCATED] Showing ${limit}/${visible.length} entries. Pass a higher limit (max 500) or browse a subdirectory.`,
    )
  }

  return textResponse(out.join('\n'))
}

export function registerListDirectoryTool(
  server: McpServer,
  sandbox: MultiRootSandbox,
): void {
  server.registerTool(
    'list_directory',
    {
      title: 'List Directory',
      description:
        'List non-hidden entries inside a sandboxed repository directory (directories first, then alphabetical). Lists configured roots when path is empty.',
      inputSchema: listDirectoryInputSchema,
    },
    async args => {
      const r = listDirectoryImpl(sandbox, args)
      return { content: r.content, ...(r.isError ? { isError: true } : {}) }
    },
  )
}
