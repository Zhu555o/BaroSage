import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import type { BaroSageConfig } from '../config.ts'
import { withTransaction } from '../db/schema.ts'
import type {
  ConsoleCommandRecord,
  HarmonyPatchRecord,
  HarmonyPatchType,
  LuaGlobalKind,
  LuaGlobalRecord,
  LuaHookRecord,
  Realm,
} from '../types.ts'
import {
  extractCSharpTypes,
  extractLeadingDocComment,
  findBlockEndLine,
  tokenizeCSharpLines,
  type CSharpLineInfo,
} from '../utils/csharp-lexer.ts'

export interface IndexLuaCsResult {
  luaHooks: number
  luaGlobals: number
  harmonyPatches: number
  luacsCommands: number
}

interface ParsedEventInterface {
  name: string
  realm: Realm
  line: number
  filePath: string
  docSummary: string | null
  eventMethod: string | null
  returnType: string | null
  signature: string | null
  returnBehavior: string | null
  hasLuaWrapper: boolean
}

const SKIP_DIRS = new Set(['.git', 'bin', 'obj', 'node_modules'])

function toPosix(p: string): string {
  return p.replaceAll('\\', '/')
}

function walkFiles(rootDir: string, exts: readonly string[]): string[] {
  if (!existsSync(rootDir)) return []
  const results: string[] = []
  const stack = [rootDir]
  const extSet = new Set(exts.map(e => e.toLowerCase()))

  while (stack.length > 0) {
    const current = stack.pop()!
    let entries
    try {
      entries = readdirSync(current, { withFileTypes: true })
    } catch {
      continue
    }
    for (const entry of entries) {
      if (SKIP_DIRS.has(entry.name)) continue
      const fullPath = join(current, entry.name)
      if (entry.isDirectory()) {
        // Skip uninitialized or vendored moonsharp VM source
        if (toPosix(fullPath).toLowerCase().endsWith('/libraries/moonsharp')) continue
        stack.push(fullPath)
      } else {
        const lower = entry.name.toLowerCase()
        const dot = lower.lastIndexOf('.')
        if (dot >= 0 && extSet.has(lower.slice(dot))) {
          results.push(fullPath)
        }
      }
    }
  }

  return results.sort()
}

function inferDefaultRealm(relPath: string): Realm {
  const norm = toPosix(relPath)
  if (norm.startsWith('ClientProject/')) return 'client'
  if (norm.startsWith('ServerProject/')) return 'server'
  return 'shared'
}

function stripXmlTags(input: string): string {
  return input
    .replace(/<see\s+cref="([^"]+)"\s*\/>/gi, '$1')
    .replace(/<paramref\s+name="([^"]+)"\s*\/>/gi, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function extractLeadingReturnsDoc(lines: CSharpLineInfo[], declLine: number): string | null {
  const docLines: string[] = []
  let idx = declLine - 2
  while (idx >= 0) {
    const trimmed = lines[idx].text.trim()
    if (trimmed === '' || trimmed.startsWith('[') || lines[idx].directive !== null) {
      idx -= 1
      continue
    }
    break
  }
  while (idx >= 0) {
    const trimmed = lines[idx].text.trim()
    if (trimmed.startsWith('///')) {
      docLines.unshift(trimmed.slice(3).trim())
      idx -= 1
      continue
    }
    break
  }
  if (docLines.length === 0) return null
  const joined = docLines.join('\n')
  const match = joined.match(/<returns>([\s\S]*?)<\/returns>/i)
  if (!match) return null
  const cleaned = stripXmlTags(match[1])
  return cleaned.length > 0 ? cleaned : null
}

function inferReturnBehavior(returnType: string | null, docReturns: string | null): string | null {
  if (docReturns) return docReturns
  if (!returnType) return null
  const t = returnType.trim()
  if (t === 'void') return 'No return value.'
  if (t === 'bool?' || t === 'bool') return 'Return true/false to override or cancel default behavior (nil keeps default).'
  if (t === 'float?' || t === 'double?') return 'Return a number to override the computed value (nil keeps default).'
  if (t.endsWith('?')) return `Return ${t.slice(0, -1)} to replace the default result (nil keeps default).`
  return `Returns ${t}.`
}

function unescapeCSharpString(raw: string): string {
  return raw
    .replace(/\\"/g, '"')
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\\\/g, '\\')
}

function readBalanced(text: string, startIdx: number, openCh: string, closeCh: string): { content: string; endIdx: number } {
  let depth = 0
  let inString: string | null = null
  for (let i = startIdx; i < text.length; i++) {
    const ch = text[i]
    const prev = text[i - 1]
    if (inString) {
      if (ch === inString && prev !== '\\') {
        inString = null
      }
      continue
    }
    if (ch === '"' || ch === "'") {
      inString = ch
      continue
    }
    if (ch === openCh) {
      depth += 1
    } else if (ch === closeCh) {
      depth -= 1
      if (depth === 0) {
        return { content: text.slice(startIdx + 1, i), endIdx: i }
      }
    }
  }
  return { content: text.slice(startIdx + 1), endIdx: text.length - 1 }
}

function splitTopLevelArgs(argsStr: string): string[] {
  const args: string[] = []
  let parenDepth = 0
  let braceDepth = 0
  let bracketDepth = 0
  let angleDepth = 0
  let inString: string | null = null
  let current = ''

  for (let i = 0; i < argsStr.length; i++) {
    const ch = argsStr[i]
    const prev = argsStr[i - 1]
    if (inString) {
      current += ch
      if (ch === inString && prev !== '\\') inString = null
      continue
    }
    if (ch === '"' || ch === "'") {
      inString = ch
      current += ch
      continue
    }
    if (ch === '(') parenDepth += 1
    else if (ch === ')') parenDepth = Math.max(0, parenDepth - 1)
    else if (ch === '{') braceDepth += 1
    else if (ch === '}') braceDepth = Math.max(0, braceDepth - 1)
    else if (ch === '[') bracketDepth += 1
    else if (ch === ']') bracketDepth = Math.max(0, bracketDepth - 1)
    else if (ch === '<') angleDepth += 1
    else if (ch === '>') angleDepth = Math.max(0, angleDepth - 1)

    if (ch === ',' && parenDepth === 0 && braceDepth === 0 && bracketDepth === 0 && angleDepth === 0) {
      args.push(current.trim())
      current = ''
    } else {
      current += ch
    }
  }
  if (current.trim().length > 0) {
    args.push(current.trim())
  }
  return args
}

function lineNumberAtOffset(source: string, offset: number): number {
  let line = 1
  for (let i = 0; i < offset && i < source.length; i++) {
    if (source.charCodeAt(i) === 10) line += 1
  }
  return line
}

function parseTargetMethodExpr(expr: string): string | null {
  const trimmed = expr.trim()
  const nameofMatch = trimmed.match(/nameof\s*\(\s*(?:[A-Za-z0-9_.]+\.)?([A-Za-z0-9_]+)\s*\)/)
  if (nameofMatch) return nameofMatch[1]
  if (/MethodType\.Constructor/.test(trimmed)) return '.ctor'
  if (/MethodType\.StaticConstructor/.test(trimmed)) return '.cctor'
  const strMatch = trimmed.match(/^"([^"]+)"$/)
  if (strMatch) return strMatch[1]
  return null
}

function parseHarmonyPatchArgs(argsContent: string): { targetType: string | null; targetMethod: string | null } {
  const parts = splitTopLevelArgs(argsContent)
  let targetType: string | null = null
  let targetMethod: string | null = null

  if (parts.length >= 1) {
    const typeofMatch = parts[0].match(/typeof\s*\(\s*([^)]+)\s*\)/)
    if (typeofMatch) {
      targetType = typeofMatch[1].trim()
    } else {
      const strMatch = parts[0].match(/^"([^"]+)"$/)
      if (strMatch) targetType = strMatch[1]
    }
  }

  if (parts.length >= 2) {
    targetMethod = parseTargetMethodExpr(parts[1])
  }

  return { targetType, targetMethod }
}

