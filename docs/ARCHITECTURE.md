# BaroSage Architecture

BaroSage is a zero-Bun, Node.js-native MCP server (`>=22.18`, built on `@modelcontextprotocol/server` v2, `@modelcontextprotocol/node`, `zod/v4`, `fast-xml-parser`, and built-in `node:sqlite` with FTS5).

## High-Level Data Flow

```text
  ../Barotrauma (git) ───────────┐
  ../LuaCsForBarotraumaPlugin ───┤
  ../BaroModDoc (git) ───────────┼─► Offline Indexers (atomic .tmp -> data/index.db)
  ../BaseBaroPlugin (git) ───────┤      │
  BAROTRAUMA_CONTENT_DIR (opt) ──┘      ├─► index-csharp.ts   → csharp_symbols, xml_serialize_props, console_commands
                                        ├─► index-xml-defs.ts → xml_defs
                                        ├─► index-luacs.ts    → lua_hooks, lua_globals, harmony_patches, console_commands
                                        └─► index-mod-docs.ts → mod_docs
                                        │
                                        ▼
                                 data/index.db (SQLite + FTS5)
                                  ├──► src/scripts/generate-docs.ts → docs/generated/*.md + README managed blocks
                                  └──► src/server.ts (read-only DB + MultiRootSandbox)
                                         ├── stdio: src/stdio.ts (serveStdio)
                                         └── http:  src/http.ts  (toNodeHandler + localhost validation)
```

## Multi-Repo & Realm Model

Every indexed artifact carries explicit provenance:

- **`repo`**: `barotrauma` | `luacs` | `baromoddoc` | `basebaroplugin` | `content`
- **`side`** (for C#): `shared`, `client`, `server`, `dlc-shared`, `dlc-client`, `dlc-server`, `corelib`, `plugin-toolbox`, `BasePluginShared`, `BasePluginClient`, `BasePluginServer`, `BasePluginToolbox`, `other`
- **`realm`**: `shared` | `client` | `server` — derived from project directory AND active `#if CLIENT` / `#if SERVER` / `#else` preprocessor directives inside shared source files.
- **Line numbers**: standardized to **1-based inclusive** across every table and tool output.
- **Vendored exclusion**: Barotrauma's third-party `Libraries/` are excluded from C# indexing (keeping `Libraries/BarotraumaLibs/BarotraumaCore`), LuaCs's uninitialized `Libraries/moonsharp` submodule is skipped automatically, and `BaroModDoc/BaroAutoDoc/` (Roslyn doc generator) is exposed only via the `baromoddoc:` sandbox root rather than `csharp_symbols`.

## SQLite + FTS5 Schema (`src/db/schema.ts`)

`data/index.db` contains 9 tables and 8 external-content FTS5 virtual tables (`tokenize = 'unicode61 tokenchars ''_'''`):

| Base Table | FTS5 Table | Purpose |
| --- | --- | --- |
| `meta` | — | Schema version, indexed timestamp, manifest JSON, stats, commit SHAs |
| `csharp_symbols` | `csharp_symbols_fts` | Types across Barotrauma, DLC, BarotraumaCore, and LuaCs (partials kept separately for merging at read time) |
| `xml_serialize_props` | `xml_serialize_props_fts` | `[Serialize(...)]` attributes from C# with defaults, saveable flag, and official `description:` text |
| `xml_defs` | `xml_defs_fts` | Verbatim XML blocks (`rawXml` + line range) from `LocalMods`, `Data`, LuaCs, and optional vanilla `Content/` |
| `lua_hooks` | `lua_hooks_fts` | Lua event aliases joined to `IEvents.cs` signatures & Harmony targets, plus `DefaultHook.lua`, direct calls, and XML `<hook>` bridge |
| `lua_globals` | `lua_globals_fts` | `LibShared`/`LibClient`/`LibServer`, `SetupEnvironment()`, `DefaultLuaRegistrar`, restrictions, descriptors |
| `harmony_patches` | `harmony_patches_fts` | `[HarmonyPatch]` attrs, nested `TargetMethod()` classes, and manual `harmony.Patch` calls linked to emitted hooks |
| `console_commands` | `console_commands_fts` | Barotrauma `DebugConsole` commands and LuaCs `RegisterCommand` registrations |
| `mod_docs` | `mod_docs_fts` | Official `BaroModDoc/docs/**/*.md` guides, `ItemComponents`, `EventActions`, `ContentTypes`, and `Plugins/Services` API pages |

### Atomic Rebuilds

`atomicBuildDatabase()` builds into `index.db.tmp-<pid>-<ts>`, populates all tables, runs `INSERT INTO <table>(<table>) VALUES('rebuild')` on every FTS5 index, checkpoints WAL, switches journal mode to `DELETE`, closes the DB, removes stale `-wal`/`-shm` sidecars, and atomically renames over `data/index.db`. Running MCP servers never observe a partial database.

### Safe FTS5 Queries (`src/utils/fts.ts`)

`buildFtsQuery()` quotes punctuation-heavy identifiers (e.g., `item.use`, `Components.Reactor`, `Barotrauma.Item`) and neutralizes reserved FTS5 operators (`AND`, `OR`, `NOT`, `NEAR`), while `escapeLikePattern()` supports safe fallback `LIKE` queries.

## Real-World C# Lexer (`src/utils/csharp-lexer.ts`)

Unlike RimSage's naive brace counter (which assumes comment-free decompiled C#), BaroSage's state-machine lexer handles:

- `//`, `///` XML docs, and `/* ... */` block comments
- Normal `"..."`, verbatim `@"..."`, interpolated `$"..."` / `$@"..."` (with nested `{...}` holes), and C# 11+ raw `"""..."""` / `$$"""..."""` literals
- Char literals (`'{'`, `'}'`, `'\''`)
- `#if` / `#elif` / `#else` / `#endif` branch depth save/restore (so sibling branches with duplicate opening braces never corrupt brace tracking!)
- Allman-style namespaces and type declarations, file-scoped namespaces, `record` / `record struct` / `record class`, `delegate`, and nested types
- Large-type auto-summarization (`summarizeCSharpBlock`) for files like `Character.cs` (7,035 lines) and `Item.cs` (5,631 lines)

## Security (`src/utils/path-sandbox.ts`)

`MultiRootSandbox` confines all file/directory reads to configured named roots (`barotrauma`, `luacs`, `baromoddoc`, `basebaroplugin`, `content`, `docs`):

- Rejects null bytes, OS absolute paths, Windows drive-letter prefixes, and `..` traversal
- Recognizes scoped paths (`barotrauma:...`, `luacs:...`, `baromoddoc:...`, `basebaroplugin:...`, `content:...`, `docs:...`) without misreading `C:\...` as a scope
- Verifies canonical `realpathSync` (nearest existing ancestor for non-existent paths) to block symlink escapes
- Performs case-insensitive prefix checks on Windows

The HTTP server (`src/http.ts`) enforces `localhostHostValidation` and `localhostOriginValidation` from `@modelcontextprotocol/node` so local MCP endpoints are not exposed to DNS rebinding or cross-origin browser requests.

## Testing & Verification

- `npm run typecheck` runs `tsc --noEmit` with strict mode, `verbatimModuleSyntax`, `erasableSyntaxOnly`, and `allowImportingTsExtensions`.
- `npm test` runs Node's built-in test runner (`node --test`) including unit tests and end-to-end MCP tests using `InMemoryTransport` + `Client`.
