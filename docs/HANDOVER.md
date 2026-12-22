# BaroSage Maintainer Handover Guide

**English** | [简体中文](./HANDOVER.zh-CN.md)

This document summarizes the current state, architecture, technical decisions, operational runbook, CI/CD setup, and open action items for maintaining and extending **BaroSage**.

## 1. Current Project State

- **Repository:** `https://github.com/Zhu555o/BaroSage` (branch `main`, MIT License)
- **Codebase / Docs baseline:** `v0.2.0` features committed (`CHANGELOG.md` updated; `package.json` version is still `0.1.0` — see Open Action Items)
- **SQLite FTS5 Schema:** `SCHEMA_VERSION = '2'` (`9` base tables + `8` external-content FTS5 virtual tables)
- **MCP Surface:** **13 tools** + **5 resource definitions** (enumerating 266 concrete resources when all 252 `BaroModDoc` pages and generated docs are indexed)
- **Transports:** `stdio` (`src/stdio.ts`) and localhost-validated Streamable HTTP (`src/http.ts`, `/mcp` + `/health`)
- **Automated Verification:** `41/41` `node:test` tests passing across `10` suites; `tsc --noEmit` clean (`0` errors); GitHub Actions `ci.yml` passing on Node `24` and `26` (run `50965727717`)

### Tracked Upstream Sources

| Repo Key | Upstream URL | Default Env / Path | Branch | Indexed Baseline Commit | Key Contents |
| --- | --- | --- | --- | --- | --- |
| `barotrauma` | `https://github.com/FakeFishGames/Barotrauma` | `BAROTRAUMA_REPO_DIR` (`../Barotrauma`) | `master` | `0ff1b799` (`1.15.40.0`) | Shared/Client/Server + DLC + `BarotraumaCore` C#, `[Serialize]` props, `DebugConsole` commands, `LocalMods`/`Data` XML |
| `luacs` | `https://github.com/Luatrauma/LuaCsForBarotraumaPlugin` | `LUACS_REPO_DIR` (`../LuaCsForBarotraumaPlugin`) | `master` | `0be8b9e8` (game `1.15.4.0`, mod `1.0.0`) | Lua hooks, `IEvents`, globals/bindings, Harmony patches, LuaCs commands, `ContentPackageBuilder` XML |
| `baromoddoc` | `https://github.com/Regalis11/BaroModDoc` | `BAROMODDOC_REPO_DIR` (`../BaroModDoc`) | `main` | `393fa727` | 252 official `docs/**/*.md` guides, `ItemComponents`, `EventActions`, `ContentTypes`, `Plugins/Services` API docs |
| `basebaroplugin` | `https://github.com/FakeFishGames/BaseBaroPlugin` | `BASEBAROPLUGIN_REPO_DIR` (`../BaseBaroPlugin`) | `master` | `19105acb` | 8 C# template symbols (`ExampleMod.Plugin` S/C/S + `PluginToolbox`) & 2 XML defs (`filelist.xml`, `PluginInfo.xml`) |
| `content` _(opt)_ | Local Steam install `Content/` | `BAROTRAUMA_CONTENT_DIR` (unset in CI) | — | — | 629 vanilla XML files (`~161,928` total `xml_defs` incl. 14-language `infotexts` when indexed locally) |

### Snapshot Counts (CI-Clean Baseline without Steam `Content/`)

| Table | Count |
| --- | ---: |
| `csharp_symbols` | `3,273` (`+8` from `BaseBaroPlugin`) |
| `xml_serialize_props` | `2,618` (`1,790` with official `description:`) |
| `xml_defs` | `72` (`45` Barotrauma + `25` LuaCs + `2` BaseBaroPlugin) |
| `lua_hooks` | `71` |
| `lua_globals` | `441` |
| `harmony_patches` | `78` |
| `console_commands` | `326` (`315` Barotrauma + `11` LuaCs) |
| `mod_docs` | `252` |

## 2. Codebase & Ownership Map