function parseEventsFile(luacsDir: string): Map<string, ParsedEventInterface> {
  const map = new Map<string, ParsedEventInterface>()
  const relPath = 'SharedProject/SharedSource/LuaCs/IEvents.cs'
  const fullPath = join(luacsDir, relPath)
  if (!existsSync(fullPath)) return map

  const source = readFileSync(fullPath, 'utf8')
  const lines = tokenizeCSharpLines(source, 'shared')
  const types = extractCSharpTypes(source, 'shared')

  for (const t of types) {
    if (t.kind !== 'interface') continue
    if (!t.typeName.startsWith('IEvent')) continue
    // Skip base IEvent / IEvent<out T>
    if (t.typeName === 'IEvent') continue

    const startIdx = Math.max(0, t.startLine - 1)
    const endIdx = Math.min(lines.length, t.endLine)
    let eventMethod: string | null = null
    let returnType: string | null = null
    let signature: string | null = null
    let docReturns: string | null = null
    let hasLuaWrapper = false

    for (let i = startIdx; i < endIdx; i++) {
      const line = lines[i]
      if (line.directive !== null) continue
      if (/\bclass\s+LuaWrapper\b/.test(line.codeOnly)) {
        hasLuaWrapper = true
      }
      if (eventMethod === null && line.braceDepthBefore === lines[startIdx].braceDepthBefore + 1) {
        const m = line.codeOnly.match(
          /^\s*(?:public\s+)?([A-Za-z0-9_<>,.\s[\]?]+?)\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)\s*;/,
        )
        if (m && m[2] !== 'GetLuaRunner' && !m[2].startsWith('IEvent')) {
          returnType = m[1].trim()
          eventMethod = m[2].trim()
          const params = m[3].replace(/\s+/g, ' ').trim()
          signature = `${returnType} ${eventMethod}(${params})`
          docReturns = extractLeadingReturnsDoc(lines, line.lineNumber)
        }
      }
    }

    map.set(t.typeName, {
      name: t.typeName,
      realm: t.realm,
      line: t.startLine,
      filePath: relPath,
      docSummary: t.docSummary,
      eventMethod,
      returnType,
      signature,
      returnBehavior: inferReturnBehavior(returnType, docReturns),
      hasLuaWrapper,
    })
  }

  return map
}

function collectEmittedHooksFromText(bodyText: string): string[] {
  const hooks = new Set<string>()
  const pubRe = /PublishEvent\s*<\s*(IEvent[A-Za-z0-9_]+)\s*>/g
  let m: RegExpExecArray | null
  while ((m = pubRe.exec(bodyText)) !== null) {
    hooks.add(m[1])
  }

  // _eventService.Call("literal", ...) or _eventService.Call<T>("literal", ...)
  const callRe = /_eventService\.Call(?:<[^>]+>)?\s*\(\s*("([^"]+)"(?:\s*\+\s*[^,)]+)?)/g
  while ((m = callRe.exec(bodyText)) !== null) {
    const expr = m[1]
    const base = m[2]
    if (expr.includes('+')) {
      if (base === 'signalReceived.') hooks.add('signalReceived.<itemId>')
      else if (base === 'statusEffect.apply.') hooks.add('statusEffect.apply.<itemId|speciesName>')
      else hooks.add(`${base}*`)
    } else {
      hooks.add(base)
    }
  }

  return [...hooks]
}

function detectPatchType(attrText: string): HarmonyPatchType {
  if (/\bHarmonyPrefix\b/.test(attrText)) return 'Prefix'
  if (/\bHarmonyPostfix\b/.test(attrText)) return 'Postfix'
  if (/\bHarmonyTranspiler\b/.test(attrText)) return 'Transpiler'
  if (/\bHarmonyFinalizer\b/.test(attrText)) return 'Finalizer'
  if (/\bHarmonyReversePatch\b/.test(attrText)) return 'ReversePatch'
  return 'Unknown'
}

