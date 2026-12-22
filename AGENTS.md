# AGENTS.md

## Core Engineering Principle (Shift Left)

遵循Shift Left原则，每当我纠正你的错误或你主动发现问题时，不要仅仅修复当前问题，还要分析错误产生的根本原因，将纠错机制前置到工作流程中，优先通过架构设计、数据结构和类型约束消除错误，其次通过自动化测试、静态检查和前置校验拦截错误，再考虑将经验沉淀至 AGENTS.md 或Skill，在避免过度工程化的前提下，建立能够长期生效、重复执行且可验证的防错机制，尽可能避免同类错误再次发生

## Project Overview

BaroSage is a Node.js-native (`>=22.18.0`, verified on `v26.15.1`) MCP server and auto-updating documentation pipeline covering **Barotrauma**, **LuaCsForBarotraumaPlugin**, **BaroModDoc**, **BaseBaroPlugin**, and optional local vanilla `Content/` XMLs. Zero Bun dependencies.

## Required Verification Gates

Run before declaring work complete or committing:

```powershell
npm run typecheck   # tsc --noEmit (strict, verbatimModuleSyntax, erasableSyntaxOnly)
npm test            # node:test (must stay independent of sibling repos & data/index.db)
npm run sync:check  # Exit 2 if local upstream repo HEAD differs from data/sources-manifest.json
npm run docs:check  # Exit 1 if docs/generated/*.md or README*.md managed blocks drifted
```

> Do **not** run `npm run docs:update` or `npm run refresh` with `BAROTRAUMA_CONTENT_DIR` set when preparing tracked Git changes — that leaks local Steam XML counts into `README*.md`, `docs/generated/`, and `data/sources-manifest.json`. Use `npm run index` alone when rebuilding a local Steam-enriched `data/index.db`.

## Architectural Invariants & Guardrails

1. **Native Node.js TypeScript Only:**
   - Keep `erasableSyntaxOnly: true`, `verbatimModuleSyntax: true`, and explicit `.ts` extensions on relative imports.
   - Use built-in `node:sqlite` (`DatabaseSync` + FTS5), `node:test`, `node:assert/strict`, and `node:http`.
   - Always qualify column names on FTS5 joins (`SELECT t.col FROM base_table t JOIN base_table_fts f ON t.id = f.rowid WHERE base_table_fts MATCH ?`).
2. **Stdio Protocol Purity:**
   - Never call `console.log` inside `src/server.ts`, `src/stdio.ts`, or `src/tools/*` — `stdout` belongs strictly to JSON-RPC stdio transport; log diagnostics to `stderr` (`console.error`).
3. **MCP SDK v2 & Resource URIs:**
   - Use RFC 6570 reserved expansion `{+docPath}` (`barosage://docs/{+docPath}`, `barosage://moddocs/{+docPath}`) for nested slash paths.
   - Keep `[key: string]: unknown` on `McpToolResponse` to satisfy v2 `CallToolResult`.
4. **C# Lexer & Indexer Invariants:**
   - In `src/utils/csharp-lexer.ts`, keep `hasAlternativeBranch` tracking on `#if`/`#elif`/`#else`/`#endif` so single-branch `#if DEBUG` blocks never drift brace depth, and keep Allman-style property lookahead intact (`Item.cs` / `Item.Use` regression tests).
   - Keep `BaroModDoc/BaroAutoDoc/`, Barotrauma third-party `Libraries/` (except `Libraries/BarotraumaLibs/BarotraumaCore`), and LuaCs `Libraries/moonsharp` excluded from `csharp_symbols`.
   - Keep non-`Text` gameplay definitions ranked ahead of `category = 'Text'` / `contentType = 'infotexts'` in `src/tools/search-xml-defs.ts`.
   - Keep `eventprefabs` in `PLURAL_WRAPPER_TAGS` and `jobidentifier` fallback for `TalentTree` in `src/indexers/index-xml-defs.ts`.
5. **Security & Sanitization:**
   - Route all file/directory reads through `MultiRootSandbox` (`realpath` + Windows case-insensitive prefix checks).
   - Keep `sanitizeRemoteUrl()` stripping embedded credentials **and** trailing `.git` suffixes (`actions/checkout@v4` compatibility).
   - Route runtime paths and error messages through `toSafeDisplayPath()` / `sanitizeText()` so host OS absolute paths, tokens, and credentials never leak into MCP responses, `/health`, or tracked manifests.
   - Use `path.join` / `path.resolve` in tests — never hardcode Windows backslash literals that fail on Ubuntu CI.
6. **Documentation, Language & Licensing:**
   - Keep `README.md`, `docs/*.md` (non-`zh-CN`), and `CHANGELOG.md` pure English (only the top `[简体中文]` language switcher link); keep `README.zh-CN.md` and `docs/HANDOVER.zh-CN.md` pure Chinese.
   - Never hand-edit `docs/generated/*.md` or text inside `AUTO-GENERATED` comment markers; update generators / `TOOL_CATALOG` / `TOOL_ZH_SUMMARY` instead and run `npm run docs:update`.
   - Preserve `LICENSE` as the exact standard 21-line MIT License (`Copyright (c) 2026 Zhu555o`, LF) so GitHub detects `spdx_id: "MIT"`.
7. **Upstream Repo Safety:**
   - Treat sibling upstream repositories (`Barotrauma`, `LuaCsForBarotraumaPlugin`, `BaroModDoc`, `BaseBaroPlugin`, `RimSage`) as strictly read-only.
   - Never commit `data/index.db*`, `.env`, secrets, or machine-specific absolute paths.
   - Never run destructive Git operations on unrequested branches or push to remotes without explicit user request.