| Path | Responsibility |
| --- | --- |
| `src/config.ts`, `src/types.ts` | Environment/path configuration (`loadConfig`) and shared entity/manifest TypeScript contracts (1-based inclusive lines) |
| `src/db/schema.ts` | `node:sqlite` (`DatabaseSync`), `SCHEMA_VERSION = '2'`, 9 base + 8 FTS5 tables, savepoint-safe `withTransaction`, `atomicBuildDatabase` |
| `src/utils/csharp-lexer.ts` | State-machine C# tokenizer (comments, strings, raw/interpolated literals, `#if`/`#elif`/`#else`/`#endif`, Allman braces/properties, summarization) |
| `src/utils/path-sandbox.ts` | `MultiRootSandbox` for `barotrauma:`, `luacs:`, `baromoddoc:`, `basebaroplugin:`, `content:`, `docs:` (`realpath` + Windows case-insensitive checks) |
| `src/utils/fts.ts` | Safe FTS5 query builder (`buildFtsQuery`) and `escapeLikePattern` fallback |
| `src/utils/git-info.ts` | Git metadata inspection, `.csproj` `<Version>` & `filelist.xml` parsing, portable manifest paths |
| `src/utils/sanitize.ts` | `sanitizeRemoteUrl` (strips creds & trailing `.git`), `sanitizeText` (redacts URL creds, tokens, host root prefixes), `toSafeDisplayPath` |
| `src/utils/mcp-response.ts`, `src/utils/format.ts` | `textResponse`, `errorResponse`, formatting & byte/line truncation helpers |
| `src/indexers/index-csharp.ts` | Indexes Barotrauma + DLC + `BarotraumaCore` + LuaCs + `BaseBaroPlugin` C# types, `[Serialize]` props, and `DebugConsole` commands |
| `src/indexers/index-xml-defs.ts` | Fault-tolerant verbatim XML indexer (`filelist.xml`, `<Override>`, `EventPrefabs`, `TalentTree jobidentifier`, `variantof`, `infotexts`, `<hook>`) |
| `src/indexers/index-luacs.ts` | Indexes `IEvents`, `RegisterLuaEventAlias`, `DefaultHook.lua`, Lua globals/restrictions, Harmony patches, LuaCs console commands |
| `src/indexers/index-mod-docs.ts` | Indexes `BaroModDoc/docs/**/*.md` (frontmatter/H1/filename titles, `Plugins/Services` categorization, internal links, fenced-code-safe headings) |
| `src/tools/catalog.ts` | Single source of truth for `TOOL_CATALOG` (13 tools) and `RESOURCE_CATALOG` (5 resources) |
| `src/tools/*.ts` | 13 modular MCP tools (`*Impl` pure functions separated from SDK registration) |
| `src/server.ts`, `src/stdio.ts`, `src/http.ts` | Lazy `createServer(ctx?)`, `serveStdio`, `toNodeHandler(createMcpHandler(...))` w/ localhost Host/Origin validation |
| `src/scripts/sync-sources.ts` | Manifest sync & dirty-tree-safe `git pull --ff-only --no-recurse-submodules` for all 4 git repos |
| `src/scripts/build-index.ts` | Atomic offline builder orchestrating all 4 indexers + `meta` metadata |
| `src/scripts/generate-docs.ts` | Deterministic generator & `--check` drift guard for `docs/generated/*.md`, `README.md`, `README.zh-CN.md`, and `data/history.json` |
| `src/scripts/refresh.ts` | End-to-end orchestrator (`sync` → `index` → `docs:update`, supports `--pull`, `--skip-sync`, `--check`) |
| `test/` | `node:test` suites (`utils/core-utils`, `utils/sanitize`, `indexers/indexers`, `tools/tools`, `integration/mcp-server`) — zero external repo or `data/index.db` dependency |
| `docs/generated/` | Auto-generated catalogs (`TOOLS`, `LUA_HOOKS`, `LUA_GLOBALS`, `HARMONY_PATCHES`, `XML_SCHEMA_CATALOG`, `CONSOLE_COMMANDS`, `MOD_DOCS_INDEX`, `INDEX_REPORT`) |
| `data/` | Tracked `sources-manifest.json` & `history.json`; gitignored `index.db*` |
| `.github/workflows/` | `ci.yml` (Node 24/26 matrix) and `scheduled-docs-update.yml` (weekly shallow clone + refresh + PR template) |

## 3. Critical Technical Decisions & Gotchas

1. **Zero Bun, Native Node.js TypeScript Execution (`>=22.18.0`, verified on `v26.15.1`):**
   - Uses built-in `node:sqlite` (`DatabaseSync` with SQLite FTS5), `node:test`, `node:assert/strict`, and `node:http`.
   - Maintain `erasableSyntaxOnly: true`, `verbatimModuleSyntax: true`, and explicit `.ts` extensions on relative imports.
   - Always qualify column names on FTS5 joins (e.g., `SELECT d.docPath FROM mod_docs d JOIN mod_docs_fts f ON d.id = f.rowid WHERE mod_docs_fts MATCH ?`).
   - Never use `console.log` inside `src/server.ts`, `src/stdio.ts`, or `src/tools/*` — `stdio` owns `stdout`.