function parseHarmonyPatchesInRepo(
  repoDir: string,
  csFiles: string[],
): {
  patches: HarmonyPatchRecord[]
  eventToHarmony: Map<string, HarmonyPatchRecord[]>
} {
  const patches: HarmonyPatchRecord[] = []
  const eventToHarmony = new Map<string, HarmonyPatchRecord[]>()

  function linkEvent(key: string, rec: HarmonyPatchRecord): void {
    const list = eventToHarmony.get(key)
    if (list) list.push(rec)
    else eventToHarmony.set(key, [rec])
  }

  for (const fullPath of csFiles) {
    const relPath = toPosix(relative(repoDir, fullPath))
    const defaultRealm = inferDefaultRealm(relPath)
    const source = readFileSync(fullPath, 'utf8')
    if (!source.includes('HarmonyPatch') && !source.includes('harmony.Patch(') && !source.includes('HookService.RegisterHook')) {
      continue
    }

    const lines = tokenizeCSharpLines(source, defaultRealm)
    const types = extractCSharpTypes(source, defaultRealm)
    const rawLines = source.split(/\r?\n/)

    // Precompute method bodies in the file for transpiler helper resolution
    const helperHooks = new Map<string, string[]>()
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].codeOnly.match(
        /^\s*(?:public|private|protected|internal)\s+static\s+[A-Za-z0-9_<>,.\s[\]?]+\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(/,
      )
      if (!m) continue
      const endLine = findBlockEndLine(lines, lines[i].lineNumber)
      const body = rawLines.slice(i, endLine).join('\n')
      const hooks = collectEmittedHooksFromText(body)
      if (hooks.length > 0) {
        helperHooks.set(m[1], hooks)
      }
    }

    // Also link Plugin.HookService.RegisterHook<Delegate>(HandlerMethod)
    const registerHookRe = /HookService\.RegisterHook\s*<\s*([A-Za-z0-9_]+)\s*>\s*\(\s*([A-Za-z0-9_]+)\s*\)/g
    let rhMatch: RegExpExecArray | null
    while ((rhMatch = registerHookRe.exec(source)) !== null) {
      const delegateName = rhMatch[1]
      const handlerName = rhMatch[2]
      const lineNo = lineNumberAtOffset(source, rhMatch.index)
      const hooks = helperHooks.get(handlerName) ?? []
      const rec: HarmonyPatchRecord = {
        targetType: 'Plugin.HookService',
        targetMethod: delegateName,
        patchType: 'Manual',
        patchClass: enclosingClassName(types, lineNo),
        patchMethod: handlerName,
        realm: lines[lineNo - 1]?.realm ?? defaultRealm,
        emitsHook: hooks.length > 0 ? hooks.join(', ') : null,
        filePath: relPath,
        line: lineNo,
      }
      for (const h of hooks) linkEvent(h, rec)
    }

    // 1. Attribute-based [HarmonyPatch(...)]
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      if (line.directive !== null) continue
      const code = line.codeOnly
      const hpIdx = code.indexOf('[HarmonyPatch(')
      if (hpIdx < 0) continue

      // Assemble raw attribute text spanning multiple lines until closing `]`
      let attrBuf = rawLines[i].slice(hpIdx)
      let j = i
      while (!isAttributeClosed(attrBuf) && j + 1 < rawLines.length) {
        j += 1
        attrBuf += ' ' + rawLines[j].trim()
      }

      const openParen = attrBuf.indexOf('(')
      if (openParen < 0) continue
      const { content: argsContent } = readBalanced(attrBuf, openParen, '(', ')')
      const { targetType, targetMethod } = parseHarmonyPatchArgs(argsContent)
      if (!targetType) continue

      let patchType = detectPatchType(attrBuf)
      // Look ahead to the method declaration line (and any separate [HarmonyPrefix]/etc. lines)
      let methodLineIdx = j + 1
      let extraAttrs = ''
      while (methodLineIdx < lines.length) {
        const nextLine = lines[methodLineIdx]
        if (nextLine.directive !== null || nextLine.text.trim() === '') {
          methodLineIdx += 1
          continue
        }
        if (nextLine.text.trim().startsWith('[')) {
          extraAttrs += ' ' + nextLine.text.trim()
          methodLineIdx += 1
          continue
        }
        break
      }

      if (patchType === 'Unknown') {
        patchType = detectPatchType(extraAttrs)
      }

      const methodLine = lines[methodLineIdx]
      let patchMethod = '<unknown>'
      let emittedHooks: string[] = []
      if (methodLine) {
        const methMatch = methodLine.codeOnly.match(
          /\b([A-Za-z_][A-Za-z0-9_]*)\s*\(/,
        )
        if (methMatch) patchMethod = methMatch[1]
        const endLine = findBlockEndLine(lines, methodLine.lineNumber)
        const body = rawLines.slice(methodLineIdx, endLine).join('\n')
        const found = new Set<string>(collectEmittedHooksFromText(body))
        // Follow transpiler helper references in same file
        if (patchType === 'Transpiler') {
          for (const [helperName, hList] of helperHooks) {
            if (body.includes(`nameof(${helperName})`) || body.includes(`"${helperName}"`)) {
              for (const h of hList) found.add(h)
            }
          }
        }
        emittedHooks = [...found]
      }

      const rec: HarmonyPatchRecord = {
        targetType,
        targetMethod,
        patchType,
        patchClass: enclosingClassName(types, line.lineNumber),
        patchMethod,
        realm: line.realm,
        emitsHook: emittedHooks.length > 0 ? emittedHooks.join(', ') : null,
        filePath: relPath,
        line: line.lineNumber,
      }
      patches.push(rec)
      for (const h of emittedHooks) linkEvent(h, rec)

      i = j
    }

    // 2. Nested TargetMethod() patch classes (e.g. Patch_StartGame_End, Patch_CreateAIHusk)
    for (const t of types) {
      if (t.kind !== 'class') continue
      if (!t.attributes.some(a => a.includes('[HarmonyPatch]'))) continue

      // Match only TargetMethod() belonging directly to THIS class (not nested classes inside it).
      const classBraceDepth = lines[t.startLine - 1].braceDepthBefore
      let tmLineIdx = -1
      for (let i = t.startLine - 1; i < Math.min(lines.length, t.endLine); i++) {
        const line = lines[i]
        if (line.directive !== null) continue
        if (line.braceDepthBefore === classBraceDepth + 1 && /\bMethodBase\s+TargetMethod\s*\(/.test(line.codeOnly)) {
          tmLineIdx = i
          break
        }
      }
      if (tmLineIdx < 0) continue

      const tmEndLine = findBlockEndLine(lines, lines[tmLineIdx].lineNumber)
      const tmBody = rawLines.slice(tmLineIdx, tmEndLine).join('\n')
      const tmMatch = tmBody.match(
        /AccessTools\.Method\s*\(\s*typeof\s*\(\s*([^)]+)\s*\)\s*,\s*(nameof\s*\([^)]+\)|"[^"]+")/,
      )
      if (!tmMatch) continue
      const targetType = tmMatch[1].trim()
      const targetMethod = parseTargetMethodExpr(tmMatch[2])

      const classBody = rawLines.slice(t.startLine - 1, t.endLine).join('\n')
      let patchType: HarmonyPatchType = 'TargetMethod'
      if (/\[HarmonyPostfix\]/.test(classBody)) patchType = 'Postfix'
      else if (/\[HarmonyPrefix\]/.test(classBody)) patchType = 'Prefix'
      else if (/\[HarmonyTranspiler\]/.test(classBody)) patchType = 'Transpiler'
      else if (/\[HarmonyFinalizer\]/.test(classBody)) patchType = 'Finalizer'

      const emittedHooks = collectEmittedHooksFromText(classBody)
      const rec: HarmonyPatchRecord = {
        targetType,
        targetMethod,
        patchType,
        patchClass: t.fullName,
        patchMethod: 'TargetMethod',
        realm: t.realm,
        emitsHook: emittedHooks.length > 0 ? emittedHooks.join(', ') : null,
        filePath: relPath,
        line: t.startLine,
      }
      patches.push(rec)
      for (const h of emittedHooks) linkEvent(h, rec)
    }

    // 3. Manual harmony.Patch(AccessTools.Method(...), prefix/postfix: new HarmonyMethod(...))
    const manualRe = /harmony\.Patch\s*\(\s*AccessTools\.Method\s*\(\s*typeof\s*\(\s*([^)]+)\s*\)\s*,\s*(nameof\s*\([^)]+\)|"[^"]+")[^;]*;/g
    let mm: RegExpExecArray | null
    while ((mm = manualRe.exec(source)) !== null) {
      const targetType = mm[1].trim()
      const targetMethod = parseTargetMethodExpr(mm[2])
      const callText = mm[0]
      const lineNo = lineNumberAtOffset(source, mm.index)
      const lineObj = lines[lineNo - 1]
      if (!lineObj || lineObj.codeOnly.trim() === '') continue

      const handlerMatch = callText.match(/(?:prefix|postfix|transpiler|finalizer)\s*:\s*new\s+HarmonyMethod\s*\([^,]+,\s*(?:nameof\s*\(\s*([^)]+)\s*\)|"([^"]+)")/i)
      const patchMethod = handlerMatch ? (handlerMatch[1] ?? handlerMatch[2] ?? 'Manual') : 'Manual'
      const patchClass = enclosingClassName(types, lineNo)

      patches.push({
        targetType,
        targetMethod,
        patchType: 'Manual',
        patchClass,
        patchMethod,
        realm: lineObj.realm,
        emitsHook: null,
        filePath: relPath,
        line: lineNo,
      })
    }
  }

  return { patches, eventToHarmony }
}

function isAttributeClosed(text: string): boolean {
  let bracketDepth = 0
  let parenDepth = 0
  let inString = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    const prev = text[i - 1]
    if (inString) {
      if (ch === '"' && prev !== '\\') inString = false
      continue
    }
    if (ch === '"') {
      inString = true
      continue
    }
    if (ch === '(') parenDepth += 1
    else if (ch === ')') parenDepth = Math.max(0, parenDepth - 1)
    else if (ch === '[') bracketDepth += 1
    else if (ch === ']') {
      bracketDepth -= 1
      if (bracketDepth === 0 && parenDepth === 0) {
        // Check if followed by comma + another attribute or just done
        return true
      }
    }
  }
  return false
}

function enclosingClassName(types: ReturnType<typeof extractCSharpTypes>, lineNo: number): string {
  let best = '<global>'
  let bestSpan = Number.POSITIVE_INFINITY
  for (const t of types) {
    if (t.startLine <= lineNo && lineNo <= t.endLine) {
      const span = t.endLine - t.startLine
      if (span < bestSpan) {
        bestSpan = span
        best = t.fullName
      }
    }
  }
  return best
}

