import { spawn } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import type { McpServer } from '@modelcontextprotocol/server'
import * as z from 'zod/v4'
import type { BaroSageConfig } from '../config.ts'
import type { SandboxRootName } from '../types.ts'
import { truncateBytes, truncateLines } from '../utils/format.ts'
import { errorResponse, textResponse, type McpToolResponse } from '../utils/mcp-response.ts'
import type { MultiRootSandbox } from '../utils/path-sandbox.ts'
import { sanitizeText } from '../utils/sanitize.ts'

const MAX_STDOUT_BYTES = 100 * 1024
const HARD_BUFFER_BYTES = 128 * 1024

export const searchSourceInputSchema = z.object({
  query: z.string().min(1).describe('Ripgrep regular expression or literal search term.'),
  repo: z
    .enum(['barotrauma', 'luacs', 'baromoddoc', 'basebaroplugin', 'content', 'docs', 'all'])
    .default('all')
    .describe('Target root to search.'),
  file_pattern: z
    .string()
    .optional()
    .describe('Optional ripgrep glob filter (e.g. "*.cs", "*.lua", "*.xml").'),
  case_sensitive: z
    .boolean()
    .default(false)
    .describe('Use case-sensitive matching (-s) instead of case-insensitive (-i).'),
  max_lines: z
    .number()
    .int()
    .min(1)
    .max(500)
    .default(250)
    .describe('Maximum output lines (default 250, max 500).'),
  include_libraries: z
    .boolean()
    .default(false)
    .describe('Include vendored Libraries/ directories (BarotraumaCore is always included).'),
})

export type SearchSourceInput = z.infer<typeof searchSourceInputSchema>

function buildExcludeGlobs(
  rootName: SandboxRootName,
  rootPath: string,
  includeLibraries: boolean,
): string[] {
  const globs = ['-g', '!.git', '-g', '!.git/**', '-g', '!**/bin/**', '-g', '!**/obj/**']
  if (includeLibraries) {
    return globs
  }

  if (rootName === 'barotrauma') {
    const libsDir = join(rootPath, 'Libraries')
    if (existsSync(libsDir)) {
      try {
        for (const entry of readdirSync(libsDir, { withFileTypes: true })) {
          if (entry.name.toLowerCase() === 'barotraumalibs') {
            const btLibsDir = join(libsDir, entry.name)
            for (const sub of readdirSync(btLibsDir, { withFileTypes: true })) {
              if (sub.name.toLowerCase() !== 'barotraumacore') {
                globs.push('-g', `!Libraries/${entry.name}/${sub.name}/**`)
                globs.push('-g', `!Libraries/${entry.name}/${sub.name}`)
              }
            }
          } else {
            globs.push('-g', `!Libraries/${entry.name}/**`)
            globs.push('-g', `!Libraries/${entry.name}`)
          }
        }
      } catch {
        globs.push('-g', '!Libraries/**')
      }
    }
  } else if (rootName === 'luacs') {
    globs.push('-g', '!Libraries/**')
  }

  return globs
}

interface RgRunResult {
  stdout: string
  stderr: string
  exitCode: number | null
  cappedBytes: boolean
  error?: Error
}

function runRipgrep(cwd: string, args: string[], byteCap: number): Promise<RgRunResult> {
  return new Promise(resolve => {
    let stdoutChunks: Buffer[] = []
    let stdoutBytes = 0
    let stderrText = ''
    let cappedBytes = false
    let settled = false

    const child = spawn('rg', args, {
      cwd,
      shell: false,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    })

    const finish = (exitCode: number | null, error?: Error): void => {
      if (settled) return
      settled = true
      const stdout = Buffer.concat(stdoutChunks).toString('utf8')
      resolve({ stdout, stderr: stderrText.trim(), exitCode, cappedBytes, error })
    }

    child.stdout.on('data', (chunk: Buffer) => {
      if (cappedBytes) return
      const remaining = byteCap - stdoutBytes
      if (chunk.byteLength >= remaining) {
        if (remaining > 0) {
          stdoutChunks.push(chunk.subarray(0, remaining))
          stdoutBytes += remaining
        }
        cappedBytes = true
        child.kill()
        return
      }
      stdoutChunks.push(chunk)
      stdoutBytes += chunk.byteLength
    })

    child.stderr.on('data', (chunk: Buffer) => {
      if (stderrText.length < 4096) {
        stderrText += chunk.toString('utf8')
      }
    })

    child.on('error', err => {
      finish(null, err)
    })

    child.on('close', code => {
      finish(code)
    })
  })
}