2. **C# Lexer `#if` Branch Depth & Allman Properties (`src/utils/csharp-lexer.ts`):**
   - Single-branch `#if DEBUG` blocks wrapping split `try {` / `} catch { }` (as in `Item.cs`) previously caused brace-depth drift. Keep `hasAlternativeBranch` so `#endif` reconciles `maxBranchDepth` **only** when `#elif`/`#else` was encountered.
   - `extractCSharpMembers` handles Allman-style properties (`{` or `=>` on the next non-blank/non-directive line, including generic types like `Dictionary<string, int>`). Full scan across Barotrauma + LuaCs ends at brace depth `0` in every `.cs` file.
3. **MCP SDK v2 Nested Resource Templates (`{+docPath}`):**
   - `@modelcontextprotocol/server` v2's `UriTemplate` rejects nested slashes for plain `{docPath}`. Always use RFC 6570 reserved expansion `{+docPath}` (`barosage://docs/{+docPath}`, `barosage://moddocs/{+docPath}`).
   - `McpToolResponse` retains `[key: string]: unknown` to satisfy v2 `CallToolResult`.
4. **Intentional Indexing Exclusions:**
   - `BaroModDoc/BaroAutoDoc/` (Roslyn generator) is excluded from `csharp_symbols` to avoid polluting Barotrauma API results; browse it read-only via `baromoddoc:`.
   - Barotrauma vendored `Libraries/` are excluded except `Libraries/BarotraumaLibs/BarotraumaCore`.
   - LuaCs's uninitialized `Libraries/moonsharp` submodule is skipped automatically (`--no-recurse-submodules`, `submodules: false` in CI).
5. **Local Steam `Content/` vs. CI-Clean Docs:**
   - **Never** run `npm run docs:update` (or `npm run refresh`) with `BAROTRAUMA_CONTENT_DIR` set and then commit `README*.md` / `docs/generated/` / `data/sources-manifest.json` — that would introduce machine-specific Steam XML counts into Git.
   - Recommended split: run `npm run refresh` (without `BAROTRAUMA_CONTENT_DIR`) when updating tracked docs; run `npm run index` (with `BAROTRAUMA_CONTENT_DIR` set) to populate your local `data/index.db` for MCP queries.
6. **XML Gameplay Ranking (`src/tools/search-xml-defs.ts`):**
   - Vanilla localization entries are stored with `category = 'Text'` and `contentType = 'infotexts'`. Non-`Text` gameplay definitions are ranked ahead of localization rows across browse, FTS5, and `LIKE` fallback queries.
   - Vanilla `EventPrefabs` is in `PLURAL_WRAPPER_TAGS` so `ScriptedEvent` entries unwrap individually, and `determineIdentifier()` falls back to `jobidentifier` for `TalentTree`.
7. **Sanitization & Privacy (`src/utils/sanitize.ts`):**
   - `sanitizeRemoteUrl()` strips embedded credentials **and** trailing `.git` suffixes (preventing spurious diffs between local `git clone` URLs and `actions/checkout@v4`).
   - `sanitizeText()` and `toSafeDisplayPath()` redact tokens and host OS absolute paths across MCP tool responses, `barosage://status`, `barosage://docs/index`, `/health`, and error messages.
   - Tests must avoid Windows-only backslash literals in cross-platform path assertions (`path.join` / `path.resolve` only, verified on Ubuntu CI).
8. **License & Pure-Language Docs Policy:**
   - `LICENSE` must remain the exact standard 21-line MIT License (`Copyright (c) 2026 Zhu555o`, LF) so GitHub detects `spdx_id: "MIT"`.
   - `README.md` and `docs/*.md` (excluding `*.zh-CN.md`) are pure English; `README.zh-CN.md` and `docs/HANDOVER.zh-CN.md` are pure Chinese.
   - Do not hand-edit `docs/generated/*.md` or text inside `AUTO-GENERATED` comment markers.

## 4. Operations & Sustainable Update Runbook

### Standard Maintainer Commands