function parseLuaHooks(
  luacsDir: string,
  eventsMap: Map<string, ParsedEventInterface>,
  eventToHarmony: Map<string, HarmonyPatchRecord[]>,
  csFiles: string[],
): { hooks: LuaHookRecord[]; eventToPrimaryAlias: Map<string, string> } {
  const hooks: LuaHookRecord[] = []
  const registeredEventInterfaces = new Set<string>()
  const eventToPrimaryAlias = new Map<string, string>()

  // 1. RegisterLuaEventAlias<IEvent...>("luaName", nameof(...))
  const scriptMgmtRel = 'SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs'
  const scriptMgmtPath = join(luacsDir, scriptMgmtRel)
  if (existsSync(scriptMgmtPath)) {
    const source = readFileSync(scriptMgmtPath, 'utf8')
    const lines = tokenizeCSharpLines(source, 'shared')
    for (const line of lines) {
      if (line.directive !== null) continue
      const m = line.text.match(
        /RegisterLuaEventAlias\s*<\s*(IEvent[A-Za-z0-9_]+)\s*>\s*\(\s*"([^"]+)"\s*,\s*nameof\s*\(\s*([^)]+)\s*\)\s*\)/,
      )
      if (!m) continue
      const ifaceName = m[1]
      const luaName = m[2]
      const nameofTarget = m[3]
      const ev = eventsMap.get(ifaceName)
      const harmonyTargets = eventToHarmony.get(ifaceName) ?? []
      const primaryHarmony = harmonyTargets[0] ?? null

      registeredEventInterfaces.add(ifaceName)
      if (!eventToPrimaryAlias.has(ifaceName)) {
        eventToPrimaryAlias.set(ifaceName, luaName)
      }

      const isCompat = /Compatibility/i.test(lines[Math.max(0, line.lineNumber - 3)]?.text ?? '') ||
        /Compatibility/i.test(lines[Math.max(0, line.lineNumber - 2)]?.text ?? '') ||
        (!luaName.includes('.') && (luaName === 'characterCreated' || luaName === 'characterDeath' || luaName === 'clientConnected' || luaName === 'clientDisconnected'))

      const docParts: string[] = []
      if (ev?.docSummary) docParts.push(ev.docSummary)
      if (isCompat) docParts.push('[Compatibility alias]')
      if (harmonyTargets.length > 1) {
        const uniqueTargets = [...new Set(harmonyTargets.map(h => `${h.targetType}.${h.targetMethod ?? ''}`))]
        docParts.push(`Patched at: ${uniqueTargets.join(', ')}`)
      }

      hooks.push({
        luaName,
        eventInterface: ifaceName,
        eventMethod: ev?.eventMethod ?? nameofTarget.split('.').pop() ?? null,
        targetType: primaryHarmony?.targetType ?? null,
        targetMethod: primaryHarmony?.targetMethod ?? null,
        realm: line.realm !== 'shared' ? line.realm : (ev?.realm ?? 'shared'),
        returnBehavior: ev?.returnBehavior ?? null,
        signature: ev?.signature ?? null,
        docSummary: docParts.length > 0 ? docParts.join(' ') : null,
        sourceKind: 'alias',
        filePath: scriptMgmtRel,
        line: line.lineNumber,
      })
    }
  }

  // 2. Unregistered IEvent* interfaces from IEvents.cs
  for (const ev of eventsMap.values()) {
    if (registeredEventInterfaces.has(ev.name)) continue
    const harmonyTargets = eventToHarmony.get(ev.name) ?? []
    const primaryHarmony = harmonyTargets[0] ?? null
    const note = ev.hasLuaWrapper
      ? '[No Lua alias registered yet; usable via Events table]'
      : '[C# plugin/runtime event]'
    hooks.push({
      luaName: ev.name,
      eventInterface: ev.name,
      eventMethod: ev.eventMethod,
      targetType: primaryHarmony?.targetType ?? null,
      targetMethod: primaryHarmony?.targetMethod ?? null,
      realm: ev.realm,
      returnBehavior: ev.returnBehavior,
      signature: ev.signature,
      docSummary: ev.docSummary ? `${ev.docSummary} ${note}` : note,
      sourceKind: 'harmony-event',
      filePath: ev.filePath,
      line: ev.line,
    })
  }

  // 3. DefaultHook.lua shims (Hook.Patch -> Hook.Call)
  const defaultHookRel = 'ContentPackageBuilder/Lua/DefaultHook.lua'
  const defaultHookPath = join(luacsDir, defaultHookRel)
  if (existsSync(defaultHookPath)) {
    const source = readFileSync(defaultHookPath, 'utf8')
    const patchRe = /Hook\.Patch\s*\(\s*"([^"]+)"\s*,\s*"([^"]+)"[\s\S]*?Hook\.Call\s*\(\s*"([^"]+)"\s*,([^)]*)\)[\s\S]*?Hook\.HookMethodType\.(Before|After)\s*\)/g
    let m: RegExpExecArray | null
    while ((m = patchRe.exec(source)) !== null) {
      const targetType = m[1]
      const targetMethod = m[2]
      const luaName = m[3]
      const rawArgs = m[4].replace(/\s+/g, ' ').trim()
      const hookTiming = m[5]
      const lineNo = lineNumberAtOffset(source, m.index)

      hooks.push({
        luaName,
        eventInterface: null,
        eventMethod: null,
        targetType,
        targetMethod,
        realm: 'shared',
        returnBehavior: 'Return true to set p.PreventExecution = true and cancel the patched method.',
        signature: `(${rawArgs})`,
        docSummary: `DefaultHook.lua ${hookTiming} shim patching ${targetType}.${targetMethod}.`,
        sourceKind: 'lua-patch',
        filePath: defaultHookRel,
        line: lineNo,
      })
    }
  }

  // 4. Direct _eventService.Call(...) / EventService.Call(...) literals across C#
  const seenDirect = new Set<string>()
  for (const fullPath of csFiles) {
    const relPath = toPosix(relative(luacsDir, fullPath))
    const defaultRealm = inferDefaultRealm(relPath)
    const source = readFileSync(fullPath, 'utf8')
    if (!source.includes('.Call(') && !source.includes('.Call<')) continue
    const lines = tokenizeCSharpLines(source, defaultRealm)
    for (const line of lines) {
      if (line.directive !== null) continue
      const callRe = /(?:_eventService|EventService)\.Call(?:<[^>]+>)?\s*\(\s*("([^"]+)"(?:\s*\+\s*[^,)]+)?)/g
      let m: RegExpExecArray | null
      while ((m = callRe.exec(line.text)) !== null) {
        const expr = m[1]
        const base = m[2]
        let hookName = base
        let doc = 'Direct EventService.Call invocation.'
        let targetType: string | null = null
        let targetMethod: string | null = null

        if (expr.includes('+')) {
          if (base === 'signalReceived.') {
            hookName = 'signalReceived.<itemId>'
            targetType = 'Barotrauma.Items.Components.Connection'
            targetMethod = 'SendSignal'
            doc = 'Per-item signal hook fired for each receiving wire/circuit box connection.'
          } else if (base === 'statusEffect.apply.') {
            hookName = 'statusEffect.apply.<itemId|speciesName>'
            targetType = 'Barotrauma.StatusEffect'
            targetMethod = 'Apply'
            doc = 'Per-item or per-species hook fired before StatusEffect.Apply; return true to cancel.'
          } else {
            hookName = `${base}*`
          }
        } else if (base === 'loaded') {
          doc = 'Fired once after all autorun Lua scripts have executed.'
        } else if (base === 'stop') {
          doc = 'Fired when LuaCs exits RunState.Running (reload or unload).'
        } else if (base === 'client.packages') {
          doc = 'Server hook receiving (client, packages) when a client reports enabled LuaCs mods via _luastart.'
        }

        const key = `${hookName}:${line.realm}:${relPath}`
        if (seenDirect.has(key)) continue
        seenDirect.add(key)

        hooks.push({
          luaName: hookName,
          eventInterface: null,
          eventMethod: null,
          targetType,
          targetMethod,
          realm: line.realm,
          returnBehavior: base === 'statusEffect.apply.'
            ? 'Return true to cancel StatusEffect.Apply.'
            : null,
          signature: null,
          docSummary: doc,
          sourceKind: 'direct-call',
          filePath: relPath,
          line: line.lineNumber,
        })
      }
    }
  }

  // 5. StatusEffectService.cs XML <hook> / <luahook> bridge
  const statusEffectRel = 'SharedProject/SharedSource/LuaCs/_Services/StatusEffectService.cs'
  const statusEffectPath = join(luacsDir, statusEffectRel)
  if (existsSync(statusEffectPath)) {
    const source = readFileSync(statusEffectPath, 'utf8')
    const lines = tokenizeCSharpLines(source, 'shared')
    const callLine = lines.find(l => l.text.includes('_eventService.Call(_hookIdentifier'))
    hooks.push({
      luaName: '<hook name="..."/> | <luahook name="..."/>',
      eventInterface: null,
      eventMethod: 'Apply',
      targetType: 'Barotrauma.StatusEffect',
      targetMethod: 'Apply',
      realm: 'shared',
      returnBehavior: 'No return value (fires EventService.Call for the XML name attribute).',
      signature: '(statusEffect, deltaTime, entity, targets, worldPosition, xElement)',
      docSummary: 'XML-to-Lua bridge: <hook name="..."/> or <luahook name="..."/> elements inside Barotrauma <StatusEffect> blocks invoke this Lua hook.',
      sourceKind: 'xml-hook',
      filePath: statusEffectRel,
      line: callLine?.lineNumber ?? 23,
    })
  }

  return { hooks, eventToPrimaryAlias }
}

