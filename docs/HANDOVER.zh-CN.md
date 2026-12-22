# BaroSage 项目交接文档

[English](./HANDOVER.md) | **简体中文**

本文档汇总了 **BaroSage** 的当前项目状态、代码结构、关键技术决策与避坑指南、日常维护与自动更新流程、CI/CD 配置以及待办事项，方便后续维护者无缝接手与扩展。

## 1. 当前项目状态

- **仓库地址：** `https://github.com/Zhu555o/BaroSage`（分支 `main`，MIT 许可证）
- **当前基线：** 已合入 `v0.2.0` 功能（`CHANGELOG.md` 已记录；`package.json` 版本号仍为 `0.1.0`，见第 5 节待办）
- **SQLite FTS5 模式：** `SCHEMA_VERSION = '2'`（`9` 张基础表 + `8` 张外部内容 FTS5 虚表）
- **MCP 能力面：** **13 个工具** + **5 类资源定义**（索引完整 `BaroModDoc` 与生成文档后可枚举 266 个具体资源）
- **传输协议：** `stdio`（`src/stdio.ts`）与仅限本地回环校验的 Streamable HTTP（`src/http.ts`，`/mcp` + `/health`）
- **自动化验证：** `node:test` **41/41 通过**（`10` 个测试套件）；`tsc --noEmit` 零错误；GitHub Actions `ci.yml` 在 Node `24` 与 `26` 上全部通过（运行 `50965727717`）

### 已追踪的上游源码源

| 仓库键名 | 上游地址 | 环境变量 / 默认路径 | 分支 | 当前基线提交 | 核心索引内容 |
| --- | --- | --- | --- | --- | --- |
| `barotrauma` | `https://github.com/FakeFishGames/Barotrauma` | `BAROTRAUMA_REPO_DIR`（`../Barotrauma`） | `master` | `0ff1b799`（`1.15.40.0`） | Shared/Client/Server + DLC + `BarotraumaCore` C#、`[Serialize]` 属性、`DebugConsole` 命令、`LocalMods`/`Data` XML |
| `luacs` | `https://github.com/Luatrauma/LuaCsForBarotraumaPlugin` | `LUACS_REPO_DIR`（`../LuaCsForBarotraumaPlugin`） | `master` | `0be8b9e8`（游戏 `1.15.4.0`，模组 `1.0.0`） | Lua 钩子、`IEvents`、全局绑定、Harmony 补丁、LuaCs 命令、`ContentPackageBuilder` XML |
| `baromoddoc` | `https://github.com/Regalis11/BaroModDoc` | `BAROMODDOC_REPO_DIR`（`../BaroModDoc`） | `main` | `393fa727` | 252 篇官方 `docs/**/*.md` 文档（`ItemComponents`、`EventActions`、`ContentTypes`、`Plugins/Services` API 文档） |
| `basebaroplugin` | `https://github.com/FakeFishGames/BaseBaroPlugin` | `BASEBAROPLUGIN_REPO_DIR`（`../BaseBaroPlugin`） | `master` | `19105acb` | 8 个 C# 模板符号（`ExampleMod.Plugin` S/C/S + `PluginToolbox`）及 2 个 XML 定义（`filelist.xml`、`PluginInfo.xml`） |
| `content` _（可选）_ | 本地 Steam 安装目录 `Content/` | `BAROTRAUMA_CONTENT_DIR`（CI 中不设置） | — | — | 629 个原版 XML 文件（本地索引时约 `161,928` 条 `xml_defs`，含 14 种语言 `infotexts`） |

### CI 干净基线快照数量（未配置 Steam `Content/`）

| 数据表 | 数量 |
| --- | ---: |
| `csharp_symbols` | `3,273`（含 `BaseBaroPlugin` `+8`） |
| `xml_serialize_props` | `2,618`（含 `1,790` 条官方 `description:` 说明） |
| `xml_defs` | `72`（`45` 条 Barotrauma + `25` 条 LuaCs + `2` 条 BaseBaroPlugin） |
| `lua_hooks` | `71` |
| `lua_globals` | `441` |
| `harmony_patches` | `78` |
| `console_commands` | `326`（`315` 条 Barotrauma + `11` 条 LuaCs） |
| `mod_docs` | `252` |

## 2. 代码目录与职责地图