```powershell
# CI-clean sync + rebuild + regenerate docs (leave BAROTRAUMA_CONTENT_DIR unset)
npm run refresh
npm run refresh -- --pull   # Also fast-forward pull clean upstream repos

# Rebuild local index WITH vanilla Steam Content XMLs (does not dirty tracked docs)
$env:BAROTRAUMA_CONTENT_DIR = "/path/to/Barotrauma/Content"
npm run index

# Verification suite (CI gates)
npm run sync:check          # Exit 2 if local repo HEAD differs from manifest
npm run docs:check          # Exit 1 if generated docs or README managed blocks drifted
npm run typecheck           # tsc --noEmit
npm test                    # 41/41 node:test checks
```

### MCP Client Configuration (`stdio`)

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
        "BASEBAROPLUGIN_REPO_DIR": "/path/to/BaseBaroPlugin",
        "BAROTRAUMA_CONTENT_DIR": "/path/to/Barotrauma/Content"
      }
    }
  }
}
```

## 5. CI/CD & Open Action Items

- **`ci.yml`:** Active and green on Node `24` and `26` (`npm ci`, `ripgrep`, `typecheck`, `test`, conditional `docs:check`).
- **Action Item 1 — Enable Weekly Auto-PRs for `scheduled-docs-update.yml`:**
  - Steps 1–8 succeed end-to-end on GitHub runners; Step 9 (`peter-evans/create-pull-request@v7`) requires the repository permission toggle:
    **Settings → Actions → General → Workflow permissions → check "Allow GitHub Actions to create and approve pull requests"**.
- **Action Item 2 — Version Bump & Tag (Optional):**
  - `CHANGELOG.md` documents `[0.2.0]`, while `package.json` is still `0.1.0`. Bump `package.json` (`0.2.0`) and tag `v0.2.0` if cutting a GitHub Release.
- **Action Item 3 — DLC Content Support (Optional):**
  - Vanilla Steam installs ship `DLC/Home & Harbor/Content/` alongside `Content/`. Extend `BAROTRAUMA_CONTENT_DIR` / `index-xml-defs.ts` to accept multi-path lists if DLC XML definitions are needed.
- **Action Item 4 — Future Commit Email Privacy (Optional):**
  - Existing Git commits carry the author email configured globally on the authoring machine. Consider switching local `git config user.email` to your GitHub `users.noreply.github.com` address for future commits.
- **Action Item 5 — GitHub Actions Node 20 Deprecation Warnings (Low Priority):**
  - Upgrade `actions/checkout@v4`, `actions/setup-node@v4`, and `peter-evans/create-pull-request@v7` when Node 24-native major releases are adopted.

## 6. Extension Checklists

### Adding a New Upstream Repository
1. `src/config.ts` & `.env.example`: add `<name>RepoDir` and env variable.
2. `src/types.ts`: extend `RepoName` (and `SandboxRootName` / `CSharpProjectSide` as needed).
3. `src/utils/path-sandbox.ts`: add root to `KNOWN_ROOTS`.
4. `src/utils/git-info.ts` & `src/scripts/sync-sources.ts`: add repo inspection, pull, diff, and CLI summary.
5. `src/tools/*` & `src/server.ts`: wire sandbox root, `sensitiveRoots`, repo enums, and `get_index_status`.
6. Indexer(s) + `src/scripts/build-index.ts`: add indexing and `meta` commit key.
7. `src/scripts/generate-docs.ts`, `README.md`, `README.zh-CN.md`, `.github/workflows/scheduled-docs-update.yml`, and tests.

### Adding a New MCP Tool
1. Implement `src/tools/<tool-name>.ts` exporting pure `*Impl(...)` + registration helper (sanitize errors via `sanitizeText`).
2. Add metadata entry to `TOOL_CATALOG` in `src/tools/catalog.ts`.
3. Register the tool in `src/server.ts`.
4. Add pure Chinese summary entry to `TOOL_ZH_SUMMARY` in `src/scripts/generate-docs.ts`.
5. Add unit + `InMemoryTransport` tests in `test/tools/tools.test.ts` and `test/integration/mcp-server.test.ts` (update expected tool count).
6. Run `npm run refresh && npm run docs:check && npm run typecheck && npm test`.

### Bumping `SCHEMA_VERSION`
1. Update `SCHEMA_VERSION` and DDL / `FTS_TABLES` in `src/db/schema.ts`.
2. Update `IndexStats` in `src/types.ts` (if table counts changed), `src/scripts/build-index.ts`, `src/scripts/generate-docs.ts`, `src/scripts/refresh.ts`, and `src/tools/get-index-status.ts`.
3. Run `npm run refresh && npm run docs:check && npm run typecheck && npm test`.
