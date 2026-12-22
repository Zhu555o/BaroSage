/**
 * Shared entity & manifest types for BaroSage.
 * All line numbers (`startLine`, `endLine`, `line`) are 1-based inclusive.
 */

export type RepoName = 'barotrauma' | 'luacs' | 'baromoddoc' | 'basebaroplugin' | 'content'

export type Realm = 'shared' | 'client' | 'server'

export type SandboxRootName =
  | 'barotrauma'
  | 'luacs'
  | 'baromoddoc'
  | 'basebaroplugin'
  | 'content'
  | 'docs'

export type CSharpProjectSide =
  | 'shared'
  | 'client'
  | 'server'
  | 'dlc-shared'
  | 'dlc-client'
  | 'dlc-server'
  | 'corelib'
  | 'plugin-toolbox'
  | 'BasePluginShared'
  | 'BasePluginClient'
  | 'BasePluginServer'
  | 'BasePluginToolbox'
  | 'other'

export type CSharpSymbolKind =
  | 'class'
  | 'struct'
  | 'interface'
  | 'enum'
  | 'record'
  | 'record struct'
  | 'record class'
  | 'delegate'

export type CSharpMemberKind =
  | 'method'
  | 'constructor'
  | 'property'
  | 'field'
  | 'event'
  | 'enum-value'
  | 'operator'
  | 'indexer'

export interface CSharpMemberRecord {
  name: string
  kind: CSharpMemberKind
  signature: string
  startLine: number
  endLine: number
  realm: Realm
  modifiers: string[]
  docSummary: string | null
  isStatic: boolean
}

export interface CSharpSymbolRecord {
  repo: RepoName
  project: string
  side: CSharpProjectSide
  realm: Realm
  namespace: string | null
  typeName: string
  fullName: string
  kind: CSharpSymbolKind
  filePath: string
  startLine: number
  endLine: number
  isPartial: boolean
  baseTypes: string[]
  attributes: string[]
  docSummary: string | null
  members: CSharpMemberRecord[]
}

export interface XmlSerializePropRecord {
  repo: RepoName
  ownerType: string
  ownerFullName: string | null
  memberName: string
  memberType: string | null
  xmlName: string | null
  defaultValue: string | null
  isSaveable: boolean
  description: string | null
  filePath: string
  line: number
  realm: Realm
}

export interface XmlDefRecord {
  repo: RepoName
  category: string
  contentType: string | null
  identifier: string
  name: string | null
  displayName: string | null
  variantOf: string | null
  isOverride: boolean
  tags: string[]
  filePath: string
  startLine: number
  endLine: number
  rawXml: string
  summary: string | null
  referencedHooks: string[]
}

export type LuaHookSourceKind =
  | 'alias'
  | 'harmony-event'
  | 'lua-patch'
  | 'direct-call'
  | 'xml-hook'

export interface LuaHookRecord {
  luaName: string
  eventInterface: string | null
  eventMethod: string | null
  targetType: string | null
  targetMethod: string | null
  realm: Realm
  returnBehavior: string | null
  signature: string | null
  docSummary: string | null
  sourceKind: LuaHookSourceKind
  filePath: string
  line: number
}

export type LuaGlobalKind =
  | 'global'
  | 'table'
  | 'static-type'
  | 'enum'
  | 'extension'
  | 'function'
  | 'alias'
  | 'descriptor'
  | 'restriction'

export interface LuaGlobalRecord {
  name: string
  kind: LuaGlobalKind
  targetCsType: string | null
  realm: Realm
  isRestricted: boolean
  description: string | null
  filePath: string
  line: number
}

export type HarmonyPatchType =
  | 'Prefix'
  | 'Postfix'
  | 'Transpiler'
  | 'Finalizer'
  | 'ReversePatch'
  | 'Manual'
  | 'TargetMethod'
  | 'Unknown'

export interface HarmonyPatchRecord {
  targetType: string
  targetMethod: string | null
  patchType: HarmonyPatchType
  patchClass: string
  patchMethod: string
  realm: Realm
  emitsHook: string | null
  filePath: string
  line: number
}

export interface ConsoleCommandRecord {
  repo: RepoName
  name: string
  realm: Realm
  usage: string | null
  help: string | null
  filePath: string
  line: number
}

export interface SourceRepoManifest {
  name: RepoName
  path: string
  exists: boolean
  remoteUrl: string | null
  branch: string | null
  commit: string | null
  commitDate: string | null
  commitSubject: string | null
  gameVersion: string | null
  modVersion: string | null
  fileCount?: number
}

export interface SourcesManifest {
  schemaVersion: number
  generatedAt: string
  repos: Record<RepoName, SourceRepoManifest>
}

export interface ModDocRecord {
  id?: number
  repo: 'baromoddoc'
  docPath: string
  title: string
  category: string
  headingsText: string
  linksJson: string
  summary: string
  content: string
}

export interface IndexStats {
  generatedAt: string
  csharpSymbols: number
  xmlSerializeProps: number
  xmlDefs: number
  luaHooks: number
  luaGlobals: number
  harmonyPatches: number
  consoleCommands: number
  modDocs: number
}

export interface ToolParameterEntry {
  name: string
  type: string
  required: boolean
  default?: string
  description: string
}

export interface ToolCatalogEntry {
  name: string
  title?: string
  description: string
  category: string
  parameters?: readonly ToolParameterEntry[]
}