| 路径 | 职责说明 |
| --- | --- |
| `src/config.ts`、`src/types.ts` | 环境/路径配置（`loadConfig`）及统一类型契约（全部行号均为 1-based 闭区间） |
| `src/db/schema.ts` | `node:sqlite`（`DatabaseSync`）、`SCHEMA_VERSION = '2'`、9 张基础表 + 8 张 FTS5 虚表、保存点事务 `withTransaction`、原子建库 `atomicBuildDatabase` |
| `src/utils/csharp-lexer.ts` | C# 状态机词法分析器（支持注释、各类原始/插值字符串、`#if`/`#elif`/`#else`/`#endif`、Allman 花括号与属性、长代码块摘要） |
| `src/utils/path-sandbox.ts` | `MultiRootSandbox`，管理 `barotrauma:`、`luacs:`、`baromoddoc:`、`basebaroplugin:`、`content:`、`docs:`（含 `realpath` 防符号链接逃逸与 Windows 忽略大小写校验） |
| `src/utils/fts.ts` | 安全的 FTS5 查询构造器（`buildFtsQuery`）与 `escapeLikePattern` 回退转义 |
| `src/utils/git-info.ts` | 读取 Git 元数据、`.csproj` `<Version>` 与 `filelist.xml` 版本信息，生成可移植相对路径清单 |
| `src/utils/sanitize.ts` | `sanitizeRemoteUrl`（剥离凭据与末尾 `.git`）、`sanitizeText`（脱敏 URL 凭据、令牌与宿主机根路径前缀）、`toSafeDisplayPath` |
| `src/utils/mcp-response.ts`、`src/utils/format.ts` | `textResponse`、`errorResponse` 及字节/行数截断与格式化工具 |
| `src/indexers/index-csharp.ts` | 索引 Barotrauma + DLC + `BarotraumaCore` + LuaCs + `BaseBaroPlugin` 的 C# 类型、`[Serialize]` 属性与 `DebugConsole` 命令 |
| `src/indexers/index-xml-defs.ts` | 容错原始 XML 索引器（`filelist.xml`、`<Override>`、`EventPrefabs`、`TalentTree jobidentifier`、`variantof`、`infotexts`、`<hook>`） |
| `src/indexers/index-luacs.ts` | 索引 `IEvents`、`RegisterLuaEventAlias`、`DefaultHook.lua`、Lua 全局绑定/限制、Harmony 补丁与 LuaCs 命令 |
| `src/indexers/index-mod-docs.ts` | 索引 `BaroModDoc/docs/**/*.md`（frontmatter/H1/文件名标题、`Plugins/Services` 分类、内部相对链接、忽略代码块内 `#` 注释） |
| `src/tools/catalog.ts` | `TOOL_CATALOG`（13 个工具）与 `RESOURCE_CATALOG`（5 类资源）的单一真值来源 |
| `src/tools/*.ts` | 13 个模块化 MCP 工具（纯逻辑 `*Impl` 与 SDK 注册解耦） |
| `src/server.ts`、`src/stdio.ts`、`src/http.ts` | 惰性 `createServer(ctx?)`、`serveStdio`、`toNodeHandler(createMcpHandler(...))`（强制本地 Host/Origin 校验） |
| `src/scripts/sync-sources.ts` | 同步清单并对 4 个 Git 仓库执行保护未提交改动的 `git pull --ff-only --no-recurse-submodules` |
| `src/scripts/build-index.ts` | 原子离线建库脚本，串联 4 个索引器并写入 `meta` 元数据 |
| `src/scripts/generate-docs.ts` | 确定性文档生成器与 `--check` 漂移检测（同步 `docs/generated/*.md`、`README.md`、`README.zh-CN.md`、`data/history.json`） |
| `src/scripts/refresh.ts` | 一体化编排脚本（`sync` → `index` → `docs:update`，支持 `--pull`、`--skip-sync`、`--check`） |
| `test/` | `node:test` 测试集（`utils/core-utils`、`utils/sanitize`、`indexers/indexers`、`tools/tools`、`integration/mcp-server`），不依赖外部仓库或本地 `data/index.db` |
| `docs/generated/` | 自动生成的目录文档（`TOOLS`、`LUA_HOOKS`、`LUA_GLOBALS`、`HARMONY_PATCHES`、`XML_SCHEMA_CATALOG`、`CONSOLE_COMMANDS`、`MOD_DOCS_INDEX`、`INDEX_REPORT`） |
| `data/` | 追踪 `sources-manifest.json` 与 `history.json`；忽略 `index.db*` |
| `.github/workflows/` | `ci.yml`（Node 24/26 矩阵）与 `scheduled-docs-update.yml`（每周浅克隆 + 刷新 + 自动 PR 模板） |

## 3. 关键技术决策与避坑指南

1. **零 Bun 依赖，原生 Node.js 运行 TypeScript（`>=22.18.0`，已在 `v26.15.1` 验证）：**
   - 直接使用内置 `node:sqlite`（`DatabaseSync`，支持 FTS5）、`node:test`、`node:assert/strict` 与 `node:http`。
   - 保持 `erasableSyntaxOnly: true`、`verbatimModuleSyntax: true`，且相对导入必须显式携带 `.ts` 扩展名。
   - FTS5 联表查询时必须为同名列加上表别名前缀（例如 `SELECT d.docPath FROM mod_docs d JOIN mod_docs_fts f ON d.id = f.rowid WHERE mod_docs_fts MATCH ?`）。
   - 严禁在 `src/server.ts`、`src/stdio.ts`、`src/tools/*` 中使用 `console.log` —— `stdout` 归 `stdio` 协议独占。
