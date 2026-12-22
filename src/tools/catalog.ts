import type { ToolCatalogEntry } from '../types.ts'

export interface ToolParameterDoc {
  name: string
  type: string
  required: boolean
  default?: string
  description: string
}

export interface ExtendedToolCatalogEntry extends ToolCatalogEntry {
  title: string
  parameters: readonly ToolParameterDoc[]
  example?: string
}

export interface ResourceCatalogEntry {
  name: string
  uriTemplate: string
  mimeType: string
  description: string
}

export const TOOL_CATALOG: readonly ExtendedToolCatalogEntry[] = [
  {
    name: 'search_source',
    title: 'Search Source Code',
    category: 'source',
    description:
      'Regex/text search across Barotrauma, LuaCsForBarotraumaPlugin, BaroModDoc, BaseBaroPlugin, optional vanilla Content XML, and BaroSage docs using ripgrep (rg). Excludes .git and vendored Libraries/ (except BarotraumaCore) by default.',
    parameters: [
      {
        name: 'query',
        type: 'string',
        required: true,
        description: 'Ripgrep regular expression or literal search term.',
      },
      {
        name: 'repo',
        type: "'barotrauma' | 'luacs' | 'baromoddoc' | 'basebaroplugin' | 'content' | 'docs' | 'all'",
        required: false,
        default: "'all'",
        description: 'Target repository/root to search.',
      },
      {
        name: 'file_pattern',
        type: 'string',
        required: false,
        description: 'Optional ripgrep glob filter (e.g. "*.cs", "*.lua", "*.xml").',
      },
      {
        name: 'case_sensitive',
        type: 'boolean',
        required: false,
        default: 'false',
        description: 'Enable case-sensitive matching (-s) instead of case-insensitive (-i).',
      },
      {
        name: 'max_lines',
        type: 'number',
        required: false,
        default: '250',
        description: 'Maximum output lines to return (1-500). Output is also capped at 100 KB.',
      },
      {
        name: 'include_libraries',
        type: 'boolean',
        required: false,
        default: 'false',
        description: 'Include vendored Libraries/ directories (excluded by default except BarotraumaCore).',
      },
    ],
    example: '{ "query": "RegisterLuaEventAlias", "repo": "luacs", "file_pattern": "*.cs" }',
  },
  {
    name: 'read_file',
    title: 'Read File',
    category: 'source',
    description:
      'Safely read a line slice from a file inside Barotrauma, LuaCsForBarotraumaPlugin, BaroModDoc, BaseBaroPlugin, vanilla Content, or docs using MultiRootSandbox.',
    parameters: [
      {
        name: 'path',
        type: 'string',
        required: true,
        description:
          'Scoped path such as "barotrauma:Barotrauma/BarotraumaShared/SharedSource/Items/Item.cs", "luacs:SharedProject/SharedSource/Plugin.cs", "baromoddoc:docs/ItemComponents/Reactor.md", "basebaroplugin:SharedProject/SharedSource/Plugin.cs", "content:Items/Tools/tools.xml", or "docs:ARCHITECTURE.md" (or relative path when repo is set).',
      },
      {
        name: 'repo',
        type: "'barotrauma' | 'luacs' | 'baromoddoc' | 'basebaroplugin' | 'content' | 'docs'",
        required: false,
        description: 'Optional default root when path does not include a scope prefix.',
      },
      {
        name: 'start_line',
        type: 'number',
        required: false,
        default: '1',
        description: '1-based starting line number.',
      },
      {
        name: 'line_count',
        type: 'number',
        required: false,
        default: '200',
        description: 'Number of lines to read (1-2000).',
      },
    ],
    example: '{ "path": "barotrauma:Barotrauma/BarotraumaShared/SharedSource/Items/Item.cs", "start_line": 1, "line_count": 80 }',
  },
  {
    name: 'list_directory',
    title: 'List Directory',
    category: 'source',
    description:
      'List non-hidden entries inside a sandboxed repository directory (directories first, then alphabetical). Lists configured roots when path is empty.',
    parameters: [
      {
        name: 'path',
        type: 'string',
        required: false,
        default: "''",
        description: 'Scoped directory path (e.g. "barotrauma:Barotrauma/BarotraumaShared/SharedSource/Items" or "docs:"). Empty lists configured roots.',
      },
      {
        name: 'repo',
        type: "'barotrauma' | 'luacs' | 'baromoddoc' | 'basebaroplugin' | 'content' | 'docs'",
        required: false,
        description: 'Optional default root when path does not include a scope prefix.',
      },
      {
        name: 'limit',
        type: 'number',
        required: false,
        default: '100',
        description: 'Maximum entries to return (1-500).',
      },
    ],
    example: '{ "path": "luacs:SharedProject/SharedSource" }',
  },
  {
    name: 'search_csharp_symbols',
    title: 'Search C# Symbols',
    category: 'csharp',
    description:
      'Full-text search across indexed C# types (classes, structs, interfaces, enums, records, delegates) and their member names from Barotrauma and LuaCsForBarotraumaPlugin.',
    parameters: [
      {
        name: 'query',
        type: 'string',
        required: false,
        default: "''",
        description: 'Search query matching type name, full name, namespace, doc summary, base types, or member names.',
      },
      {
        name: 'repo',
        type: "'barotrauma' | 'luacs' | 'basebaroplugin' | 'all'",
        required: false,
        default: "'all'",
        description: 'Filter by source repository.',
      },
      {
        name: 'realm',
        type: "'shared' | 'client' | 'server' | 'all'",
        required: false,
        default: "'all'",
        description: 'Filter by compilation realm.',
      },
      {
        name: 'kind',
        type: 'string',
        required: false,
        description: 'Filter by symbol kind (class, struct, interface, enum, record, record struct, record class, delegate).',
      },
      {
        name: 'namespace',
        type: 'string',
        required: false,
        description: 'Filter by namespace substring/prefix (case-insensitive).',
      },
      {
        name: 'base_type',
        type: 'string',
        required: false,
        description: 'Filter by inherited base class or implemented interface name.',
      },
      {
        name: 'limit',
        type: 'number',
        required: false,
        default: '25',
        description: 'Maximum results to return (1-100).',
      },
    ],
    example: '{ "query": "Reactor", "base_type": "ItemComponent", "realm": "shared" }',
  },
  {
    name: 'read_csharp_symbol',
    title: 'Read C# Symbol',
    category: 'csharp',
    description:
      'Read all matching partial declarations of a C# type (or a specific member across partials) from disk, summarized cleanly with line ranges, and optionally append targeting Harmony patches and Lua hooks.',
    parameters: [
      {
        name: 'type_name',
        type: 'string',
        required: true,
        description: 'Short type name (e.g. "Character", "Reactor") or full name (e.g. "Barotrauma.Items.Components.Reactor").',
      },
      {
        name: 'repo',
        type: "'barotrauma' | 'luacs' | 'basebaroplugin' | 'all'",
        required: false,
        default: "'all'",
        description: 'Filter partials by repository.',
      },
      {
        name: 'realm',
        type: "'shared' | 'client' | 'server' | 'all'",
        required: false,
        default: "'all'",
        description: 'Filter partials by realm.',
      },
      {
        name: 'member_name',
        type: 'string',
        required: false,
        description: 'Optional member name (method, constructor, property, field, event, enum value) to extract instead of the whole type.',
      },
      {
        name: 'include_patches',
        type: 'boolean',
        required: false,
        default: 'true',
        description: 'Append matching LuaCs Harmony patches and Lua hooks targeting this type/member.',
      },
      {
        name: 'max_lines',
        type: 'number',
        required: false,
        default: '400',
        description: 'Maximum source lines to display across partials before summarizing bodies (1-2000).',
      },
    ],
    example: '{ "type_name": "Item", "member_name": "Use", "include_patches": true }',
  },
  {
    name: 'search_xml_defs',
    title: 'Search XML Definitions',
    category: 'xml',
    description:
      'Full-text search across indexed XML definitions (Barotrauma LocalMods/Data, LuaCs ContentPackageBuilder, and optional vanilla BAROTRAUMA_CONTENT_DIR).',
    parameters: [
      {
        name: 'query',
        type: 'string',
        required: false,
        default: "''",
        description: 'Search query matching identifier, name, display name, category, tags, or summary.',
      },
      {
        name: 'repo',
        type: "'barotrauma' | 'luacs' | 'basebaroplugin' | 'content' | 'all'",
        required: false,
        default: "'all'",
        description: 'Filter by source repository.',
      },
      {
        name: 'content_type',
        type: 'string',
        required: false,
        description: 'Filter by XML content type or category (e.g. "Item", "Affliction", "Mission", "Character").',
      },
      {
        name: 'limit',
        type: 'number',
        required: false,
        default: '25',
        description: 'Maximum results to return (1-100).',
      },
    ],
    example: '{ "query": "welding", "content_type": "Item" }',
  },
  {
    name: 'get_xml_def',
    title: 'Get XML Definition',
    category: 'xml',
    description:
      'Fetch verbatim XML definition(s) by exact identifier (case-insensitive) with file/line header, referenced hooks, and optional recursive variantof/inherit parent chain.',
    parameters: [
      {
        name: 'identifier',
        type: 'string',
        required: true,
        description: 'Exact XML identifier (or speciesname for Character definitions).',
      },
      {
        name: 'content_type',
        type: 'string',
        required: false,
        description: 'Optional content type/category filter.',
      },
      {
        name: 'repo',
        type: "'barotrauma' | 'luacs' | 'basebaroplugin' | 'content' | 'all'",
        required: false,
        default: "'all'",
        description: 'Optional repository filter.',
      },
      {
        name: 'include_parent',
        type: 'boolean',
        required: false,
        default: 'true',
        description: 'Resolve and include verbatim parent XML definitions via variantOf.',
      },
    ],
    example: '{ "identifier": "weldingtool", "include_parent": true }',
  },
  {
    name: 'search_xml_schema',
    title: 'Search XML [Serialize] Schema',
    category: 'xml',
    description:
      'Search Barotrauma C# [Serialize(...)] XML attribute schemas extracted from source code: authoritative attribute names, C# types, defaults, saveable flags, descriptions, and source locations.',
    parameters: [
      {
        name: 'query',
        type: 'string',
        required: false,
        default: "''",
        description: 'Search query matching owner type, member name, XML attribute name, or description.',
      },
      {
        name: 'type_name',
        type: 'string',
        required: false,
        description: 'Filter by owning C# type name or full name (e.g. "Reactor", "Holdable", "AfflictionPrefab").',
      },
      {
        name: 'base_category',
        type: 'string',
        required: false,
        default: "'all'",
        description: 'Filter by inferred category: ItemComponent, EventAction, Affliction, Mission, CharacterAbility, Prefab, Other, or all.',
      },
      {
        name: 'limit',
        type: 'number',
        required: false,
        default: '25',
        description: 'Maximum results to return (1-100).',
      },
    ],
    example: '{ "query": "MeltDownDelay", "type_name": "Reactor" }',
  },
  {
    name: 'search_lua_hooks',
    title: 'Search Lua Hooks',
    category: 'luacs',
    description:
      'Full-text search across indexed LuaCs hooks and events, returning hook name, realm, C# IEvent interface/method, signature, return/cancel behavior, Harmony target, and source location.',
    parameters: [
      {
        name: 'query',
        type: 'string',
        required: false,
        default: "''",
        description: 'Search query matching Lua hook name, IEvent interface/method, Harmony target type/method, or doc summary.',
      },
      {
        name: 'realm',
        type: "'shared' | 'client' | 'server' | 'all'",
        required: false,
        default: "'all'",
        description: 'Filter by execution realm.',
      },
      {
        name: 'source_kind',
        type: 'string',
        required: false,
        description: 'Filter by hook source kind (e.g. alias, harmony-event, lua-patch, direct-call, xml-hook, unregistered_event, default_hook_lua, xml_statuseffect_hook).',
      },
      {
        name: 'limit',
        type: 'number',
        required: false,
        default: '25',
        description: 'Maximum results to return (1-100).',
      },
    ],
    example: '{ "query": "item.use", "realm": "shared" }',
  },
  {
    name: 'search_lua_bindings',
    title: 'Search Lua Bindings',
    category: 'luacs',
    description:
      'Search LuaCs Lua globals (cross-linked to Barotrauma C# types), Harmony patches targeting Barotrauma methods, and Barotrauma/LuaCs console commands.',
    parameters: [
      {
        name: 'query',
        type: 'string',
        required: false,
        default: "''",
        description: 'Search query matching binding/type/patch/command name or description.',
      },
      {
        name: 'scope',
        type: "'globals' | 'patches' | 'commands' | 'all'",
        required: false,
        default: "'globals'",
        description: 'Which binding table(s) to search.',
      },
      {
        name: 'category',
        type: 'string',
        required: false,
        description: 'Optional filter: lua_globals.kind, harmony_patches.patchType, or console_commands.repo.',
      },
      {
        name: 'realm',
        type: "'shared' | 'client' | 'server' | 'all'",
        required: false,
        default: "'all'",
        description: 'Filter by execution realm.',
      },
      {
        name: 'limit',
        type: 'number',
        required: false,
        default: '25',
        description: 'Maximum results to return (1-100; applied per section when scope is "all").',
      },
    ],
    example: '{ "query": "Components", "scope": "globals" }',
  },
  {
    name: 'search_mod_docs',
    title: 'Search Official BaroModDoc',
    category: 'docs',
    description:
      'Full-text search across indexed official BaroModDoc Markdown guides, XML component/event references, and native C# plugin service docs.',
    parameters: [
      {
        name: 'query',
        type: 'string',
        required: false,
        default: "''",
        description: 'Search query matching doc title, path, category, headings, summary, or full markdown content.',
      },
      {
        name: 'category',
        type: 'string',
        required: false,
        description:
          'Optional category filter: ItemComponents, EventActions, ContentTypes, Plugins, Plugins/Services, Misc, Intro, Editors, or root.',
      },
      {
        name: 'limit',
        type: 'number',
        required: false,
        default: '20',
        description: 'Maximum results to return (1-100).',
      },
    ],
    example: '{ "query": "Reactor", "category": "ItemComponents" }',
  },
  {
    name: 'get_mod_doc',
    title: 'Get Official BaroModDoc Page',
    category: 'docs',
    description:
      'Fetch an official BaroModDoc Markdown page by docPath (with or without .md) or title, returning line-sliced content and related internal links.',
    parameters: [
      {
        name: 'doc_path',
        type: 'string',
        required: true,
        description: 'BaroModDoc path (e.g. "ItemComponents/Reactor.md", "Plugins/Services/IBarotraumaPlugin") or page title.',
      },
      {
        name: 'start_line',
        type: 'number',
        required: false,
        default: '1',
        description: '1-based starting line number.',
      },
      {
        name: 'line_count',
        type: 'number',
        required: false,
        default: '250',
        description: 'Number of lines to return (1-2000).',
      },
    ],
    example: '{ "doc_path": "Plugins/Services/IBarotraumaPlugin.md" }',
  },
  {
    name: 'get_index_status',
    title: 'Get Index Status',
    category: 'meta',
    description:
      'Inspect SQLite index metadata, live table row counts, BAROTRAUMA_CONTENT_DIR configuration, and compare indexed commits against current local git HEADs to detect staleness.',
    parameters: [],
    example: '{}',
  },
]

