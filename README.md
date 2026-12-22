# BaroSage

**English** | [简体中文](./README.zh-CN.md)

BaroSage is a local, Node.js-native **MCP (Model Context Protocol) server** for searching, browsing, and cross-referencing **Barotrauma**, **LuaCsForBarotraumaPlugin**, **BaroModDoc**, and **BaseBaroPlugin** source code, official modding guides, XML schemas/definitions, Lua hooks, Lua-to-C# bindings, Harmony patches, and console commands.

Inspired by [RimSage](https://github.com/realloon/RimSage), BaroSage replaces Bun-specific APIs with native **Node.js (>=22.18, verified on v26.15.1)** (`node:sqlite` + FTS5, `node:test`, native TypeScript stripping), upgrades C# parsing to handle real human-authored source code (`#if CLIENT`/`SERVER`, comments, raw/interpolated strings, partial classes), and links **Barotrauma, LuaCsForBarotraumaPlugin, official BaroModDoc docs, and the BaseBaroPlugin template** into one cross-referenced index with **auto-updating documentation**.

> [!WARNING]
> **AI-Generated Content Notice:** This repository's code, tests, and documentation were largely generated with AI assistance (**Antigravity**, Google DeepMind's agentic AI assistant). Although automated tests, typechecks, and documentation drift checks pass, outputs and behavior may still contain inaccuracies or edge-case bugs. Please review the code and verify important answers directly against the upstream Barotrauma and LuaCsForBarotraumaPlugin source code before relying on them in production or security-sensitive environments.

## Current Index Status

<!-- AUTO-GENERATED:START:STATUS -->
| Metric | Current Snapshot |
| --- | --- |
| Barotrauma | `0ff1b799` (v1.15.40.0) |
| LuaCsForBarotraumaPlugin | `0be8b9e8` (game v1.15.4.0, mod v1.0.0) |
| BaroModDoc | `393fa727` |
| BaseBaroPlugin | `19105acb` |
| Vanilla `Content/` XML | optional (`BAROTRAUMA_CONTENT_DIR` unset) |
| Indexed Totals | 3,273 C# types · 2,618 `[Serialize]` props · 72 XML defs · 71 Lua hooks · 441 Lua bindings · 78 Harmony patches · 326 commands · 252 mod docs |
<!-- AUTO-GENERATED:END:STATUS -->

## Available Tools

<!-- AUTO-GENERATED:START:TOOLS -->
| Tool | Category | Purpose |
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
<!-- AUTO-GENERATED:END:TOOLS -->

Full parameter tables and generated reference catalogs live in [`docs/generated/`](./docs/generated/TOOLS.md).

## Key Differences from RimSage

| Area | RimSage | BaroSage |
| --- | --- | --- |
| Runtime | Bun (`bun:sqlite`, `bun:test`, `Bun.serve`) | Node.js `>=22.18` (`node:sqlite`, `node:test`, `node:http`) |
| MCP SDK | `@modelcontextprotocol/server` v2 on Bun | `@modelcontextprotocol/server` v2 + `@modelcontextprotocol/node` |
| Search | `LIKE '%q%'` on XML defs | SQLite **FTS5** (`unicode61`, `bm25()`) across all entity tables |
| C# parsing | Naive brace count (decompiled C#) | Lexer aware of comments, strings, `#if CLIENT/SERVER`, partials, records, delegates |
| XML handling | Lossy JSON-to-XML round-trip for RimWorld `<Defs>` | Verbatim `rawXml` ranges + live C# `[Serialize]` schema docs |
| Cross-repo | Single game repo | Unified **Barotrauma + LuaCs + BaroModDoc + BaseBaroPlugin + optional vanilla `Content/`** index |
| Docs | Hand-written README | Deterministic `docs/generated/*.md` + `--check` drift guard + CI workflows |

## Prerequisites

- **Node.js `>=22.18.0`** (verified on `v26.15.1` on Windows 11; Bun is **not** required)
- **ripgrep (`rg`)** on `PATH` (used by `search_source`)
- Local checkouts of:
  - `../Barotrauma` (`https://github.com/FakeFishGames/Barotrauma.git`)
  - `../LuaCsForBarotraumaPlugin` (`https://github.com/Luatrauma/LuaCsForBarotraumaPlugin.git`)
  - `../BaroModDoc` (`https://github.com/Regalis11/BaroModDoc.git`)
  - `../BaseBaroPlugin` (`https://github.com/FakeFishGames/BaseBaroPlugin.git`)
  - _(Optional)_ Local Steam install `Content/` directory set via `BAROTRAUMA_CONTENT_DIR` — Barotrauma's git repository does **not** include vanilla `Content/*.xml` files.

