import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { basename, dirname, join, relative, resolve } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import type { BaroSageConfig } from '../config.ts'
import { withTransaction } from '../db/schema.ts'
import type { RepoName } from '../types.ts'

export interface IndexXmlDefsResult {
  xmlDefs: number
  contentConfigured: boolean
}

interface XmlNode {
  tagName: string
  lowerTag: string
  attrs: Record<string, string>
  startOffset: number
  endOffset: number
  startLine: number
  endLine: number
  openEndOffset: number
  closeStartOffset: number
  selfClosing: boolean
  children: XmlNode[]
}

const SKIP_DIRS = new Set(['.git', 'node_modules', 'bin', 'obj'])
const MAX_RAW_XML_CHARS = 200_000

const PLURAL_WRAPPER_TAGS = new Set([
  'override',
  'items',
  'afflictions',
  'missions',
  'characters',
  'talents',
  'talenttrees',
  'jobs',
  'prefabs',
  'structures',
  'particles',
  'sounds',
  'factions',
  'orders',
  'locationtypes',
  'npcsets',
  'npcconversations',
  'personalitytraits',
  'startitems',
  'upgrades',
  'upgrademodules',
  'tutorials',
  'slideshows',
  'disembarkperks',
  'containertags',
  'corpses',
  'ballastflora',
  'levelobjects',
  'events',
  'eventprefabs',
  'randomevents',
  'eventsets',
  'itemextensions',
  'wreckaiconfigs',
  'outpostconfigs',
  'outpostcatalog',
  'outpostsettings',
  'outpostswappableinfos',
  'ruinconfigs',
  'cavegenerationparams',
  'levelgenerationparams',
  'mapgenerationparams',
  'technologies',
  'technologytree',
  'technologyrecipeunlocks',
  'itemassemblies',
  'backgroundcreatures',
  'decals',
  'infotexts',
])

const SKIP_CHILD_TAGS = new Set(['clear', 'clearall'])

function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
}

function toPosixRelative(rootDir: string, fullPath: string): string {
  return relative(rootDir, fullPath).replaceAll('\\', '/')
}

function collectXmlFiles(dir: string): string[] {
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
      } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.xml')) {
        files.push(join(current, entry.name))
      }
    }
  }

  files.sort((a, b) => a.localeCompare(b))
  return files
}

function buildLineStarts(text: string): number[] {
  const starts: number[] = [0]
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) === 10 /* \n */) {
      starts.push(i + 1)
    }
  }
  return starts
}

function offsetToLine(lineStarts: number[], offset: number): number {
  let lo = 0
  let hi = lineStarts.length - 1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (lineStarts[mid] <= offset) {
      lo = mid + 1
    } else {
      hi = mid - 1
    }
  }
  return Math.max(1, hi + 1)
}