export const RESOURCE_CATALOG: readonly ResourceCatalogEntry[] = [
  {
    name: 'status',
    uriTemplate: 'barosage://status',
    mimeType: 'application/json',
    description:
      'Live JSON index status including metadata, row counts across all indexed tables, repo commits/versions, and staleness against local git HEADs.',
  },
  {
    name: 'docs-index',
    uriTemplate: 'barosage://docs/index',
    mimeType: 'application/json',
    description:
      'JSON index of all Markdown documentation files available under docs/ (including docs/generated/).',
  },
  {
    name: 'docs',
    uriTemplate: 'barosage://docs/{+docPath}',
    mimeType: 'text/markdown',
    description:
      'Read a Markdown documentation file from docs/ safely via MultiRootSandbox (supports nested paths such as generated/LUA_HOOKS.md).',
  },
  {
    name: 'moddocs-index',
    uriTemplate: 'barosage://moddocs/index',
    mimeType: 'application/json',
    description:
      'JSON index of all official BaroModDoc Markdown pages indexed in mod_docs.',
  },
  {
    name: 'moddocs',
    uriTemplate: 'barosage://moddocs/{+docPath}',
    mimeType: 'text/markdown',
    description:
      'Read an official BaroModDoc Markdown page from mod_docs (or safely via baromoddoc:docs/...) including nested paths like Plugins/Services/IBarotraumaPlugin.md.',
  },
]
