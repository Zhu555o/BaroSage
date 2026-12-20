# Contributing to BaroSage

Thank you for contributing to BaroSage!

## Development Rules

1. **Zero Bun dependencies** — use Node.js built-ins (`node:sqlite`, `node:test`, `node:assert/strict`, `node:http`, `node:fs/promises`) compatible with Node `>=22.18.0`.
2. **Native TypeScript execution** — keep `erasableSyntaxOnly: true`, `verbatimModuleSyntax: true`, and explicit `.ts` extensions on relative imports.
3. **Never write to `stdout` in MCP server code** — `stdio` transport owns `stdout`; send diagnostics to `stderr` (`console.error`).
4. **Separate pure logic from MCP wiring** — export `*Impl(...)` functions from `src/tools/*.ts` so unit tests stay fast and isolated, and add corresponding entries in `src/tools/catalog.ts`.
5. **Do not hand-edit `docs/generated/*.md`** — update the indexer, catalog, or `src/scripts/generate-docs.ts` and run `npm run docs:update`.
6. **Respect upstream licensing** — never commit copyrighted vanilla Barotrauma `Content/` assets or full source copies into this repository.

## Before Opening a PR

```powershell
npm run typecheck
npm test
npm run docs:check   # when data/index.db is built locally
```

## Updating Tools or Schema

- When adding or modifying an MCP tool, update both the registration in `src/server.ts` and the metadata entry in `src/tools/catalog.ts` so `docs/generated/TOOLS.md` and `README.md` stay accurate.
- When changing SQLite tables or columns in `src/db/schema.ts`, bump `schema_version` metadata in `src/scripts/build-index.ts` and verify FTS5 `MATCH` queries qualify column names on joins.