function parseLuaLibFile(
  luacsDir: string,
  relPath: string,
  realm: Realm,
  out: LuaGlobalRecord[],
): void {
  const fullPath = join(luacsDir, relPath)
  if (!existsSync(fullPath)) return
  const source = readFileSync(fullPath, 'utf8')
  const rawLines = source.split(/\r?\n/)

  let currentSubTable: { luaPrefix: string; csPrefix: string | null } | null = null

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i]
    const trimmed = line.trim()
    const lineNo = i + 1
    if (!trimmed || trimmed.startsWith('--')) continue

    // Track `defaultLib["GUI"] = {` / `local sounds = {`
    const subTableStart = trimmed.match(/^(?:defaultLib\["([^"]+)"\]|local\s+([A-Za-z_][A-Za-z0-9_]*))\s*=\s*\{\s*$/)
    if (subTableStart) {
      const name = subTableStart[1] ?? subTableStart[2]
      if (name === 'GUI') {
        currentSubTable = { luaPrefix: 'GUI.', csPrefix: null }
        out.push({
          name: 'GUI',
          kind: 'table',
          targetCsType: 'Barotrauma.GUI',
          realm,
          isRestricted: false,
          description: 'Client GUI types and helpers (__index falls back to Barotrauma.GUI).',
          filePath: relPath,
          line: lineNo,
        })
      } else if (name === 'sounds') {
        currentSubTable = { luaPrefix: 'Sounds.', csPrefix: null }
        out.push({
          name: 'Sounds',
          kind: 'table',
          targetCsType: null,
          realm,
          isRestricted: false,
          description: 'Client audio filter types table.',
          filePath: relPath,
          line: lineNo,
        })
      } else {
        // Let specialized handlers below handle `componentsToReference`, `localizedStrings`, etc.
        // Do not swallow them here.
        currentSubTable = null
      }
      if (currentSubTable) continue
    }

    if (currentSubTable && trimmed === '}') {
      currentSubTable = null
      continue
    }

    // Sub-table entry: `Button = CreateStatic("Barotrauma.GUIButton", true),`
    if (currentSubTable) {
      const entry = trimmed.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(CreateStatic|CreateEnum)\s*\(\s*"([^"]+)"/)
      if (entry) {
        const isEnum = entry[2] === 'CreateEnum'
        out.push({
          name: `${currentSubTable.luaPrefix}${entry[1]}`,
          kind: isEnum ? 'enum' : 'static-type',
          targetCsType: entry[3],
          realm,
          isRestricted: false,
          description: isEnum ? `Enum table mapped from ${entry[3]}.` : `Static UserData binding for ${entry[3]}.`,
          filePath: relPath,
          line: lineNo,
        })
      }
      continue
    }

    // `sounds.LowpassFilter = CreateStatic("...")`
    const soundsAssign = trimmed.match(/^sounds\.([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(CreateStatic|CreateEnum)\s*\(\s*"([^"]+)"/)
    if (soundsAssign) {
      out.push({
        name: `Sounds.${soundsAssign[1]}`,
        kind: soundsAssign[2] === 'CreateEnum' ? 'enum' : 'static-type',
        targetCsType: soundsAssign[3],
        realm,
        isRestricted: false,
        description: `Audio filter binding for ${soundsAssign[3]}.`,
        filePath: relPath,
        line: lineNo,
      })
      continue
    }

    // `defaultLib["Item"] = CreateStatic("Barotrauma.Item", true)` or CreateEnum(...)
    const directAssign = trimmed.match(/^defaultLib\["([^"]+)"\]\s*=\s*(CreateStatic|CreateEnum)\s*\(\s*"([^"]+)"/)
    if (directAssign) {
      const luaName = directAssign[1]
      const isEnum = directAssign[2] === 'CreateEnum'
      const csType = directAssign[3]
      out.push({
        name: luaName,
        kind: isEnum ? 'enum' : 'static-type',
        targetCsType: csType,
        realm,
        isRestricted: false,
        description: isEnum ? `Enum table mapped from ${csType}.` : `Static UserData binding for ${csType}.`,
        filePath: relPath,
        line: lineNo,
      })
      continue
    }

    // `local componentsToReference = { ... }`
    const compMatch = line.match(/local\s+componentsToReference\s*=\s*\{([\s\S]*?)(?:\}|$)/)
    if (compMatch) {
      out.push({
        name: 'Components',
        kind: 'table',
        targetCsType: 'Barotrauma.Items.Components.ItemComponent',
        realm,
        isRestricted: false,
        description: 'Lookup table of Barotrauma ItemComponent static UserData bindings.',
        filePath: relPath,
        line: lineNo,
      })
      let buf = compMatch[1]
      let j = i
      while (!line.includes('}') && j + 1 < rawLines.length && !rawLines[j].includes('}')) {
        j += 1
        buf += ' ' + rawLines[j]
      }
      const seenComp = new Set<string>()
      const strRe = /"([^"]+)"/g
      let sm: RegExpExecArray | null
      while ((sm = strRe.exec(buf)) !== null) {
        const comp = sm[1]
        if (seenComp.has(comp)) continue
        seenComp.add(comp)
        out.push({
          name: `Components.${comp}`,
          kind: 'static-type',
          targetCsType: `Barotrauma.Items.Components.${comp}`,
          realm,
          isRestricted: false,
          description: `ItemComponent static binding for Barotrauma.Items.Components.${comp}.`,
          filePath: relPath,
          line: lineNo,
        })
      }
      continue
    }

    // `local localizedStrings = { ... }`
    const locMatch = line.match(/local\s+localizedStrings\s*=\s*\{/)
    if (locMatch) {
      let buf = line.slice(line.indexOf('{') + 1)
      let j = i
      while (!buf.includes('}') && j + 1 < rawLines.length) {
        j += 1
        buf += ' ' + rawLines[j]
      }
      const body = buf.slice(0, buf.indexOf('}') >= 0 ? buf.indexOf('}') : undefined)
      const strRe = /"([^"]+)"/g
      let sm: RegExpExecArray | null
      while ((sm = strRe.exec(body)) !== null) {
        const cls = sm[1]
        out.push({
          name: cls,
          kind: 'static-type',
          targetCsType: `Barotrauma.${cls}`,
          realm,
          isRestricted: false,
          description: `LocalizedString binding for Barotrauma.${cls}.`,
          filePath: relPath,
          line: lineNo,
        })
      }
    }
  }
}