export async function searchSourceImpl(
  config: BaroSageConfig,
  sandbox: MultiRootSandbox,
  args: Partial<SearchSourceInput> & { query: string },
): Promise<McpToolResponse> {
  const query = args.query
  if (!query || query.trim().length === 0) {
    return errorResponse('query must be a non-empty string.')
  }

  const repo = args.repo ?? 'all'
  const caseSensitive = args.case_sensitive ?? false
  const maxLines = Math.min(500, Math.max(1, args.max_lines ?? 250))
  const includeLibraries = args.include_libraries ?? false
  const filePattern = args.file_pattern?.trim()

  const targets: SandboxRootName[] = []
  if (repo === 'all') {
    for (const candidate of [
      'barotrauma',
      'luacs',
      'baromoddoc',
      'basebaroplugin',
      'content',
      'docs',
    ] as const) {
      const rootPath = sandbox.getRoot(candidate)
      if (rootPath && existsSync(rootPath)) {
        targets.push(candidate)
      }
    }
  } else {
    const rootPath = sandbox.getRoot(repo)
    if (!rootPath) {
      if (repo === 'content') {
        return errorResponse(
          'Sandbox root "content" is not configured. Set BAROTRAUMA_CONTENT_DIR to your Barotrauma Content/ directory to search vanilla XML definitions.',
        )
      }
      return errorResponse(`Sandbox root "${repo}" is not configured.`)
    }
    if (!existsSync(rootPath)) {
      return errorResponse(`Configured directory for "${repo}" does not exist on disk.`)
    }
    targets.push(repo)
  }

  const sensitiveRoots = [
    { path: config.projectRoot, label: '<project>' },
    ...sandbox.listRoots().map(name => ({
      path: sandbox.getRoot(name) ?? undefined,
      label: `${name}:`,
    })),
  ]

  if (targets.length === 0) {
    return errorResponse('No configured source directories exist on disk.')
  }

  const sections: string[] = []
  let totalBytesUsed = 0
  let anyCapped = false

  for (const rootName of targets) {
    if (totalBytesUsed >= HARD_BUFFER_BYTES) {
      anyCapped = true
      break
    }

    const rootPath = sandbox.getRoot(rootName)!
    const rgArgs: string[] = [
      '--line-number',
      '--heading',
      '--color',
      'never',
      caseSensitive ? '-s' : '-i',
      ...buildExcludeGlobs(rootName, rootPath, includeLibraries),
    ]

    if (filePattern && filePattern.length > 0) {
      rgArgs.push('-g', filePattern)
    }

    rgArgs.push('-e', query, '--', '.')

    const budget = Math.max(4096, HARD_BUFFER_BYTES - totalBytesUsed)
    const result = await runRipgrep(rootPath, rgArgs, budget)

    if (result.error) {
      const code = (result.error as NodeJS.ErrnoException).code
      if (code === 'ENOENT') {
        return errorResponse(
          'ripgrep (rg) was not found on PATH. Install ripgrep (e.g. `winget install BurntSushi.ripgrep.MSVC` or `scoop install ripgrep`).',
        )
      }
      return errorResponse(
        `Failed to execute rg in "${rootName}": ${sanitizeText(result.error.message, sensitiveRoots)}`,
      )
    }

    if (result.exitCode === 2 && !result.cappedBytes) {
      return errorResponse(
        `ripgrep error in "${rootName}": ${sanitizeText(result.stderr || 'invalid query or arguments', sensitiveRoots)}`,
      )
    }

    const trimmedOut = result.stdout.trim()
    if (trimmedOut.length > 0) {
      const header = `=== [${rootName}] ===`
      const section = `${header}\n${trimmedOut}`
      sections.push(section)
      totalBytesUsed += Buffer.byteLength(section, 'utf8')
    }

    if (result.cappedBytes) {
      anyCapped = true
      break
    }
  }

  if (sections.length === 0) {
    const scopeNote =
      repo === 'all' && !config.barotraumaContentDir
        ? ' (Note: BAROTRAUMA_CONTENT_DIR is not configured.)'
        : ''
    return textResponse(
      `No matches found for "${query}" in ${repo}${filePattern ? ` (glob: ${filePattern})` : ''}.${scopeNote}`,
    )
  }

  const combined = sections.join('\n\n')
  const tip =
    'Narrow your search with repo, file_pattern, or a more specific regex.'

  const byteResult = truncateBytes(combined, MAX_STDOUT_BYTES, tip)
  const lineResult = truncateLines(byteResult.text, maxLines, tip)

  let output = lineResult.text
  if (anyCapped && !byteResult.truncated && !lineResult.truncated) {
    output += `\n\n[TRUNCATED] Ripgrep output reached the 100 KB safety cap.\n(Tip: ${tip})`
  }

  return textResponse(output)
}

export function registerSearchSourceTool(
  server: McpServer,
  config: BaroSageConfig,
  sandbox: MultiRootSandbox,
): void {
  server.registerTool(
    'search_source',
    {
      title: 'Search Source Code',
      description:
        'Regex/text search across Barotrauma, LuaCsForBarotraumaPlugin, BaroModDoc, BaseBaroPlugin, optional vanilla Content XML, and docs using ripgrep (rg).',
      inputSchema: searchSourceInputSchema,
    },
    async args => {
      const r = await searchSourceImpl(config, sandbox, args)
      return { content: r.content, ...(r.isError ? { isError: true } : {}) }
    },
  )
}