2. **C# 词法分析器单分支 `#if` 深度与 Allman 属性（`src/utils/csharp-lexer.ts`）：**
   - `Item.cs` 等文件中存在拆分的单分支 `#if DEBUG` 包裹 `try {` 与 `} catch { }`；已通过 `hasAlternativeBranch` 标记修复，确保 `#endif` **仅在**存在 `#elif`/`#else` 时回退对齐 `maxBranchDepth`。
   - `extractCSharpMembers` 已兼容 Allman 风格属性（`{` 或 `=>` 位于下一非空非指令行，支持泛型如 `Dictionary<string, int>`）。全量扫描 Barotrauma 与 LuaCs 全部 `.cs` 文件最终花括号深度均为 `0`。
3. **MCP SDK v2 嵌套路径资源模板（`{+docPath}`）：**
   - `@modelcontextprotocol/server` v2 的 `UriTemplate` 对普通 `{docPath}` 无法匹配包含 `/` 的嵌套路径，必须使用 RFC 6570 保留扩展 `{+docPath}`（`barosage://docs/{+docPath}`、`barosage://moddocs/{+docPath}`）。
   - `McpToolResponse` 保留 `[key: string]: unknown` 以兼容 v2 `CallToolResult`。
4. **有意排除的索引范围：**
   - `BaroModDoc/BaroAutoDoc/`（Roslyn 文档生成工具）不进入 `csharp_symbols`，避免污染 Barotrauma API 搜索结果；如需查看可通过 `baromoddoc:` 只读访问。
   - Barotrauma 第三方 `Libraries/` 默认排除，仅保留 `Libraries/BarotraumaLibs/BarotraumaCore`。
   - LuaCs 未初始化的子模块 `Libraries/moonsharp` 自动跳过（`--no-recurse-submodules`，CI 中设置 `submodules: false`）。
5. **本地 Steam `Content/` 索引与 CI 干净文档分离：**
   - **不要**在设置了 `BAROTRAUMA_CONTENT_DIR` 的环境中运行 `npm run docs:update` / `npm run refresh` 后直接提交 `README*.md`、`docs/generated/` 或 `data/sources-manifest.json`，否则会把本机 Steam XML 统计写入 Git。
   - 正确做法：更新受追踪文档时运行不带 `BAROTRAUMA_CONTENT_DIR` 的 `npm run refresh`；仅供本机 MCP 查询时单独运行带 `BAROTRAUMA_CONTENT_DIR` 的 `npm run index`。
6. **XML 玩法定义优先排序（`src/tools/search-xml-defs.ts`）：**
   - 原版多语言文本条目以 `category = 'Text'`、`contentType = 'infotexts'` 入库，搜索时已将非 `Text` 玩法定义排在 14 种语言本地化文本之前（覆盖浏览、FTS5 与 `LIKE` 回退路径）。
   - 已将 `eventprefabs` 加入 `PLURAL_WRAPPER_TAGS` 以拆分 `ScriptedEvent`，并为 `TalentTree` 增加 `jobidentifier` 标识符回退。
7. **脱敏与隐私保障（`src/utils/sanitize.ts`）：**
   - `sanitizeRemoteUrl()` 会剥离凭据并去掉末尾 `.git`，消除本地 `git clone` 与 `actions/checkout@v4` 之间的伪差异。
   - `sanitizeText()` 与 `toSafeDisplayPath()` 统一脱敏令牌及宿主机绝对路径（覆盖 MCP 响应、`barosage://status`、`barosage://docs/index`、`/health` 与错误消息）。
   - 测试代码中应使用 `path.join` / `path.resolve` 构造路径，避免 Windows 反斜杠字面量导致 Linux CI 失败。
8. **许可证与纯语言文档规范：**
   - `LICENSE` 必须保持标准 21 行 MIT 文本（`Copyright (c) 2026 Zhu555o`，LF 换行），确保 GitHub 准确识别 `spdx_id: "MIT"`。
   - `README.md` 与 `docs/*.md`（不含 `*.zh-CN.md`）保持纯英文；`README.zh-CN.md` 与 `docs/HANDOVER.zh-CN.md` 保持纯中文。
   - 请勿手改 `docs/generated/*.md` 或 `AUTO-GENERATED` 注释标记之间的内容。

## 4. 运维与可持续更新手册

### 常用维护命令

