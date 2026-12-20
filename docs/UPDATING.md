# Sustainable Updating & Auto-Generated Docs Guide

BaroSage is designed so upstream updates to **Barotrauma**, **LuaCsForBarotraumaPlugin**, or your local vanilla `Content/` folder never leave documentation stale.

## Source of Truth

1. `data/sources-manifest.json` — tracked snapshot of upstream repo URLs, branches, commit SHAs, commit dates, Barotrauma `.csproj` `<Version>`, LuaCs `filelist.xml` `gameversion`/`modversion`, and optional `content` XML count.
2. `data/index.db` — gitignored SQLite + FTS5 index built atomically from the local repos.
3. `data/history.json` — deduplicated history log appended only when commits or table counts actually change.
4. `docs/generated/*.md` & `README.md` managed blocks — **100% deterministic** outputs derived from `data/index.db` and `src/tools/catalog.ts`.

> **Note:** Git tags in `FakeFishGames/Barotrauma` can lag behind `.csproj` `<Version>`, so BaroSage tracks **both** the exact HEAD commit SHA and `<Version>`.

## Day-to-Day Commands

| Command | Behavior |
| --- | --- |
| `npm run sync` | Inspects local repos and updates `data/sources-manifest.json` |
| `npm run sync:check` | Read-only check; exits **`2`** if local repo HEAD differs from manifest |
| `npm run sync -- --pull` | Runs `git pull --ff-only --no-recurse-submodules` on clean repos, then updates manifest |
| `npm run index` | Atomically rebuilds `data/index.db` (`.tmp` → rename) |
| `npm run docs:update` | Regenerates `docs/generated/*.md`, updates `README.md` markers, appends `data/history.json` if changed |
| `npm run docs:check` | Drift check (CI gate); exits **`1`** if any generated doc or `README.md` block is out of date |
| `npm run refresh` | Runs `sync` → `index` → `docs:update` in sequence |
| `npm run refresh -- --pull` | Full update: fast-forward pull → rebuild index → regenerate docs |
| `npm run refresh -- --check` | Verifies both manifest and generated docs are fresh (exits `1` if stale) |
| `npm run refresh -- --skip-sync` | Rebuild index & docs from current repos without modifying manifest |

### Safety Guarantees on `--pull`

- Checks `git status --porcelain --ignore-submodules=all` before pulling; **never** overwrites uncommitted local edits.
- Passes `--no-recurse-submodules` so LuaCs's optional `Libraries/moonsharp` submodule never blocks updates.
- Offline or diverged branches emit a `WARN:` to `stderr` instead of corrupting the repo.

## Managed `README.md` Markers

Only text between these HTML comments is rewritten by `docs:update`:

- `<!-- AUTO-GENERATED:START:STATUS -->` … `<!-- AUTO-GENERATED:END:STATUS -->`
- `<!-- AUTO-GENERATED:START:TOOLS -->` … `<!-- AUTO-GENERATED:END:TOOLS -->`

All hand-written prose outside those blocks is preserved untouched.

## Adding or Updating Vanilla `Content/` XMLs

Barotrauma's git repository does not ship vanilla `Content/*.xml`. Whenever Barotrauma updates on Steam:

1. Point `BAROTRAUMA_CONTENT_DIR` in `.env` (or environment) to your Steam install's `Content/` folder.
2. Run `npm run refresh` (no `--pull` needed if only `Content/` changed).
3. `data/sources-manifest.json` records the updated XML file count, and `get_index_status` immediately reflects the new state.

## Automation Options

### 1. Windows Task Scheduler (Local Weekly Refresh)

Create a weekly task running PowerShell:

```powershell
pwsh -NoProfile -Command "Set-Location /path/to/BaroSage; npm run refresh -- --pull"
```

Afterwards, check `git status` and `docs/generated/INDEX_REPORT.md` to review deltas vs the prior snapshot.

### 2. GitHub Actions (Automated Weekly PR)

Two workflows are provided in `.github/workflows/`:

- `ci.yml` — runs `npm ci`, `npm run typecheck`, `npm test`, and verifies docs consistency on push/PR.
- `scheduled-docs-update.yml` — weekly cron (`workflow_dispatch` enabled) that shallow-clones upstream `Barotrauma` and `LuaCsForBarotraumaPlugin`, runs `npm run refresh`, and opens a PR if `docs/generated/`, `README.md`, `data/sources-manifest.json`, or `data/history.json` changed.

## 中文快速维护提示

每次 Barotrauma 或 LuaCs 更新后，只需执行一条命令：

```powershell
npm run refresh -- --pull
```

如果本地仓库有未提交修改或处于离线状态，脚本会安全跳过 `git pull` 并给出 `WARN` 提示；查看 `docs/generated/INDEX_REPORT.md` 即可看到与上一版本快照的数量变化对比。