function parseLuaUtilityFiles(luacsDir: string, out: LuaGlobalRecord[]): void {
  // LuaSetup.lua alias: Descriptors = LuaUserData
  const setupRel = 'ContentPackageBuilder/Lua/LuaSetup.lua'
  const setupPath = join(luacsDir, setupRel)
  if (existsSync(setupPath)) {
    const lines = readFileSync(setupPath, 'utf8').split(/\r?\n/)
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*LuaUserData\b/)
      if (m) {
        out.push({
          name: m[1],
          kind: 'alias',
          targetCsType: 'Barotrauma.LuaCs.ISafeLuaUserDataService',
          realm: 'shared',
          isRestricted: false,
          description: 'Backward-compatibility alias for LuaUserData.',
          filePath: setupRel,
          line: i + 1,
        })
      }
    }
  }

  // CompatibilityLib.lua
  const compatRel = 'ContentPackageBuilder/Lua/CompatibilityLib.lua'
  const compatPath = join(luacsDir, compatRel)
  if (existsSync(compatPath)) {
    const lines = readFileSync(compatPath, 'utf8').split(/\r?\n/)
    for (let i = 0; i < lines.length; i++) {
      const trimmed = lines[i].trim()
      if (trimmed.startsWith('--')) continue
      const vec = trimmed.match(/^compatibilityLib\.(CreateVector[234])\s*=\s*(Vector[234]\.__new)/)
      if (vec) {
        out.push({
          name: vec[1],
          kind: 'alias',
          targetCsType: `Microsoft.Xna.Framework.${vec[2].split('.')[0]}`,
          realm: 'shared',
          isRestricted: false,
          description: `Compatibility constructor alias for ${vec[2]}.`,
          filePath: compatRel,
          line: i + 1,
        })
        continue
      }
      const tbl = trimmed.match(/^compatibilityLib\["([^"]+)"\]\s*=/)
      if (tbl) {
        out.push({
          name: tbl[1],
          kind: 'table',
          targetCsType: null,
          realm: 'shared',
          isRestricted: false,
          description: `Compatibility helper table (${tbl[1]}).`,
          filePath: compatRel,
          line: i + 1,
        })
        continue
      }
      const fn = trimmed.match(/^(luaRandom|luaPlayer)\.([A-Za-z_][A-Za-z0-9_]*)\s*=\s*function/)
      if (fn) {
        const prefix = fn[1] === 'luaRandom' ? 'Random' : 'Player'
        out.push({
          name: `${prefix}.${fn[2]}`,
          kind: 'function',
          targetCsType: null,
          realm: 'shared',
          isRestricted: false,
          description: `Compatibility wrapper function ${prefix}.${fn[2]}.`,
          filePath: compatRel,
          line: i + 1,
        })
      }
    }
  }

  // Utils/{Math,String,Util,SteamApi}.lua
  const utilsFiles = [
    'ContentPackageBuilder/Lua/DefaultLib/Utils/Math.lua',
    'ContentPackageBuilder/Lua/DefaultLib/Utils/String.lua',
    'ContentPackageBuilder/Lua/DefaultLib/Utils/Util.lua',
    'ContentPackageBuilder/Lua/DefaultLib/Utils/SteamApi.lua',
  ]
  for (const relPath of utilsFiles) {
    const fullPath = join(luacsDir, relPath)
    if (!existsSync(fullPath)) continue
    const source = readFileSync(fullPath, 'utf8')
    const lines = source.split(/\r?\n/)
    const disabled = lines[0]?.trim() === 'if true then return end'

    if (disabled) {
      out.push({
        name: 'SteamApi',
        kind: 'table',
        targetCsType: 'Barotrauma.LuaCsSteam',
        realm: 'shared',
        isRestricted: false,
        description: 'Disabled stub in LuaCs (file begins with `if true then return end`).',
        filePath: relPath,
        line: 1,
      })
      continue
    }

    for (let i = 0; i < lines.length; i++) {
      const trimmed = lines[i].trim()
      if (trimmed.startsWith('--')) continue
      const tblMatch = trimmed.match(/^(Util)\s*=\s*\{\s*\}/)
      if (tblMatch) {
        out.push({
          name: tblMatch[1],
          kind: 'table',
          targetCsType: null,
          realm: 'shared',
          isRestricted: false,
          description: 'Built-in LuaCs utility table.',
          filePath: relPath,
          line: i + 1,
        })
        continue
      }
      const fnMatch = trimmed.match(/^(math|string|Util)\.([A-Za-z_][A-Za-z0-9_]*)\s*=\s*function\s*\(([^)]*)\)/)
      if (fnMatch) {
        out.push({
          name: `${fnMatch[1]}.${fnMatch[2]}`,
          kind: 'function',
          targetCsType: null,
          realm: 'shared',
          isRestricted: false,
          description: `Lua helper ${fnMatch[1]}.${fnMatch[2]}(${fnMatch[3].trim()}).`,
          filePath: relPath,
          line: i + 1,
        })
      }
    }
  }
}

function parseSetupEnvironmentGlobals(luacsDir: string, out: LuaGlobalRecord[]): void {
  const relPath = 'SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs'
  const fullPath = join(luacsDir, relPath)
  if (!existsSync(fullPath)) return

  const source = readFileSync(fullPath, 'utf8')
  const lines = tokenizeCSharpLines(source, 'shared')

  const knownGlobalTypes: Record<string, { kind: LuaGlobalKind; csType: string | null; desc: string }> = {
    Game: { kind: 'global', csType: 'Barotrauma.LuaCs.LuaGame', desc: 'Main game state, commands, spawn, and round helper singleton.' },
    Hook: { kind: 'global', csType: 'Barotrauma.LuaCs.EventService', desc: 'Event subscription (`Hook.Add`/`Remove`/`Call`) and Harmony patcher (`Hook.Patch`/`RemovePatch`, `Hook.HookMethodType`).' },
    Timer: { kind: 'global', csType: 'Barotrauma.LuaCsTimer', desc: 'Delayed and next-frame callback scheduler (`Wait`, `NextFrame`, `Clear`, `GetTime`).' },
    File: { kind: 'static-type', csType: 'Barotrauma.LuaCsFile', desc: 'Sandboxed file I/O helper (Save/LocalMods/WorkshopMods).' },
    ConfigService: { kind: 'global', csType: 'Barotrauma.LuaCs.ILuaConfigService', desc: 'Mod configuration read/write service.' },
    Networking: { kind: 'global', csType: 'Barotrauma.LuaCs.INetworkingService', desc: 'Custom multiplayer networking (`Start`, `Receive`, `Send`) and HTTP helpers.' },
    Logger: { kind: 'global', csType: 'Barotrauma.LuaCs.ILoggerService', desc: 'Structured logger service.' },
    LuaUserData: { kind: 'global', csType: 'Barotrauma.LuaCs.ISafeLuaUserDataService', desc: 'Type registration and reflection bridge (SafeLuaUserDataService when sandboxed, LuaUserDataService when DisableLuaSandbox=true).' },
    Events: { kind: 'table', csType: 'Barotrauma.LuaCs.Events.IEvent', desc: 'Table mapping every non-generic IEvent interface name to its static UserData.' },
    SettingControl: { kind: 'static-type', csType: 'Barotrauma.LuaCs.ISettingControl', desc: 'Client settings UI control factory.' },
    SERVER: { kind: 'global', csType: 'System.Boolean', desc: 'True on DedicatedServer/Server build, false on Client.' },
    CLIENT: { kind: 'global', csType: 'System.Boolean', desc: 'True on Client build, false on Server.' },
    CSActive: { kind: 'global', csType: 'System.Boolean', desc: 'True when Lua sandbox is disabled / C# access is active.' },
    ExecutionNumber: { kind: 'global', csType: 'System.Int32', desc: 'Legacy execution counter global (initialized to 0).' },
    dofile: { kind: 'function', csType: null, desc: 'Executes a Lua file if permitted by LuaCsFile.CanReadFromPath.' },
    loadfile: { kind: 'function', csType: null, desc: 'Loads a Lua file chunk if permitted by LuaCsFile.CanReadFromPath.' },
    require: { kind: 'function', csType: 'Barotrauma.LuaCs.LuaRequire', desc: 'Loads and caches a Lua module from package module paths.' },
    dostring: { kind: 'function', csType: null, desc: 'Executes a Lua source string.' },
    load: { kind: 'function', csType: null, desc: 'Compiles a Lua source string into a function.' },
    setmodulepaths: { kind: 'function', csType: null, desc: 'Overrides LuaScriptLoader module search paths.' },
    printerror: { kind: 'function', csType: null, desc: 'Logs an error message via ILoggerService.' },
    trygetpackage: { kind: 'function', csType: 'Barotrauma.ContentPackage', desc: 'Tries to look up a loaded ContentPackage by name.' },
  }

  const seen = new Set<string>()
  for (const line of lines) {
    if (line.directive !== null) continue
    const m = line.text.match(/_script\.Globals\["([^"]+)"\]\s*=/)
    if (!m) continue
    const name = m[1]
    if (seen.has(name)) continue
    seen.add(name)
    const meta = knownGlobalTypes[name]
    out.push({
      name,
      kind: meta?.kind ?? 'global',
      targetCsType: meta?.csType ?? null,
      realm: line.realm,
      isRestricted: false,
      description: meta?.desc ?? `Global exposed in LuaScriptManagementService.SetupEnvironment().`,
      filePath: relPath,
      line: line.lineNumber,
    })
  }

  // Also record Hook.HookMethodType enum exposed on Hook descriptor
  const hookMtLine = lines.find(l => l.text.includes('AddDynValue("HookMethodType"'))
  if (hookMtLine) {
    out.push({
      name: 'Hook.HookMethodType',
      kind: 'enum',
      targetCsType: 'Barotrauma.LuaCs.Compatibility.ILuaCsHook+HookMethodType',
      realm: 'shared',
      isRestricted: false,
      description: 'Enum with values Before and After for Hook.Patch / Hook.RemovePatch.',
      filePath: relPath,
      line: hookMtLine.lineNumber,
    })
  }

  // Settings generic base tables exposed in SetupEnvironment
  const settingsLine = lines.find(l => l.text.includes('Type[] settingBaseTypes'))
  if (settingsLine) {
    for (const base of ['ISettingBase', 'ISettingRangeBase', 'ISettingList']) {
      out.push({
        name: base.slice(1), // SettingBase, SettingRangeBase, SettingList
        kind: 'table',
        targetCsType: `Barotrauma.LuaCs.Data.${base}\`1`,
        realm: 'shared',
        isRestricted: false,
        description: `Generic settings interface statics keyed by primitive CLR type name (e.g. ${base.slice(1)}.Boolean).`,
        filePath: relPath,
        line: settingsLine.lineNumber,
      })
    }
  }
}

