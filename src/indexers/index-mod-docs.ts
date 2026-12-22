import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, join, posix, relative } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import type { BaroSageConfig } from '../config.ts'
import { withTransaction } from '../db/schema.ts'
import type { ModDocRecord } from '../types.ts'

export interface IndexModDocsResult {
  modDocs: number
}

const SKIP_DIRS = new Set(['_includes', '_layouts', '_sass', 'assets', '.git', 'node_modules'])

function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
}

function collectMarkdownFiles(dir: string): string[] {
  const files: string[] = []
  const stack: string[] = [dir]

  while (stack.length > 0) {
    const current = stack.pop()!
    let entries
    try {
      entries = readdirSync(current, { withFileTypes: true })
    } catch {
      continue
    }
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (SKIP_DIRS.has(entry.name.toLowerCase())) continue
        stack.push(join(current, entry.name))
      } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
        files.push(join(current, entry.name))
      }
    }
  }

  files.sort((a, b) => a.localeCompare(b))
  return files
}

function stripFrontmatter(raw: string): { body: string; frontmatterTitle: string | null } {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)
  if (!match) {
    return { body: raw, frontmatterTitle: null }
  }

  let frontmatterTitle: string | null = null
  const titleMatch = match[1].match(/^title\s*:\s*(.+)$/m)
  if (titleMatch) {
    frontmatterTitle = titleMatch[1].trim().replace(/^(['"])(.*)\1$/, '$2').trim() || null
  }

  return {
    body: raw.slice(match[0].length),
    frontmatterTitle,
  }
}

function deriveCategory(docPath: string): string {
  if (docPath.startsWith('Plugins/Services/')) return 'Plugins/Services'
  const slashIdx = docPath.indexOf('/')
  if (slashIdx === -1) return 'root'
  return docPath.slice(0, slashIdx)
}

function extractHeadingsAndSummary(body: string): {
  firstH1: string | null
  headings: string[]
  summary: string
} {
  const lines = body.split(/\r?\n/)
  const headings: string[] = []
  let firstH1: string | null = null
  let inFence = false
  const paraLines: string[] = []
  let capturedSummary = false

  const flushParagraph = (): void => {
    if (capturedSummary || paraLines.length === 0) {
      paraLines.length = 0
      return
    }
    const text = paraLines
      .join(' ')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\s+/g, ' ')
      .trim()
    paraLines.length = 0
    if (text.length > 0) {
      capturedSummary = true
      summaryText = text.length > 240 ? `${text.slice(0, 239)}…` : text
    }
  }

  let summaryText = ''

  for (const rawLine of lines) {
    const trimmed = rawLine.trim()
    if (/^(`{3,}|~{3,})/.test(trimmed)) {
      flushParagraph()
      inFence = !inFence
      continue
    }
    if (inFence) continue

    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+?)\s*#*$/)
    if (headingMatch) {
      flushParagraph()
      const level = headingMatch[1].length
      const headingText = headingMatch[2]
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/`([^`]+)`/g, '$1')
        .trim()
      if (headingText) {
        headings.push(headingText)
        if (level === 1 && !firstH1) {
          firstH1 = headingText
        }
      }
      continue
    }

    if (!capturedSummary) {
      if (trimmed === '') {
        flushParagraph()
      } else if (
        !trimmed.startsWith('|') &&
        !trimmed.startsWith('<') &&
        !trimmed.startsWith('![') &&
        !trimmed.startsWith('>') &&
        !trimmed.startsWith('- ') &&
        !trimmed.startsWith('* ')
      ) {
        paraLines.push(trimmed)
      } else if (paraLines.length > 0) {
        flushParagraph()
      }
    }
  }

  flushParagraph()

  return {
    firstH1,
    headings,
    summary: summaryText,
  }
}

function extractInternalLinks(body: string, docPath: string): string[] {
  const links = new Set<string>()
  const currentDir = posix.dirname(docPath)
  const linkRe = /\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g
  let match: RegExpExecArray | null

  while ((match = linkRe.exec(body)) !== null) {
    const rawTarget = match[1].trim()
    if (
      !rawTarget ||
      rawTarget.startsWith('#') ||
      /^(?:https?:|mailto:|ftp:)/i.test(rawTarget)
    ) {
      continue
    }

    const withoutFrag = rawTarget.split('#')[0].split('?')[0]
    if (!withoutFrag.toLowerCase().endsWith('.md')) continue

    const resolved = withoutFrag.startsWith('/')
      ? posix.normalize(withoutFrag.slice(1))
      : posix.normalize(currentDir === '.' ? withoutFrag : `${currentDir}/${withoutFrag}`)

    if (resolved && !resolved.startsWith('..')) {
      links.add(resolved)
    }
  }

  return Array.from(links).sort()
}

function parseModDoc(fullPath: string, docsDir: string): ModDocRecord | null {
  let raw: string
  try {
    raw = stripBom(readFileSync(fullPath, 'utf8'))
  } catch (err) {
    console.warn(`[index-mod-docs] Skipping unreadable file ${fullPath}: ${String(err)}`)
    return null
  }

  const docPath = relative(docsDir, fullPath).replaceAll('\\', '/')
  const { body, frontmatterTitle } = stripFrontmatter(raw)
  const { firstH1, headings, summary } = extractHeadingsAndSummary(body)
  const stem = basename(docPath, '.md')
  const title = frontmatterTitle || firstH1 || stem
  const category = deriveCategory(docPath)
  const links = extractInternalLinks(body, docPath)

  return {
    repo: 'baromoddoc',
    docPath,
    title,
    category,
    headingsText: headings.join(' '),
    linksJson: JSON.stringify(links),
    summary: summary || title,
    content: body.trim(),
  }
}

export async function indexModDocs(
  db: DatabaseSync,
  config: BaroSageConfig,
): Promise<IndexModDocsResult> {
  const docsDir = join(config.baroModDocRepoDir, 'docs')
  if (!existsSync(docsDir)) {
    console.warn(`[index-mod-docs] Warning: BaroModDoc docs dir not found at ${docsDir}`)
    return { modDocs: 0 }
  }

  const files = collectMarkdownFiles(docsDir)
  const insertDoc = db.prepare(`
    INSERT OR REPLACE INTO mod_docs (
      repo, docPath, title, category, headingsText, linksJson, summary, content
    ) VALUES (
      $repo, $docPath, $title, $category, $headingsText, $linksJson, $summary, $content
    )
  `)

  let modDocs = 0
  withTransaction(db, () => {
    for (const fullPath of files) {
      const record = parseModDoc(fullPath, docsDir)
      if (!record) continue
      insertDoc.run({
        $repo: record.repo,
        $docPath: record.docPath,
        $title: record.title,
        $category: record.category,
        $headingsText: record.headingsText,
        $linksJson: record.linksJson,
        $summary: record.summary,
        $content: record.content,
      })
      modDocs += 1
    }
  })

  return { modDocs }
}