function decodeXmlEntities(raw: string): string {
  return raw.replace(
    /&(#x[0-9a-fA-F]+|#[0-9]+|lt|gt|quot|apos|amp);/g,
    (full, entity: string) => {
      switch (entity) {
        case 'lt':
          return '<'
        case 'gt':
          return '>'
        case 'quot':
          return '"'
        case 'apos':
          return "'"
        case 'amp':
          return '&'
        default:
          if (entity.startsWith('#x')) {
            const code = Number.parseInt(entity.slice(2), 16)
            return Number.isFinite(code) ? String.fromCodePoint(code) : full
          }
          if (entity.startsWith('#')) {
            const code = Number.parseInt(entity.slice(1), 10)
            return Number.isFinite(code) ? String.fromCodePoint(code) : full
          }
          return full
      }
    },
  )
}

function parseAttributes(rawAttrs: string): Record<string, string> {
  const attrs: Record<string, string> = {}
  const len = rawAttrs.length
  let i = 0

  while (i < len) {
    while (i < len && /\s/.test(rawAttrs[i])) i += 1
    if (i >= len) break

    const nameStart = i
    while (i < len && !/[\s=/>]/.test(rawAttrs[i])) i += 1
    const name = rawAttrs.slice(nameStart, i)
    if (!name) {
      i += 1
      continue
    }

    while (i < len && /\s/.test(rawAttrs[i])) i += 1
    if (rawAttrs[i] !== '=') {
      attrs[name.toLowerCase()] = ''
      continue
    }

    i += 1
    while (i < len && /\s/.test(rawAttrs[i])) i += 1
    if (i >= len) {
      attrs[name.toLowerCase()] = ''
      break
    }

    const quote = rawAttrs[i]
    if (quote === '"' || quote === "'") {
      i += 1
      const valStart = i
      while (i < len && rawAttrs[i] !== quote) i += 1
      attrs[name.toLowerCase()] = decodeXmlEntities(rawAttrs.slice(valStart, i))
      if (i < len) i += 1
    } else {
      const valStart = i
      while (i < len && !/[\s/>]/.test(rawAttrs[i])) i += 1
      attrs[name.toLowerCase()] = decodeXmlEntities(rawAttrs.slice(valStart, i))
    }
  }

  return attrs
}

/**
 * Lightweight, fault-tolerant, offset-preserving XML element tree parser.
 * Produces exact 1-based line ranges and byte offsets for verbatim `rawXml` slices.
 */
function parseXmlTree(source: string): { roots: XmlNode[]; lineStarts: number[] } {
  const lineStarts = buildLineStarts(source)
  const roots: XmlNode[] = []
  const stack: XmlNode[] = []
  const len = source.length
  let i = 0

  const attachNode = (node: XmlNode): void => {
    if (stack.length > 0) {
      stack[stack.length - 1].children.push(node)
    } else {
      roots.push(node)
    }
  }

  while (i < len) {
    const lt = source.indexOf('<', i)
    if (lt === -1) break

    // XML comment
    if (source.startsWith('<!--', lt)) {
      const end = source.indexOf('-->', lt + 4)
      i = end === -1 ? len : end + 3
      continue
    }

    // CDATA section
    if (source.startsWith('<![CDATA[', lt)) {
      const end = source.indexOf(']]>', lt + 9)
      i = end === -1 ? len : end + 3
      continue
    }

    // Processing instruction <?...?>
    if (source.startsWith('<?', lt)) {
      const end = source.indexOf('?>', lt + 2)
      i = end === -1 ? len : end + 2
      continue
    }

    // DOCTYPE or other declaration <!...>
    if (source.startsWith('<!', lt)) {
      let j = lt + 2
      let bracketDepth = 0
      while (j < len) {
        const ch = source[j]
        if (ch === '[') bracketDepth += 1
        else if (ch === ']' && bracketDepth > 0) bracketDepth -= 1
        else if (ch === '>' && bracketDepth === 0) {
          j += 1
          break
        }
        j += 1
      }
      i = j
      continue
    }

    // Closing tag </Tag>
    if (source[lt + 1] === '/') {
      const gt = source.indexOf('>', lt + 2)
      if (gt === -1) break
      const closeName = source.slice(lt + 2, gt).trim().toLowerCase()

      let matchIdx = -1
      for (let s = stack.length - 1; s >= 0; s--) {
        if (stack[s].lowerTag === closeName) {
          matchIdx = s
          break
        }
      }

      if (matchIdx !== -1) {
        const closeEndOffset = gt + 1
        const closeEndLine = offsetToLine(lineStarts, gt)
        for (let s = stack.length - 1; s >= matchIdx; s--) {
          const popped = stack.pop()!
          popped.closeStartOffset = lt
          popped.endOffset = closeEndOffset
          popped.endLine = closeEndLine
        }
      }

      i = gt + 1
      continue
    }

    // Opening or self-closing tag
    let nameEnd = lt + 1
    while (nameEnd < len && !/[\s/>]/.test(source[nameEnd])) {
      nameEnd += 1
    }
    const tagName = source.slice(lt + 1, nameEnd)
    if (!tagName || !/^[A-Za-z_:]/.test(tagName)) {
      i = lt + 1
      continue
    }

    // Scan until unquoted `>`
    let j = nameEnd
    let activeQuote: string | null = null
    while (j < len) {
      const ch = source[j]
      if (activeQuote !== null) {
        if (ch === activeQuote) activeQuote = null
      } else if (ch === '"' || ch === "'") {
        activeQuote = ch
      } else if (ch === '>') {
        break
      }
      j += 1
    }
    if (j >= len) break

    let attrSlice = source.slice(nameEnd, j)
    let selfClosing = false
    const trimmedRight = attrSlice.trimEnd()
    if (trimmedRight.endsWith('/')) {
      selfClosing = true
      attrSlice = trimmedRight.slice(0, -1)
    }

    const startLine = offsetToLine(lineStarts, lt)
    const endLine = offsetToLine(lineStarts, j)
    const node: XmlNode = {
      tagName,
      lowerTag: tagName.toLowerCase(),
      attrs: parseAttributes(attrSlice),
      startOffset: lt,
      endOffset: j + 1,
      startLine,
      endLine,
      openEndOffset: j + 1,
      closeStartOffset: j + 1,
      selfClosing,
      children: [],
    }

    attachNode(node)
    if (!selfClosing) {
      stack.push(node)
    }

    i = j + 1
  }

  // Gracefully close any unclosed tags at EOF.
  const eofLine = Math.max(1, lineStarts.length)
  while (stack.length > 0) {
    const popped = stack.pop()!
    popped.closeStartOffset = len
    popped.endOffset = len
    popped.endLine = eofLine
  }

  return { roots, lineStarts }
}

function getInnerText(source: string, node: XmlNode): string {
  if (node.selfClosing || node.closeStartOffset <= node.openEndOffset) return ''
  const inner = source.slice(node.openEndOffset, node.closeStartOffset)
  return decodeXmlEntities(inner.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim()
}

function truncateRawXml(raw: string): string {
  if (raw.length <= MAX_RAW_XML_CHARS) return raw
  return `${raw.slice(0, MAX_RAW_XML_CHARS)}\n<!-- ... truncated (${raw.length} chars total) ... -->`
}

function collectReferencedHooks(node: XmlNode, inStatusEffect: boolean, out: Set<string>): void {
  const inside = inStatusEffect || node.lowerTag === 'statuseffect'
  if (inside && (node.lowerTag === 'hook' || node.lowerTag === 'luahook')) {
    const hookName = node.attrs.name || node.attrs.identifier || ''
    if (hookName.trim()) {
      out.add(hookName.trim())
    }
  }
  for (const child of node.children) {
    collectReferencedHooks(child, inside, out)
  }
}

function collectChildTags(node: XmlNode, out: Set<string>, depth: number = 0): void {
  if (depth > 2) return
  for (const child of node.children) {
    out.add(child.tagName)
    if (depth === 0 && (child.lowerTag === 'itemcontainer' || child.lowerTag === 'statuseffect')) {
      collectChildTags(child, out, depth + 1)
    }
  }
}

function parseFilelistContentTypes(filelistPath: string, contentTypeMap: Map<string, string>): void {
  let content: string
  try {
    content = stripBom(readFileSync(filelistPath, 'utf8'))
  } catch {
    return
  }

  const baseDir = dirname(filelistPath)
  const { roots } = parseXmlTree(content)
  const walk = (node: XmlNode): void => {
    if (node.lowerTag === 'contentpackage' || node.lowerTag === 'group') {
      for (const child of node.children) {
        walk(child)
      }
      return
    }
    const rawFile = node.attrs.file
    if (rawFile && node.lowerTag !== 'dependency' && node.lowerTag !== 'conditional') {
      const resolvedFile = rawFile
        .replace(/%ModDir%/gi, baseDir)
        .replaceAll('\\', '/')
      const normalized = resolve(resolvedFile).toLowerCase()
      contentTypeMap.set(normalized, node.tagName)
    }
  }

  for (const root of roots) {
    walk(root)
  }
}

function inferContentTypeFromPath(relPath: string, rootTag: string | null): string | null {
  const lower = relPath.toLowerCase()
  const base = basename(lower)
  if (base === 'filelist.xml') return 'ContentPackage'
  if (base === 'modconfig.xml') return 'ModConfig'
  if (base === 'plugininfo.xml') return 'PluginInfo'
  if (lower.includes('/texts/') || lower.includes('/text/')) return 'Text'
  if (lower.includes('/items/')) return 'Item'
  if (lower.includes('/afflictions/')) return 'Afflictions'
  if (lower.includes('/characters/')) {
    if (lower.includes('/animations/')) return 'Animation'
    if (lower.includes('/ragdolls/')) return 'Ragdoll'
    return 'Character'
  }
  if (lower.includes('/jobs')) return 'Jobs'
  if (lower.includes('/talents/')) return 'Talents'
  if (lower.includes('/missions')) return 'Missions'
  if (lower.includes('/events/')) return 'RandomEvents'
  if (rootTag && PLURAL_WRAPPER_TAGS.has(rootTag.toLowerCase()) && rootTag.toLowerCase() !== 'override') {
    return rootTag
  }
  return rootTag
}

function determineIdentifier(node: XmlNode, category: string, fileStem: string): string {
  if (node.attrs.identifier?.trim()) return node.attrs.identifier.trim()
  if (category.toLowerCase() === 'character' || category.toLowerCase() === 'charactervariant') {
    if (node.attrs.speciesname?.trim()) return node.attrs.speciesname.trim()
  }
  if (node.attrs.speciesname?.trim()) return node.attrs.speciesname.trim()
  if (node.attrs.jobidentifier?.trim()) return node.attrs.jobidentifier.trim()
  if (node.attrs.id?.trim()) return node.attrs.id.trim()
  if (node.attrs.name?.trim()) return node.attrs.name.trim()
  if (node.attrs.language?.trim()) return node.attrs.language.trim()
  return `${fileStem}:${node.tagName}`
}

function splitTagsAttr(raw: string | undefined): string[] {
  if (!raw) return []
  return raw
    .split(',')
    .map(t => t.trim())
    .filter(Boolean)
}

interface XmlDefRow {
  repo: RepoName
  category: string
  contentType: string | null
  identifier: string
  name: string | null
  displayName: string | null
  variantOf: string | null
  isOverride: number
  tagsJson: string
  tagsText: string
  filePath: string
  startLine: number
  endLine: number
  rawXml: string
  summary: string | null
  referencedHooksJson: string
}

function extractDefsFromFile(
  fullPath: string,
  repo: RepoName,
  repoRoot: string,
  contentTypeMap: Map<string, string>,
): XmlDefRow[] {
  let source: string
  try {
    source = stripBom(readFileSync(fullPath, 'utf8'))
  } catch (err) {
    console.warn(`[index-xml-defs] Skipping unreadable XML ${fullPath}: ${String(err)}`)
    return []
  }

  let parsed: { roots: XmlNode[]; lineStarts: number[] }
  try {
    parsed = parseXmlTree(source)
  } catch (err) {
    console.warn(`[index-xml-defs] Failed to parse XML ${fullPath}: ${String(err)}`)
    return []
  }

  const relPath = toPosixRelative(repoRoot, fullPath)
  const fileStem = basename(fullPath, '.xml')
  const mappedContentType = contentTypeMap.get(resolve(fullPath).toLowerCase()) ?? null
  const primaryRoot = parsed.roots[0] ?? null
  const contentType = mappedContentType ?? inferContentTypeFromPath(relPath, primaryRoot?.tagName ?? null)

  const rows: XmlDefRow[] = []

  const emitLocalizationEntries = (root: XmlNode, isOverride: boolean): void => {
    const language = root.attrs.language?.trim() || fileStem
    for (const child of root.children) {
      if (child.lowerTag === 'override') {
        emitLocalizationEntries({ ...child, attrs: { ...root.attrs, ...child.attrs } }, true)
        continue
      }
      if (SKIP_CHILD_TAGS.has(child.lowerTag)) continue

      const value = getInnerText(source, child)
      const tags = [language]
      const rawXml = truncateRawXml(source.slice(child.startOffset, child.endOffset))
      rows.push({
        repo,
        category: 'Text',
        contentType: contentType ?? 'Text',
        identifier: child.tagName,
        name: language,
        displayName: value || null,
        variantOf: null,
        isOverride: isOverride ? 1 : 0,
        tagsJson: JSON.stringify(tags),
        tagsText: tags.join(' '),
        filePath: relPath,
        startLine: child.startLine,
        endLine: child.endLine,
        rawXml,
        summary: value ? value.slice(0, 240) : null,
        referencedHooksJson: '[]',
      })
    }
  }

  const visitNode = (node: XmlNode, isOverride: boolean, depth: number): void => {
    if (SKIP_CHILD_TAGS.has(node.lowerTag)) return

    if (node.lowerTag === 'override') {
      for (const child of node.children) {
        visitNode(child, true, depth + 1)
      }
      return
    }

    // Localization Text XML (`<infotexts language="English">`)
    if (
      (node.lowerTag === 'infotexts' || (contentType?.toLowerCase() === 'text' && node.attrs.language)) &&
      node.children.length > 0
    ) {
      emitLocalizationEntries(node, isOverride)
      return
    }

    // Unwrap plural wrapper containers (e.g. `<Items>`, `<Afflictions>`, `<Missions>`, `<Prefabs>`).
    if (PLURAL_WRAPPER_TAGS.has(node.lowerTag) && node.children.length > 0) {
      for (const child of node.children) {
        visitNode(child, isOverride, depth + 1)
      }
      return
    }

    const category = node.tagName
    const identifier = determineIdentifier(node, category, fileStem)
    const name = node.attrs.name?.trim() || node.attrs.speciesname?.trim() || null
    const displayName = node.attrs.displayname?.trim() || null
    const variantOf = node.attrs.variantof?.trim() || node.attrs.inherit?.trim() || null

    const hookSet = new Set<string>()
    collectReferencedHooks(node, false, hookSet)
    const referencedHooks = Array.from(hookSet)

    const tagSet = new Set<string>(splitTagsAttr(node.attrs.tags))
    if (node.attrs.category?.trim()) tagSet.add(node.attrs.category.trim())
    const childTagSet = new Set<string>()
    collectChildTags(node, childTagSet)
    for (const ct of childTagSet) {
      tagSet.add(ct)
    }
    const tags = Array.from(tagSet)
    const tagsText = Array.from(new Set([...tags, ...referencedHooks])).join(' ')

    const summary =
      node.attrs.description?.trim() ||
      node.attrs.desc?.trim() ||
      (variantOf ? `${category} variant of ${variantOf}` : null) ||
      (tags.length > 0 ? `${category} [${tags.slice(0, 8).join(', ')}]` : null)

    const rawXml = truncateRawXml(source.slice(node.startOffset, node.endOffset))

    rows.push({
      repo,
      category,
      contentType,
      identifier,
      name,
      displayName,
      variantOf,
      isOverride: isOverride ? 1 : 0,
      tagsJson: JSON.stringify(tags),
      tagsText,
      filePath: relPath,
      startLine: node.startLine,
      endLine: node.endLine,
      rawXml,
      summary: summary ? summary.slice(0, 300) : null,
      referencedHooksJson: JSON.stringify(referencedHooks),
    })
  }

  for (const root of parsed.roots) {
    visitNode(root, false, 0)
  }

  return rows
}

interface XmlSourceBatch {
  repo: RepoName
  repoRoot: string
  files: string[]
}

function addIfFile(list: string[], filePath: string): void {
  if (!existsSync(filePath)) return
  try {
    if (statSync(filePath).isFile()) {
      list.push(filePath)
    }
  } catch {
    // Ignore stat errors.
  }
}

export async function indexXmlDefs(
  db: DatabaseSync,
  config: BaroSageConfig,
): Promise<IndexXmlDefsResult> {
  const batches: XmlSourceBatch[] = []
  const contentTypeMap = new Map<string, string>()

  // 1. Barotrauma repository XML files (LocalMods, Data, hintmanager.xml, ModLists, DLC filelist.xml)
  if (existsSync(config.barotraumaRepoDir)) {
    const btFiles: string[] = []
    const localModsDir = join(config.barotraumaRepoDir, 'Barotrauma', 'BarotraumaShared', 'LocalMods')
    if (existsSync(localModsDir)) {
      btFiles.push(...collectXmlFiles(localModsDir))
    }
    const dataDir = join(config.barotraumaRepoDir, 'Barotrauma', 'BarotraumaShared', 'Data')
    if (existsSync(dataDir)) {
      btFiles.push(...collectXmlFiles(dataDir))
    }
    const modListsDir = join(config.barotraumaRepoDir, 'Barotrauma', 'BarotraumaShared', 'ModLists')
    if (existsSync(modListsDir)) {
      btFiles.push(...collectXmlFiles(modListsDir))
    }
    addIfFile(btFiles, join(config.barotraumaRepoDir, 'Barotrauma', 'BarotraumaShared', 'hintmanager.xml'))
    addIfFile(btFiles, join(config.barotraumaRepoDir, 'DLC', 'Home & Harbor', 'SharedSource', 'filelist.xml'))

    for (const f of btFiles) {
      if (basename(f).toLowerCase() === 'filelist.xml') {
        parseFilelistContentTypes(f, contentTypeMap)
      }
    }

    batches.push({
      repo: 'barotrauma',
      repoRoot: config.barotraumaRepoDir,
      files: Array.from(new Set(btFiles)).sort((a, b) => a.localeCompare(b)),
    })
  } else {
    console.warn(`[index-xml-defs] Warning: Barotrauma repo not found at ${config.barotraumaRepoDir}`)
  }

  // 2. LuaCsForBarotraumaPlugin XML files (ContentPackageBuilder/**)
  if (existsSync(config.luacsRepoDir)) {
    const builderDir = join(config.luacsRepoDir, 'ContentPackageBuilder')
    if (existsSync(builderDir)) {
      const luaCsFiles = collectXmlFiles(builderDir)
      for (const f of luaCsFiles) {
        if (basename(f).toLowerCase() === 'filelist.xml') {
          parseFilelistContentTypes(f, contentTypeMap)
        }
      }
      batches.push({
        repo: 'luacs',
        repoRoot: config.luacsRepoDir,
        files: luaCsFiles,
      })
    }
  } else {
    console.warn(`[index-xml-defs] Warning: LuaCs repo not found at ${config.luacsRepoDir}`)
  }

  // 2b. BaseBaroPlugin template XML files (ContentPackageBuilder/**)
  if (existsSync(config.baseBaroPluginRepoDir)) {
    const baseBuilderDir = join(config.baseBaroPluginRepoDir, 'ContentPackageBuilder')
    if (existsSync(baseBuilderDir)) {
      const baseFiles = collectXmlFiles(baseBuilderDir)
      for (const f of baseFiles) {
        if (basename(f).toLowerCase() === 'filelist.xml') {
          parseFilelistContentTypes(f, contentTypeMap)
        }
      }
      batches.push({
        repo: 'basebaroplugin',
        repoRoot: config.baseBaroPluginRepoDir,
        files: baseFiles,
      })
    }
  } else {
    console.warn(`[index-xml-defs] Warning: BaseBaroPlugin repo not found at ${config.baseBaroPluginRepoDir}`)
  }

  // 3. Optional user-supplied Barotrauma vanilla Content/ directory
  let contentConfigured = false
  if (config.barotraumaContentDir && existsSync(config.barotraumaContentDir)) {
    contentConfigured = true
    const contentFiles = collectXmlFiles(config.barotraumaContentDir)
    const parentFilelist = join(dirname(config.barotraumaContentDir), 'filelist.xml')
    if (existsSync(parentFilelist)) {
      parseFilelistContentTypes(parentFilelist, contentTypeMap)
    }
    for (const f of contentFiles) {
      if (basename(f).toLowerCase() === 'filelist.xml') {
        parseFilelistContentTypes(f, contentTypeMap)
      }
    }
    batches.push({
      repo: 'content',
      repoRoot: config.barotraumaContentDir,
      files: contentFiles,
    })
  }

  const insertDef = db.prepare(`
    INSERT INTO xml_defs (
      repo, category, contentType, identifier, name, displayName, variantOf,
      isOverride, tagsJson, tagsText, filePath, startLine, endLine, rawXml,
      summary, referencedHooksJson
    ) VALUES (
      $repo, $category, $contentType, $identifier, $name, $displayName, $variantOf,
      $isOverride, $tagsJson, $tagsText, $filePath, $startLine, $endLine, $rawXml,
      $summary, $referencedHooksJson
    )
  `)

  let xmlDefs = 0
  withTransaction(db, () => {
    for (const batch of batches) {
      for (const fullPath of batch.files) {
        const rows = extractDefsFromFile(fullPath, batch.repo, batch.repoRoot, contentTypeMap)
        for (const row of rows) {
          insertDef.run({
            $repo: row.repo,
            $category: row.category,
            $contentType: row.contentType,
            $identifier: row.identifier,
            $name: row.name,
            $displayName: row.displayName,
            $variantOf: row.variantOf,
            $isOverride: row.isOverride,
            $tagsJson: row.tagsJson,
            $tagsText: row.tagsText,
            $filePath: row.filePath,
            $startLine: row.startLine,
            $endLine: row.endLine,
            $rawXml: row.rawXml,
            $summary: row.summary,
            $referencedHooksJson: row.referencedHooksJson,
          })
          xmlDefs += 1
        }
      }
    }
  })

  return {
    xmlDefs,
    contentConfigured,
  }
}