function parseRegistrarAndSandbox(luacsDir: string, out: LuaGlobalRecord[]): void {
  // DefaultLuaRegistrar.cs: extensions, custom descriptors, field unlocks, restrictions
  const regRel = 'SharedProject/SharedSource/LuaCs/_Services/_Lua/DefaultLuaRegistrar.cs'
  const regPath = join(luacsDir, regRel)
  if (existsSync(regPath)) {
    const source = readFileSync(regPath, 'utf8')
    const lines = tokenizeCSharpLines(source, 'shared')

    const varToType: Record<string, string> = {
      itemPrefabDescriptor: 'Barotrauma.ItemPrefab',
      clientDescriptor: 'Barotrauma.Networking.Client',
      textBoxDescriptor: 'Barotrauma.GUITextBox',
      netLobbyScreenDescriptor: 'Barotrauma.NetLobbyScreen',
      toolBox: 'Barotrauma.ToolBox',
    }

    for (const line of lines) {
      if (line.directive !== null) continue

      const extStr = line.text.match(/RegisterExtensionType\s*\(\s*"([^"]+)"\s*\)/)
      if (extStr) {
        out.push({
          name: extStr[1],
          kind: 'extension',
          targetCsType: extStr[1],
          realm: line.realm,
          isRestricted: false,
          description: `MoonSharp extension methods class registered for Lua.`,
          filePath: regRel,
          line: line.lineNumber,
        })
        continue
      }

      const extTypeof = line.text.match(/RegisterExtensionType\s*\(\s*typeof\s*\(\s*([^)]+)\s*\)\.FullName\s*\)/)
      if (extTypeof) {
        out.push({
          name: extTypeof[1].trim(),
          kind: 'extension',
          targetCsType: `Barotrauma.LuaCs.${extTypeof[1].trim()}`,
          realm: line.realm,
          isRestricted: false,
          description: `LuaCs extension methods class registered for Lua.`,
          filePath: regRel,
          line: line.lineNumber,
        })
        continue
      }

      const addMem = line.text.match(/([A-Za-z0-9_]+)\.AddMember\s*\(\s*"([^"]+)"/)
      if (addMem && varToType[addMem[1]]) {
        out.push({
          name: `${varToType[addMem[1]].split('.').pop()}.${addMem[2]}`,
          kind: 'descriptor',
          targetCsType: varToType[addMem[1]],
          realm: line.realm,
          isRestricted: false,
          description: `Custom MoonSharp member descriptor added on ${varToType[addMem[1]]}.`,
          filePath: regRel,
          line: line.lineNumber,
        })
        continue
      }

      const makeField = line.text.match(/MakeFieldAccessible\s*\([^"]*"([^"]+)"\s*\)\s*,\s*"([^"]+)"/)
      if (makeField) {
        out.push({
          name: `${makeField[1].split('.').pop()}.${makeField[2]}`,
          kind: 'descriptor',
          targetCsType: makeField[1],
          realm: line.realm,
          isRestricted: false,
          description: `Non-public field made accessible to Lua on ${makeField[1]}.`,
          filePath: regRel,
          line: line.lineNumber,
        })
        continue
      }

      const removeMem = line.text.match(/RemoveMember\s*\(\s*([A-Za-z0-9_]+)\s*,\s*"([^"]+)"\s*\)/)
      if (removeMem && varToType[removeMem[1]]) {
        out.push({
          name: `${varToType[removeMem[1]].split('.').pop()}.${removeMem[2]}`,
          kind: 'restriction',
          targetCsType: varToType[removeMem[1]],
          realm: line.realm,
          isRestricted: true,
          description: `Member removed from Lua descriptor for security.`,
          filePath: regRel,
          line: line.lineNumber,
        })
      }
    }

    // Parse ApplyRestrictions() array entries for XML / ContentPackageManager / ContentPackage
    const applyStart = source.indexOf('private void ApplyRestrictions()')
    if (applyStart >= 0) {
      const applyEnd = source.indexOf('\n    public DefaultLuaRegistrar', applyStart)
      const block = source.slice(applyStart, applyEnd >= 0 ? applyEnd : applyStart + 2500)
      const baseLine = lineNumberAtOffset(source, applyStart)
      const tupleRe = /\("([^"]+)"\s*,\s*new\[\]\s*\{([^}]+)\}\)/g
      let m: RegExpExecArray | null
      while ((m = tupleRe.exec(block)) !== null) {
        const typeName = m[1]
        const members = [...m[2].matchAll(/"([^"]+)"/g)].map(x => x[1])
        out.push({
          name: typeName,
          kind: 'restriction',
          targetCsType: typeName,
          realm: 'shared',
          isRestricted: true,
          description: `Restricted members removed from Lua: ${members.join(', ')}.`,
          filePath: regRel,
          line: baseLine,
        })
      }
      for (const xmlType of ['System.Xml.Linq.XDocument', 'System.Xml.Linq.XElement']) {
        out.push({
          name: xmlType,
          kind: 'restriction',
          targetCsType: xmlType,
          realm: 'shared',
          isRestricted: true,
          description: 'Restricted members removed from Lua: Load, Save.',
          filePath: regRel,
          line: baseLine,
        })
      }
      for (const pkgType of ['Barotrauma.ContentPackage', 'Barotrauma.CorePackage', 'Barotrauma.RegularPackage']) {
        out.push({
          name: pkgType,
          kind: 'restriction',
          targetCsType: pkgType,
          realm: 'shared',
          isRestricted: true,
          description: 'Restricted members removed from Lua: TryRenameLocal, TryDeleteLocal, TryCreateLocalFromWorkshop.',
          filePath: regRel,
          line: baseLine,
        })
      }
    }
  }

  // SafeLuaUserDataService.cs sandbox rules
  const safeRel = 'SharedProject/SharedSource/LuaCs/_Services/_Lua/SafeLuaUserDataService.cs'
  const safePath = join(luacsDir, safeRel)
  if (existsSync(safePath)) {
    const source = readFileSync(safePath, 'utf8')
    const lines = source.split(/\r?\n/)
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/typeName\.StartsWith\("([^"]+)"/)
      if (!m) continue
      const prefix = m[1]
      const lookahead = lines.slice(i, Math.min(lines.length, i + 6)).join(' ')
      const isDenied = /return\s+false/.test(lookahead)
      if (!isDenied) continue
      // Only include from CanBeRegistered block
      if (i > 135) continue
      out.push({
        name: `SandboxDeny:${prefix}`,
        kind: 'restriction',
        targetCsType: `${prefix}*`,
        realm: 'shared',
        isRestricted: true,
        description: `Blocked by SafeLuaUserDataService when Lua sandbox is enabled.`,
        filePath: safeRel,
        line: i + 1,
      })
    }
  }

  // LuaPatcherService.cs prohibitedHooks
  const patcherRel = 'SharedProject/SharedSource/LuaCs/_Services/_Lua/LuaPatcherService.cs'
  const patcherPath = join(luacsDir, patcherRel)
  if (existsSync(patcherPath)) {
    const source = readFileSync(patcherPath, 'utf8')
    const match = source.match(/prohibitedHooks\s*=\s*\{([\s\S]*?)\};/)
    if (match) {
      const lineNo = lineNumberAtOffset(source, match.index ?? 0)
      const prefixes = [...match[1].matchAll(/"([^"]+)"/g)].map(x => x[1])
      for (const prefix of prefixes) {
        out.push({
          name: `HookPatchDeny:${prefix}`,
          kind: 'restriction',
          targetCsType: `${prefix}*`,
          realm: 'shared',
          isRestricted: true,
          description: `Always prohibited as a Hook.Patch target in LuaPatcherService (even when sandbox is disabled).`,
          filePath: patcherRel,
          line: lineNo,
        })
      }
    }
  }
}

