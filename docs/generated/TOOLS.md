# MCP Tools & Resources Catalog

> Auto-generated from `data/index.db` by `npm run docs:update`. Do not edit manually.
> **Barotrauma:** `0ff1b799` (v1.15.40.0) · **LuaCs:** `0be8b9e8` (game v1.15.4.0, mod v1.0.0) · **BaroModDoc:** `393fa727` · **BaseBaroPlugin:** `19105acb` · **Vanilla Content XML:** not configured

Total: **13** tools, **5** resources.

## Tools Summary

| Tool | Category | Description |
| --- | --- | --- |
| `search_source` | source | Regex/text search across Barotrauma, LuaCsForBarotraumaPlugin, BaroModDoc, BaseBaroPlugin, optional vanilla Content XML, and BaroSage docs using ripgrep (rg). Excludes .git and vendored Libraries/ (except BarotraumaCore) by default. |
| `read_file` | source | Safely read a line slice from a file inside Barotrauma, LuaCsForBarotraumaPlugin, BaroModDoc, BaseBaroPlugin, vanilla Content, or docs using MultiRootSandbox. |
| `list_directory` | source | List non-hidden entries inside a sandboxed repository directory (directories first, then alphabetical). Lists configured roots when path is empty. |
| `search_csharp_symbols` | csharp | Full-text search across indexed C# types (classes, structs, interfaces, enums, records, delegates) and their member names from Barotrauma and LuaCsForBarotraumaPlugin. |
| `read_csharp_symbol` | csharp | Read all matching partial declarations of a C# type (or a specific member across partials) from disk, summarized cleanly with line ranges, and optionally append targeting Harmony patches and Lua hooks. |
| `search_xml_defs` | xml | Full-text search across indexed XML definitions (Barotrauma LocalMods/Data, LuaCs ContentPackageBuilder, and optional vanilla BAROTRAUMA_CONTENT_DIR). |
| `get_xml_def` | xml | Fetch verbatim XML definition(s) by exact identifier (case-insensitive) with file/line header, referenced hooks, and optional recursive variantof/inherit parent chain. |
| `search_xml_schema` | xml | Search Barotrauma C# [Serialize(...)] XML attribute schemas extracted from source code: authoritative attribute names, C# types, defaults, saveable flags, descriptions, and source locations. |
| `search_lua_hooks` | luacs | Full-text search across indexed LuaCs hooks and events, returning hook name, realm, C# IEvent interface/method, signature, return/cancel behavior, Harmony target, and source location. |
| `search_lua_bindings` | luacs | Search LuaCs Lua globals (cross-linked to Barotrauma C# types), Harmony patches targeting Barotrauma methods, and Barotrauma/LuaCs console commands. |
| `search_mod_docs` | docs | Full-text search across indexed official BaroModDoc Markdown guides, XML component/event references, and native C# plugin service docs. |
| `get_mod_doc` | docs | Fetch an official BaroModDoc Markdown page by docPath (with or without .md) or title, returning line-sliced content and related internal links. |
| `get_index_status` | meta | Inspect SQLite index metadata, live table row counts, BAROTRAUMA_CONTENT_DIR configuration, and compare indexed commits against current local git HEADs to detect staleness. |

## Tool Parameter Reference

### `search_source`

**Search Source Code** — Regex/text search across Barotrauma, LuaCsForBarotraumaPlugin, BaroModDoc, BaseBaroPlugin, optional vanilla Content XML, and BaroSage docs using ripgrep (rg). Excludes .git and vendored Libraries/ (except BarotraumaCore) by default.

| Parameter | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `query` | `string` | Yes | — | Ripgrep regular expression or literal search term. |
| `repo` | `'barotrauma' \| 'luacs' \| 'baromoddoc' \| 'basebaroplugin' \| 'content' \| 'docs' \| 'all'` | No | `'all'` | Target repository/root to search. |
| `file_pattern` | `string` | No | — | Optional ripgrep glob filter (e.g. "*.cs", "*.lua", "*.xml"). |
| `case_sensitive` | `boolean` | No | `false` | Enable case-sensitive matching (-s) instead of case-insensitive (-i). |
| `max_lines` | `number` | No | `250` | Maximum output lines to return (1-500). Output is also capped at 100 KB. |
| `include_libraries` | `boolean` | No | `false` | Include vendored Libraries/ directories (excluded by default except BarotraumaCore). |

### `read_file`

**Read File** — Safely read a line slice from a file inside Barotrauma, LuaCsForBarotraumaPlugin, BaroModDoc, BaseBaroPlugin, vanilla Content, or docs using MultiRootSandbox.

| Parameter | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `path` | `string` | Yes | — | Scoped path such as "barotrauma:Barotrauma/BarotraumaShared/SharedSource/Items/Item.cs", "luacs:SharedProject/SharedSource/Plugin.cs", "baromoddoc:docs/ItemComponents/Reactor.md", "basebaroplugin:SharedProject/SharedSource/Plugin.cs", "content:Items/Tools/tools.xml", or "docs:ARCHITECTURE.md" (or relative path when repo is set). |
| `repo` | `'barotrauma' \| 'luacs' \| 'baromoddoc' \| 'basebaroplugin' \| 'content' \| 'docs'` | No | — | Optional default root when path does not include a scope prefix. |
| `start_line` | `number` | No | `1` | 1-based starting line number. |
| `line_count` | `number` | No | `200` | Number of lines to read (1-2000). |

### `list_directory`

**List Directory** — List non-hidden entries inside a sandboxed repository directory (directories first, then alphabetical). Lists configured roots when path is empty.

| Parameter | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `path` | `string` | No | `''` | Scoped directory path (e.g. "barotrauma:Barotrauma/BarotraumaShared/SharedSource/Items" or "docs:"). Empty lists configured roots. |
| `repo` | `'barotrauma' \| 'luacs' \| 'baromoddoc' \| 'basebaroplugin' \| 'content' \| 'docs'` | No | — | Optional default root when path does not include a scope prefix. |
| `limit` | `number` | No | `100` | Maximum entries to return (1-500). |

### `search_csharp_symbols`

**Search C# Symbols** — Full-text search across indexed C# types (classes, structs, interfaces, enums, records, delegates) and their member names from Barotrauma and LuaCsForBarotraumaPlugin.

| Parameter | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `query` | `string` | No | `''` | Search query matching type name, full name, namespace, doc summary, base types, or member names. |
| `repo` | `'barotrauma' \| 'luacs' \| 'basebaroplugin' \| 'all'` | No | `'all'` | Filter by source repository. |
| `realm` | `'shared' \| 'client' \| 'server' \| 'all'` | No | `'all'` | Filter by compilation realm. |
| `kind` | `string` | No | — | Filter by symbol kind (class, struct, interface, enum, record, record struct, record class, delegate). |
| `namespace` | `string` | No | — | Filter by namespace substring/prefix (case-insensitive). |
| `base_type` | `string` | No | — | Filter by inherited base class or implemented interface name. |
| `limit` | `number` | No | `25` | Maximum results to return (1-100). |

### `read_csharp_symbol`

**Read C# Symbol** — Read all matching partial declarations of a C# type (or a specific member across partials) from disk, summarized cleanly with line ranges, and optionally append targeting Harmony patches and Lua hooks.

| Parameter | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `type_name` | `string` | Yes | — | Short type name (e.g. "Character", "Reactor") or full name (e.g. "Barotrauma.Items.Components.Reactor"). |
| `repo` | `'barotrauma' \| 'luacs' \| 'basebaroplugin' \| 'all'` | No | `'all'` | Filter partials by repository. |
| `realm` | `'shared' \| 'client' \| 'server' \| 'all'` | No | `'all'` | Filter partials by realm. |
| `member_name` | `string` | No | — | Optional member name (method, constructor, property, field, event, enum value) to extract instead of the whole type. |
| `include_patches` | `boolean` | No | `true` | Append matching LuaCs Harmony patches and Lua hooks targeting this type/member. |
| `max_lines` | `number` | No | `400` | Maximum source lines to display across partials before summarizing bodies (1-2000). |

### `search_xml_defs`

**Search XML Definitions** — Full-text search across indexed XML definitions (Barotrauma LocalMods/Data, LuaCs ContentPackageBuilder, and optional vanilla BAROTRAUMA_CONTENT_DIR).

| Parameter | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `query` | `string` | No | `''` | Search query matching identifier, name, display name, category, tags, or summary. |
| `repo` | `'barotrauma' \| 'luacs' \| 'basebaroplugin' \| 'content' \| 'all'` | No | `'all'` | Filter by source repository. |
| `content_type` | `string` | No | — | Filter by XML content type or category (e.g. "Item", "Affliction", "Mission", "Character"). |
| `limit` | `number` | No | `25` | Maximum results to return (1-100). |

### `get_xml_def`

**Get XML Definition** — Fetch verbatim XML definition(s) by exact identifier (case-insensitive) with file/line header, referenced hooks, and optional recursive variantof/inherit parent chain.

| Parameter | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `identifier` | `string` | Yes | — | Exact XML identifier (or speciesname for Character definitions). |
| `content_type` | `string` | No | — | Optional content type/category filter. |
| `repo` | `'barotrauma' \| 'luacs' \| 'basebaroplugin' \| 'content' \| 'all'` | No | `'all'` | Optional repository filter. |
| `include_parent` | `boolean` | No | `true` | Resolve and include verbatim parent XML definitions via variantOf. |

### `search_xml_schema`

**Search XML [Serialize] Schema** — Search Barotrauma C# [Serialize(...)] XML attribute schemas extracted from source code: authoritative attribute names, C# types, defaults, saveable flags, descriptions, and source locations.

| Parameter | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `query` | `string` | No | `''` | Search query matching owner type, member name, XML attribute name, or description. |
| `type_name` | `string` | No | — | Filter by owning C# type name or full name (e.g. "Reactor", "Holdable", "AfflictionPrefab"). |
| `base_category` | `string` | No | `'all'` | Filter by inferred category: ItemComponent, EventAction, Affliction, Mission, CharacterAbility, Prefab, Other, or all. |
| `limit` | `number` | No | `25` | Maximum results to return (1-100). |

### `search_lua_hooks`

**Search Lua Hooks** — Full-text search across indexed LuaCs hooks and events, returning hook name, realm, C# IEvent interface/method, signature, return/cancel behavior, Harmony target, and source location.

| Parameter | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `query` | `string` | No | `''` | Search query matching Lua hook name, IEvent interface/method, Harmony target type/method, or doc summary. |
| `realm` | `'shared' \| 'client' \| 'server' \| 'all'` | No | `'all'` | Filter by execution realm. |
| `source_kind` | `string` | No | — | Filter by hook source kind (e.g. alias, harmony-event, lua-patch, direct-call, xml-hook, unregistered_event, default_hook_lua, xml_statuseffect_hook). |
| `limit` | `number` | No | `25` | Maximum results to return (1-100). |

### `search_lua_bindings`

**Search Lua Bindings** — Search LuaCs Lua globals (cross-linked to Barotrauma C# types), Harmony patches targeting Barotrauma methods, and Barotrauma/LuaCs console commands.

| Parameter | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `query` | `string` | No | `''` | Search query matching binding/type/patch/command name or description. |
| `scope` | `'globals' \| 'patches' \| 'commands' \| 'all'` | No | `'globals'` | Which binding table(s) to search. |
| `category` | `string` | No | — | Optional filter: lua_globals.kind, harmony_patches.patchType, or console_commands.repo. |
| `realm` | `'shared' \| 'client' \| 'server' \| 'all'` | No | `'all'` | Filter by execution realm. |
| `limit` | `number` | No | `25` | Maximum results to return (1-100; applied per section when scope is "all"). |

### `search_mod_docs`

**Search Official BaroModDoc** — Full-text search across indexed official BaroModDoc Markdown guides, XML component/event references, and native C# plugin service docs.

| Parameter | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `query` | `string` | No | `''` | Search query matching doc title, path, category, headings, summary, or full markdown content. |
| `category` | `string` | No | — | Optional category filter: ItemComponents, EventActions, ContentTypes, Plugins, Plugins/Services, Misc, Intro, Editors, or root. |
| `limit` | `number` | No | `20` | Maximum results to return (1-100). |

### `get_mod_doc`

**Get Official BaroModDoc Page** — Fetch an official BaroModDoc Markdown page by docPath (with or without .md) or title, returning line-sliced content and related internal links.

| Parameter | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `doc_path` | `string` | Yes | — | BaroModDoc path (e.g. "ItemComponents/Reactor.md", "Plugins/Services/IBarotraumaPlugin") or page title. |
| `start_line` | `number` | No | `1` | 1-based starting line number. |
| `line_count` | `number` | No | `250` | Number of lines to return (1-2000). |

### `get_index_status`

**Get Index Status** — Inspect SQLite index metadata, live table row counts, BAROTRAUMA_CONTENT_DIR configuration, and compare indexed commits against current local git HEADs to detect staleness.

_No required parameters._

## MCP Resources

| Name | URI Template | MIME Type | Description |
| --- | --- | --- | --- |
| `status` | `barosage://status` | `application/json` | Live JSON index status including metadata, row counts across all indexed tables, repo commits/versions, and staleness against local git HEADs. |
| `docs-index` | `barosage://docs/index` | `application/json` | JSON index of all Markdown documentation files available under docs/ (including docs/generated/). |
| `docs` | `barosage://docs/{+docPath}` | `text/markdown` | Read a Markdown documentation file from docs/ safely via MultiRootSandbox (supports nested paths such as generated/LUA_HOOKS.md). |
| `moddocs-index` | `barosage://moddocs/index` | `application/json` | JSON index of all official BaroModDoc Markdown pages indexed in mod_docs. |
| `moddocs` | `barosage://moddocs/{+docPath}` | `text/markdown` | Read an official BaroModDoc Markdown page from mod_docs (or safely via baromoddoc:docs/...) including nested paths like Plugins/Services/IBarotraumaPlugin.md. |
