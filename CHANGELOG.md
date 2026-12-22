# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.0] - 2026-12-22

### Added

- **BaroModDoc integration** (`BAROMODDOC_REPO_DIR`, `baromoddoc:` sandbox root): schema v2 `mod_docs` + `mod_docs_fts` SQLite tables indexing official `docs/**/*.md` guides, `ItemComponents`, `EventActions`, `ContentTypes`, and `Plugins/Services` API docs (keeping `BaroAutoDoc/` out of `csharp_symbols`).
- **BaseBaroPlugin integration** (`BASEBAROPLUGIN_REPO_DIR`, `basebaroplugin:` sandbox root): indexes official plugin template C# files (`BasePluginShared`, `BasePluginClient`, `BasePluginServer`, `BasePluginToolbox`) and `ContentPackageBuilder/*.xml` (`filelist.xml`, `PluginInfo.xml`).
- 2 new MCP tools (`search_mod_docs`, `get_mod_doc`) and 2 new MCP resources (`barosage://moddocs/index`, `barosage://moddocs/{+docPath}`) — now **13 tools** and **5 resources**.
- Deterministic `docs/generated/MOD_DOCS_INDEX.md` catalog, expanded `sync-sources.ts` / `generate-docs.ts` / `INDEX_REPORT.md` / `README*.md` / `scheduled-docs-update.yml` covering all 4 upstream git repositories.

## [0.1.0] - 2026-12-20

### Added

- Node.js-native MCP server (`>=22.18`, verified on `v26.15.1`) using `@modelcontextprotocol/server` v2, `@modelcontextprotocol/node`, `zod/v4`, and `fast-xml-parser` v5.
- Atomic SQLite + FTS5 index schema (`meta`, `csharp_symbols`, `xml_serialize_props`, `xml_defs`, `lua_hooks`, `lua_globals`, `harmony_patches`, `console_commands`) with safe `buildFtsQuery()` helper.
- Multi-root `PathSandbox` supporting `barotrauma:`, `luacs:`, `content:`, and `docs:` scopes with `realpath` symlink checks and Windows case-insensitive prefix validation.
- Real-world C# lexer (`src/utils/csharp-lexer.ts`) handling comments, verbatim/interpolated/raw strings, `#if CLIENT`/`SERVER`/`#else` brace-depth preservation, Allman namespaces/types, `record`/`delegate`/nested types, and large-file summarization.
- Cross-repo indexers for Barotrauma (incl. DLC + `BarotraumaCore`), LuaCsForBarotraumaPlugin (hooks, globals, Harmony patches, commands), and XML defs/schemas (optional `BAROTRAUMA_CONTENT_DIR`).
- 11 MCP tools and 3 MCP resources (`barosage://status`, `barosage://docs/index`, `barosage://docs/{+docPath}`) served over both `stdio` and localhost-validated Streamable HTTP (`/mcp`, `/health`).
- Sustainable update pipeline (`sync-sources.ts`, `build-index.ts`, `generate-docs.ts`, `refresh.ts`), deterministic `docs/generated/*.md`, managed `README.md` blocks, snapshot history tracking, and GitHub Actions CI + scheduled docs-update workflows.