```powershell
# CI 干净同步 + 重建索引 + 更新文档（不要设置 BAROTRAUMA_CONTENT_DIR）
npm run refresh
npm run refresh -- --pull   # 附带快进拉取工作区干净的上游仓库

# 为本机 MCP 构建包含原版 Steam Content XML 的索引（不污染已追踪文档）
$env:BAROTRAUMA_CONTENT_DIR = "/path/to/Barotrauma/Content"
npm run index

# 验证门禁
npm run sync:check          # 本地仓库 HEAD 与清单不一致时退出码 2
npm run docs:check          # 生成文档或 README 受管区块漂移时退出码 1
npm run typecheck           # tsc --noEmit
npm test                    # 41/41 node:test 测试
```

### MCP 客户端配置模板（`stdio`）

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

## 5. CI/CD 状态与后续待办

- **`ci.yml`：** Node `24` 与 `26` 矩阵已全绿（`npm ci`、`ripgrep`、`typecheck`、`test`、条件 `docs:check`）。
- **待办 1 —— 开启每周自动 PR 权限：**
  - `scheduled-docs-update.yml` 第 1–8 步在 GitHub runner 上均已验证通过；第 9 步（`peter-evans/create-pull-request@v7`）需在仓库中手动开启：
    **Settings → Actions → General → Workflow permissions → 勾选 "Allow GitHub Actions to create and approve pull requests"**。
- **待办 2 —— 版本号与标签（可选）：**
  - `CHANGELOG.md` 已记录 `[0.2.0]`，而 `package.json` 仍为 `0.1.0`；如需发布 Release，可同步升至 `0.2.0` 并打标签 `v0.2.0`。
- **待办 3 —— DLC Content 目录支持（可选）：**
  - 本地 Steam 安装中还包含 `DLC/Home & Harbor/Content/`；如需一并索引 DLC XML，可扩展 `BAROTRAUMA_CONTENT_DIR` / `index-xml-defs.ts` 支持多路径配置。
- **待办 4 —— 提交邮箱隐私（可选）：**
  - 既有 Git 提交使用了开发机全局配置的邮箱；建议后续提交将 `git config user.email` 切换为 GitHub 提供的 `users.noreply.github.com` 隐私邮箱。
- **待办 5 —— GitHub Actions Node 20 弃用提示（低优先级）：**
  - 后续可按需升级 `actions/checkout@v4`、`actions/setup-node@v4` 与 `peter-evans/create-pull-request@v7` 至原生支持 Node 24 的主版本。

## 6. 扩展检查清单

### 新增上游仓库
1. `src/config.ts` 与 `.env.example`：新增 `<name>RepoDir` 及环境变量。
2. `src/types.ts`：扩展 `RepoName`（以及按需扩展 `SandboxRootName` / `CSharpProjectSide`）。
3. `src/utils/path-sandbox.ts`：将新根目录加入 `KNOWN_ROOTS`。
4. `src/utils/git-info.ts` 与 `src/scripts/sync-sources.ts`：补充检查、拉取、差异对比与 CLI 摘要。
5. `src/tools/*` 与 `src/server.ts`：接入沙箱根、`sensitiveRoots`、枚举与 `get_index_status`。
6. 索引器与 `src/scripts/build-index.ts`：加入索引逻辑与 `meta` 提交键。
7. `src/scripts/generate-docs.ts`、`README.md`、`README.zh-CN.md`、`.github/workflows/scheduled-docs-update.yml` 及对应测试。

### 新增 MCP 工具
1. 新增 `src/tools/<tool-name>.ts`，导出纯逻辑 `*Impl(...)` 与注册函数（错误信息统一通过 `sanitizeText` 脱敏）。
2. 在 `src/tools/catalog.ts` 的 `TOOL_CATALOG` 中补充元数据。
3. 在 `src/server.ts` 中注册工具。
4. 在 `src/scripts/generate-docs.ts` 的 `TOOL_ZH_SUMMARY` 中补充纯中文说明。
5. 在 `test/tools/tools.test.ts` 与 `test/integration/mcp-server.test.ts` 中添加单元测试与 `InMemoryTransport` 集成测试（同步更新预期工具数量）。
6. 执行 `npm run refresh && npm run docs:check && npm run typecheck && npm test`。

### 升级 `SCHEMA_VERSION`
1. 在 `src/db/schema.ts` 中更新 `SCHEMA_VERSION`、表结构 DDL 与 `FTS_TABLES`。
2. 按需同步 `src/types.ts` 中的 `IndexStats`、`src/scripts/build-index.ts`、`src/scripts/generate-docs.ts`、`src/scripts/refresh.ts` 及 `src/tools/get-index-status.ts`。
3. 执行 `npm run refresh && npm run docs:check && npm run typecheck && npm test`。
