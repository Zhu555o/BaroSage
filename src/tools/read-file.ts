import { existsSync, readFileSync, statSync } from 'node:fs'
import type { McpServer } from '@modelcontextprotocol/server'
import * as z from 'zod/v4'
import type { SandboxRootName } from '../types.ts'
import { errorResponse, textResponse, type McpToolResponse } from '../utils/mcp-response.ts'
import type { MultiRootSandbox } from '../utils/path-sandbox.ts'
import { sanitizeText } from '../utils/sanitize.ts'

export const readFileInputSchema = z.object({
  path: z
    .string()
    .describe(
      'Scoped path like "barotrauma:Barotrauma/BarotraumaShared/SharedSource/Items/Item.cs", "luacs:SharedProject/SharedSource/Plugin.cs", "content:Items/Tools/tools.xml", or "docs:ARCHITECTURE.md" (or relative path when repo is specified).',
    ),
  repo: z
    .enum(['barotrauma', 'luacs', 'baromoddoc', 'basebaroplugin', 'content', 'docs'])
    .optional()
    .describe('Optional default sandbox root when path has no scope prefix.'),
  start_line: z
    .number()
    .int()
    .min(1)
    .default(1)
    .describe('1-based starting line number.'),
  line_count: z
    .number()
    .int()
    .min(1)
    .max(2000)
    .default(200)
    .describe('Number of lines to read (default 200, max 2000).'),
})

export type ReadFileInput = z.infer<typeof readFileInputSchema>

function isLikelyBinary(buffer: Buffer): boolean {
  const sampleLen = Math.min(buffer.byteLength, 8192)
  for (let i = 0; i < sampleLen; i++) {
    if (buffer[i] === 0) return true
  }
  return false
}

export function readFileImpl(
  sandbox: MultiRootSandbox,
  args: Partial<ReadFileInput> & { path: string },
): McpToolResponse {
  const startLine = Math.max(1, args.start_line ?? 1)
  const lineCount = Math.min(2000, Math.max(1, args.line_count ?? 200))
  const defaultRoot: SandboxRootName | undefined = args.repo

  const sensitiveRoots = sandbox.listRoots().map(name => ({
    path: sandbox.getRoot(name) ?? undefined,
    label: `${name}:`,
  }))

  let resolved
  try {
    resolved = sandbox.resolveScoped(args.path, defaultRoot)
  } catch (error) {
    return errorResponse(
      sanitizeText(error instanceof Error ? error.message : String(error), sensitiveRoots),
    )
  }

  if (!existsSync(resolved.fullPath)) {
    return errorResponse(`File not found: ${resolved.root}:${resolved.relativePath}`)
  }

  let stat
  try {
    stat = statSync(resolved.fullPath)
  } catch (error) {
    return errorResponse(
      `Unable to stat "${resolved.root}:${resolved.relativePath}": ${sanitizeText(error instanceof Error ? error.message : String(error), sensitiveRoots)}`,
    )
  }

  if (stat.isDirectory()) {
    return errorResponse(
      `"${resolved.root}:${resolved.relativePath}" is a directory. Use list_directory instead.`,
    )
  }

  let rawBuffer: Buffer
  try {
    rawBuffer = readFileSync(resolved.fullPath)
  } catch (error) {
    return errorResponse(
      `Unable to read "${resolved.root}:${resolved.relativePath}": ${sanitizeText(error instanceof Error ? error.message : String(error), sensitiveRoots)}`,
    )
  }

  if (isLikelyBinary(rawBuffer)) {
    return errorResponse(
      `File "${resolved.root}:${resolved.relativePath}" appears to be binary (${stat.size} bytes) and cannot be displayed as text.`,
    )
  }

  const content = rawBuffer.toString('utf8')
  const displayPath = `${resolved.root}:${resolved.relativePath}`
  if (content.length === 0) {
    return textResponse(`${displayPath} (Empty file: 0 lines)`)
  }

  const lines = content.split(/\r?\n/)
  const totalLines = lines.length
  if (startLine > totalLines) {
    return errorResponse(
      `start_line ${startLine} exceeds file length (${totalLines} lines) in ${displayPath}.`,
    )
  }

  const endLine = Math.min(totalLines, startLine + lineCount - 1)
  const slice = lines.slice(startLine - 1, endLine)
  const width = String(endLine).length

  const numbered = slice.map((line, idx) => {
    const lineNum = String(startLine + idx).padStart(width, ' ')
    return `${lineNum}| ${line}`
  })

  const out: string[] = [
    `${displayPath} (Lines ${startLine}-${endLine} of ${totalLines})`,
    ...numbered,
  ]

  if (endLine < totalLines) {
    const remaining = totalLines - endLine
    out.push(
      `\n[TRUNCATED] Showing ${slice.length}/${totalLines} lines (${remaining} remaining).`,
    )
    out.push(`(Tip: Call read_file with start_line=${endLine + 1} to continue reading.)`)
  }

  return textResponse(out.join('\n'))
}

export function registerReadFileTool(
  server: McpServer,
  sandbox: MultiRootSandbox,
): void {
  server.registerTool(
    'read_file',
    {
      title: 'Read File',
      description:
        'Safely read a line slice from a file inside Barotrauma, LuaCsForBarotraumaPlugin, BaroModDoc, BaseBaroPlugin, vanilla Content, or docs using MultiRootSandbox.',
      inputSchema: readFileInputSchema,
    },
    async args => {
      const r = readFileImpl(sandbox, args)
      return { content: r.content, ...(r.isError ? { isError: true } : {}) }
    },
  )
}