function parseLuaCsCommands(luacsDir: string, csFiles: string[]): ConsoleCommandRecord[] {
  const commands: ConsoleCommandRecord[] = []
  for (const fullPath of csFiles) {
    const relPath = toPosix(relative(luacsDir, fullPath))
    const defaultRealm = inferDefaultRealm(relPath)
    const source = readFileSync(fullPath, 'utf8')
    if (!source.includes('RegisterCommand(')) continue

    const lines = tokenizeCSharpLines(source, defaultRealm)
    const rawLines = source.split(/\r?\n/)

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      if (line.directive !== null) continue
      // Skip interface/method declarations and LuaGame dynamic wrappers
      if (relPath.endsWith('IConsoleCommandsService.cs') || relPath.endsWith('ConsoleCommandsService.cs') || relPath.endsWith('LuaGame.cs')) {
        continue
      }
      const m = line.text.match(/RegisterCommand\s*\(\s*"([^"]+)"\s*,/)
      if (!m) continue
      const cmdName = m[1]
      // Gather arguments possibly spanning next line
      const joined = rawLines.slice(i, Math.min(rawLines.length, i + 4)).join(' ')
      const helpMatch = joined.match(/RegisterCommand\s*\(\s*"[^"]+"\s*,\s*\$?"([^"]*)"/)
      const help = helpMatch ? unescapeCSharpString(helpMatch[1]) : null
      commands.push({
        repo: 'luacs',
        name: cmdName,
        realm: line.realm,
        usage: cmdName,
        help,
        filePath: relPath,
        line: line.lineNumber,
      })
    }
  }
  return commands
}

export async function indexLuaCs(
  db: DatabaseSync,
  config: BaroSageConfig,
): Promise<IndexLuaCsResult> {
  const luacsDir = config.luacsRepoDir
  if (!existsSync(luacsDir)) {
    console.error(`[index-luacs] Warning: LuaCs repo not found at ${luacsDir}; skipping.`)
    return { luaHooks: 0, luaGlobals: 0, harmonyPatches: 0, luacsCommands: 0 }
  }

  const csFiles = walkFiles(luacsDir, ['.cs'])
  const eventsMap = parseEventsFile(luacsDir)
  const { patches, eventToHarmony } = parseHarmonyPatchesInRepo(luacsDir, csFiles)

  // Also scan Barotrauma core/DLC/corelib in case any real [HarmonyPatch] is added upstream
  if (existsSync(config.barotraumaRepoDir)) {
    const baroSubdirs = [
      join(config.barotraumaRepoDir, 'Barotrauma', 'BarotraumaShared', 'SharedSource'),
      join(config.barotraumaRepoDir, 'Barotrauma', 'BarotraumaClient', 'ClientSource'),
      join(config.barotraumaRepoDir, 'Barotrauma', 'BarotraumaServer', 'ServerSource'),
      join(config.barotraumaRepoDir, 'DLC'),
      join(config.barotraumaRepoDir, 'Libraries', 'BarotraumaLibs', 'BarotraumaCore'),
    ]
    const baroCsFiles = baroSubdirs.flatMap(d => walkFiles(d, ['.cs']))
    const baroHarmony = parseHarmonyPatchesInRepo(config.barotraumaRepoDir, baroCsFiles)
    patches.push(...baroHarmony.patches)
  }

  const { hooks, eventToPrimaryAlias } = parseLuaHooks(luacsDir, eventsMap, eventToHarmony, csFiles)

  // Enrich emitsHook labels in harmony_patches with primary Lua alias when available
  for (const patch of patches) {
    if (!patch.emitsHook) continue
    const tokens = patch.emitsHook.split(',').map(s => s.trim()).filter(Boolean)
    const enriched = tokens.map(tok => {
      const alias = eventToPrimaryAlias.get(tok)
      return alias ? `${alias} (${tok})` : tok
    })
    patch.emitsHook = enriched.join(', ')
  }

  const globals: LuaGlobalRecord[] = []
  parseLuaLibFile(luacsDir, 'ContentPackageBuilder/Lua/DefaultLib/LibShared.lua', 'shared', globals)
  parseLuaLibFile(luacsDir, 'ContentPackageBuilder/Lua/DefaultLib/LibClient.lua', 'client', globals)
  parseLuaLibFile(luacsDir, 'ContentPackageBuilder/Lua/DefaultLib/LibServer.lua', 'server', globals)
  parseLuaUtilityFiles(luacsDir, globals)
  parseSetupEnvironmentGlobals(luacsDir, globals)
  parseRegistrarAndSandbox(luacsDir, globals)

  const commands = parseLuaCsCommands(luacsDir, csFiles)

  withTransaction(db, () => {
    const insertHook = db.prepare(`
      INSERT INTO lua_hooks (
        luaName, eventInterface, eventMethod, targetType, targetMethod,
        realm, returnBehavior, signature, docSummary, sourceKind, filePath, line
      ) VALUES (
        $luaName, $eventInterface, $eventMethod, $targetType, $targetMethod,
        $realm, $returnBehavior, $signature, $docSummary, $sourceKind, $filePath, $line
      )
    `)
    for (const h of hooks) {
      insertHook.run({
        $luaName: h.luaName,
        $eventInterface: h.eventInterface,
        $eventMethod: h.eventMethod,
        $targetType: h.targetType,
        $targetMethod: h.targetMethod,
        $realm: h.realm,
        $returnBehavior: h.returnBehavior,
        $signature: h.signature,
        $docSummary: h.docSummary,
        $sourceKind: h.sourceKind,
        $filePath: h.filePath,
        $line: h.line,
      })
    }

    const insertGlobal = db.prepare(`
      INSERT INTO lua_globals (
        name, kind, targetCsType, realm, isRestricted, description, filePath, line
      ) VALUES (
        $name, $kind, $targetCsType, $realm, $isRestricted, $description, $filePath, $line
      )
    `)
    for (const g of globals) {
      insertGlobal.run({
        $name: g.name,
        $kind: g.kind,
        $targetCsType: g.targetCsType,
        $realm: g.realm,
        $isRestricted: g.isRestricted ? 1 : 0,
        $description: g.description,
        $filePath: g.filePath,
        $line: g.line,
      })
    }

    const insertPatch = db.prepare(`
      INSERT INTO harmony_patches (
        targetType, targetMethod, patchType, patchClass, patchMethod,
        realm, emitsHook, filePath, line
      ) VALUES (
        $targetType, $targetMethod, $patchType, $patchClass, $patchMethod,
        $realm, $emitsHook, $filePath, $line
      )
    `)
    for (const p of patches) {
      insertPatch.run({
        $targetType: p.targetType,
        $targetMethod: p.targetMethod,
        $patchType: p.patchType,
        $patchClass: p.patchClass,
        $patchMethod: p.patchMethod,
        $realm: p.realm,
        $emitsHook: p.emitsHook,
        $filePath: p.filePath,
        $line: p.line,
      })
    }

    const insertCmd = db.prepare(`
      INSERT INTO console_commands (
        repo, name, realm, usage, help, filePath, line
      ) VALUES (
        $repo, $name, $realm, $usage, $help, $filePath, $line
      )
    `)
    for (const c of commands) {
      insertCmd.run({
        $repo: c.repo,
        $name: c.name,
        $realm: c.realm,
        $usage: c.usage,
        $help: c.help,
        $filePath: c.filePath,
        $line: c.line,
      })
    }
  })

  return {
    luaHooks: hooks.length,
    luaGlobals: globals.length,
    harmonyPatches: patches.length,
    luacsCommands: commands.length,
  }
}