## Quick Start

```powershell
# 1. Install dependencies
npm install

# 2. (Optional) Copy .env.example to .env and configure BAROTRAUMA_CONTENT_DIR
Copy-Item .env.example .env

# 3. Sync manifest, build atomic SQLite FTS5 index, and regenerate docs
npm run refresh

# 4. Run typecheck and tests
npm run typecheck
npm test
```

Run the server:

```powershell
npm start           # stdio transport (for local MCP clients)
npm run start:http  # Streamable HTTP on http://127.0.0.1:3456/mcp (/health for probes)
```

## MCP Client Configuration

### Antigravity / Claude Desktop / Cursor (`stdio`)

```json
{
  "mcpServers": {
    "barosage": {
      "command": "node",
      "args": ["/path/to/BaroSage/src/stdio.ts"],
      "env": {
        "BAROTRAUMA_REPO_DIR": "/path/to/Barotrauma",
        "LUACS_REPO_DIR": "/path/to/LuaCsForBarotraumaPlugin",
        "BAROMODDOC_REPO_DIR": "/path/to/BaroModDoc",
        "BASEBAROPLUGIN_REPO_DIR": "/path/to/BaseBaroPlugin"
      }
    }
  }
}
```

### Streamable HTTP (`http://127.0.0.1:3456/mcp`)

Start `npm run start:http`, then point your MCP client at:

```json
{
  "mcpServers": {
    "barosage": {
      "url": "http://127.0.0.1:3456/mcp"
    }
  }
}
```

> Add `"BAROTRAUMA_CONTENT_DIR": "/path/to/Barotrauma/Content"` to `env` if you have a local game installation and want vanilla XML defs indexed alongside the C# `[Serialize]` schema.

## Sustainable Auto-Updating Commands

```powershell
npm run sync              # Refresh data/sources-manifest.json from local repos
npm run sync:check        # Exit 2 if local repo HEAD changed since last manifest
npm run sync -- --pull    # Fast-forward pull clean upstream repos + update manifest
npm run index             # Atomic rebuild of data/index.db (.tmp -> rename)
npm run docs:update       # Regenerate docs/generated/*.md + README managed blocks
npm run docs:check        # Exit 1 if any generated doc or README block drifted
npm run refresh           # sync -> index -> docs:update
npm run refresh -- --pull # Full upstream pull + rebuild + docs update
```

See [`docs/HANDOVER.md`](./docs/HANDOVER.md) for maintainer handover notes, [`docs/UPDATING.md`](./docs/UPDATING.md) for Windows Task Scheduler automation, GitHub Actions scheduled PRs, and troubleshooting, and [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) for design details.

## Acknowledgements

- **[RimSage](https://github.com/realloon/RimSage)** (by **Vortex**): BaroSage's MCP architecture, tool workflow, and core design are deeply inspired by RimSage, and BaroSage adopts RimSage's original **MIT License**. Special thanks to the RimSage author for creating and open-sourcing such a clean, practical game-modding MCP server.
- **[Barotrauma](https://github.com/FakeFishGames/Barotrauma)** (by **FakeFish Games**): Source code and C# XML serialization attributes referenced by local indexing.
- **[LuaCsForBarotraumaPlugin](https://github.com/Luatrauma/LuaCsForBarotraumaPlugin)** (by **Luatrauma / Evil Factory** and contributors): Lua/C# modding framework, hooks, globals, and Harmony patch mappings referenced by local indexing.
- **[BaroModDoc](https://github.com/Regalis11/BaroModDoc)** (by **Regalis11 / FakeFish Games** and contributors): Official Barotrauma modding documentation and plugin API guides indexed into `mod_docs`.
- **[BaseBaroPlugin](https://github.com/FakeFishGames/BaseBaroPlugin)** (by **FakeFish Games / Evil Factory**): Official C# plugin project template, `PluginInfo.xml`, and MSBuild configuration referenced by local indexing.
- **Antigravity** (Google DeepMind): Agentic AI assistant that assisted with BaroSage's architecture design, implementation, testing, verification, and documentation.

## License

Licensed under the [MIT License](./LICENSE) (`Copyright (c) 2026 Zhu555o`).
