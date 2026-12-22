# BaroSage

[English](./README.md) | **简体中文**

BaroSage 是一个基于本地 **Node.js** 运行的 **MCP（模型上下文协议）服务器**，用于检索、浏览并交叉引用 **Barotrauma**、**LuaCsForBarotraumaPlugin**、**BaroModDoc** 与 **BaseBaroPlugin** 的源码、官方模组文档、XML 模式与定义、Lua 钩子、Lua 与 C# 绑定、Harmony 补丁以及控制台命令。

本项目受 [RimSage](https://github.com/realloon/RimSage) 启发，移除了对 Bun 的依赖，完全基于原生 **Node.js（>=22.18，已在 v26.15.1 验证）** 构建（`node:sqlite` + FTS5、`node:test`、原生 TypeScript 类型剥离），升级了 C# 词法分析器以正确处理真实源码（`#if CLIENT`/`SERVER`、注释、原始/插值字符串、分部类），并将 **Barotrauma、LuaCsForBarotraumaPlugin、官方 BaroModDoc 文档与 BaseBaroPlugin 模板** 整合进同一套可交叉检索、可自动更新文档的索引体系中。

> [!WARNING]
> **AI 生成内容警告：** 本项目的代码、测试与文档主要由 AI 辅助工具 **Antigravity**（Google DeepMind 开发的智能体 AI 助手）生成。尽管项目已通过自动化测试、类型检查与文档漂移校验，仍可能存在细微误差或边界缺陷。在生产环境或安全敏感场景使用前，请务必自行审阅代码，并以 Barotrauma 与 LuaCsForBarotraumaPlugin 的上游源码为准进行核实。

## 当前索引状态

<!-- AUTO-GENERATED:START:STATUS -->
| 指标 | 当前快照 |
| --- | --- |
| Barotrauma | `0ff1b799`（v1.15.40.0） |
| LuaCsForBarotraumaPlugin | `0be8b9e8`（游戏 v1.15.4.0，模组 v1.0.0） |
| BaroModDoc | `393fa727` |
| BaseBaroPlugin | `19105acb` |
| 原版 `Content/` XML | 可选（未配置 `BAROTRAUMA_CONTENT_DIR`） |
| 索引总量 | 3,273 个 C# 类型 · 2,618 个 `[Serialize]` 属性 · 72 个 XML 定义 · 71 个 Lua 钩子 · 441 个 Lua 绑定 · 78 个 Harmony 补丁 · 326 条命令 · 252 篇官方模组文档 |
<!-- AUTO-GENERATED:END:STATUS -->

## 可用工具

<!-- AUTO-GENERATED:START:TOOLS -->
| 工具 | 分类 | 用途 |
| --- | --- | --- |
| `search_source` | 源码 | 使用 ripgrep（rg）在 Barotrauma、LuaCsForBarotraumaPlugin、可选原版 Content XML 与文档中执行正则/文本检索，默认排除 .git 及非 BarotraumaCore 的第三方 Libraries/。 |
| `read_file` | 源码 | 通过 MultiRootSandbox 安全读取 Barotrauma、LuaCsForBarotraumaPlugin、原版 Content 或文档中的指定行范围。 |
| `list_directory` | 源码 | 列出沙箱仓库目录中的非隐藏条目（目录优先并按字母排序）；路径为空时列出已配置的全部根目录。 |
| `search_csharp_symbols` | C# | 全文检索 Barotrauma 与 LuaCsForBarotraumaPlugin 中已索引的 C# 类型（类、结构体、接口、枚举、记录、委托）及其成员名。 |
| `read_csharp_symbol` | C# | 从磁盘读取某 C# 类型的全部匹配分部声明（或跨分部提取指定成员），自动汇总长代码块并可附带目标 Harmony 补丁与 Lua 钩子。 |
| `search_xml_defs` | XML | 全文检索已索引的 XML 定义（Barotrauma LocalMods/Data、LuaCs ContentPackageBuilder 以及可选的 BAROTRAUMA_CONTENT_DIR）。 |
| `get_xml_def` | XML | 按精确标识符（忽略大小写）获取原始 XML 定义，包含文件/行号头、引用的钩子以及可选的 variantof/inherit 父链。 |
| `search_xml_schema` | XML | 检索从 Barotrauma C# 源码提取的 [Serialize(...)] XML 属性模式，提供权威属性名、类型、默认值、存档标记与官方说明。 |
| `search_lua_hooks` | LuaCs | 全文检索已索引的 LuaCs 钩子与事件，返回钩子名、运行域、C# IEvent 接口/方法、签名、返回值取消行为、Harmony 目标与源码位置。 |
| `search_lua_bindings` | LuaCs | 检索 LuaCs Lua 全局绑定（关联至 Barotrauma C# 类型）、针对 Barotrauma 方法的 Harmony 补丁以及 Barotrauma/LuaCs 控制台命令。 |
| `search_mod_docs` | 文档 | 全文检索已索引的官方 BaroModDoc 模组文档（ContentTypes、ItemComponents、EventActions、Plugins/Services、Intro 等），返回标题、分类、摘要与 MCP 资源链接。 |
| `get_mod_doc` | 文档 | 读取指定 BaroModDoc 官方 Markdown 文档（支持按路径或标题查找与行范围切片），并附带内部相关文档链接。 |
| `get_index_status` | 元信息 | 检查 SQLite 索引元数据、各表实时行数、BAROTRAUMA_CONTENT_DIR 配置状态，并对比本地 git HEAD 以判断索引是否过期。 |
<!-- AUTO-GENERATED:END:TOOLS -->

完整参数表及自动生成的参考目录位于 [`docs/generated/`](./docs/generated/TOOLS.md)（英文生成文档）。

## 与 RimSage 的主要差异

| 维度 | RimSage | BaroSage |
| --- | --- | --- |
| 运行时 | Bun（`bun:sqlite`、`bun:test`、`Bun.serve`） | Node.js `>=22.18`（`node:sqlite`、`node:test`、`node:http`） |
| MCP SDK | `@modelcontextprotocol/server` v2（Bun） | `@modelcontextprotocol/server` v2 + `@modelcontextprotocol/node` |
| 检索方式 | XML 定义使用 `LIKE '%q%'` | 全部实体表均采用 SQLite **FTS5**（`unicode61`、`bm25()`） |
| C# 解析 | 简单花括号计数（面向反编译代码） | 完整词法分析，兼容注释、字符串、`#if CLIENT/SERVER`、分部类、记录类型、委托 |
| XML 处理 | RimWorld `<Defs>` 的 JSON 转 XML 往返 | 保留原始 `rawXml` 行范围 + 来自 C# `[Serialize]` 的权威属性文档 |
| 跨仓库关联 | 单一游戏仓库 | 统一索引 **Barotrauma + LuaCs + BaroModDoc + BaseBaroPlugin + 可选原版 `Content/`** |
| 文档维护 | 手写 README | 可复现的 `docs/generated/*.md` + `--check` 漂移检测 + CI 工作流 |

## 环境要求

- **Node.js `>=22.18.0`**（已在 Windows 11 的 `v26.15.1` 上验证；**无需**安装 Bun）
- **ripgrep（`rg`）**（需在 `PATH` 中，供 `search_source` 工具使用）
- 本地克隆的源码仓库：
  - `../Barotrauma`（`https://github.com/FakeFishGames/Barotrauma.git`）
  - `../LuaCsForBarotraumaPlugin`（`https://github.com/Luatrauma/LuaCsForBarotraumaPlugin.git`）
  - `../BaroModDoc`（`https://github.com/Regalis11/BaroModDoc.git`）
  - `../BaseBaroPlugin`（`https://github.com/FakeFishGames/BaseBaroPlugin.git`）
  - _（可选）_ 通过 `BAROTRAUMA_CONTENT_DIR` 指定本地 Steam 安装目录中的 `Content/` —— Barotrauma 的 Git 仓库**不包含**原版 `Content/*.xml` 文件。

## 快速开始

```powershell
# 1. 安装依赖
npm install

# 2. （可选）复制 .env.example 为 .env 并配置 BAROTRAUMA_CONTENT_DIR
Copy-Item .env.example .env

# 3. 同步清单、原子重建 SQLite FTS5 索引并自动更新文档
npm run refresh

# 4. 运行类型检查与测试
npm run typecheck
npm test
```

启动服务器：

```powershell
npm start           # stdio 传输（供本地 MCP 客户端使用）
npm run start:http  # Streamable HTTP：http://127.0.0.1:3456/mcp（健康检查：/health）
```

## MCP 客户端配置

### Antigravity / Claude Desktop / Cursor（`stdio` 模式）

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

### Streamable HTTP 模式（`http://127.0.0.1:3456/mcp`）

先运行 `npm run start:http`，再将客户端配置为：

```json
{
  "mcpServers": {
    "barosage": {
      "url": "http://127.0.0.1:3456/mcp"
    }
  }
}
```

> 若本地已安装游戏并希望在 C# `[Serialize]` 属性文档之外同时索引原版 XML 定义，请在 `env` 中追加 `"BAROTRAUMA_CONTENT_DIR": "/path/to/Barotrauma/Content"`。

## 可持续自动更新命令

```powershell
npm run sync              # 根据本地仓库更新 data/sources-manifest.json
npm run sync:check        # 若本地仓库 HEAD 相对清单有变化，返回退出码 2
npm run sync -- --pull    # 仅在工作区干净时执行快进拉取并更新清单
npm run index             # 原子重建 data/index.db（写入临时文件后重命名替换）
npm run docs:update       # 重新生成 docs/generated/*.md 并同步双语 README 受管区块
npm run docs:check        # 若生成文档或 README 受管区块发生漂移，返回退出码 1
npm run refresh           # 依次执行 sync -> index -> docs:update
npm run refresh -- --pull # 完整流程：上游拉取 -> 重建索引 -> 更新文档
```

关于项目交接与维护要点请参阅 [`docs/HANDOVER.zh-CN.md`](./docs/HANDOVER.zh-CN.md)；关于 Windows 任务计划定时更新、GitHub Actions 每周自动 PR 以及常见问题排查，请参阅 [`docs/UPDATING.md`](./docs/UPDATING.md)；架构细节请参阅 [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md)。

## 致谢

- **[RimSage](https://github.com/realloon/RimSage)**（作者：**Vortex**）：BaroSage 的 MCP 架构、工具工作流与核心设计均深受 RimSage 启发，并沿用 RimSage 的原始 **MIT 许可证**。衷心感谢 RimSage 作者打造并开源了如此清晰实用的游戏模组 MCP 服务器。
- **[Barotrauma](https://github.com/FakeFishGames/Barotrauma)**（**FakeFish Games**）：本地索引所引用的游戏源码及 C# XML 序列化属性定义。
- **[LuaCsForBarotraumaPlugin](https://github.com/Luatrauma/LuaCsForBarotraumaPlugin)**（**Luatrauma / Evil Factory** 及贡献者）：本地索引所引用的 Lua/C# 模组框架、钩子、全局绑定与 Harmony 补丁映射。
- **[BaroModDoc](https://github.com/Regalis11/BaroModDoc)**（**Regalis11 / FakeFish Games** 及贡献者）：索引至 `mod_docs` 的官方 Barotrauma 模组开发文档与插件 API 指南。
- **[BaseBaroPlugin](https://github.com/FakeFishGames/BaseBaroPlugin)**（**FakeFish Games / Evil Factory**）：本地索引所引用的官方 C# 插件项目模板、`PluginInfo.xml` 及 MSBuild 配置。
- **Antigravity**（Google DeepMind）：参与辅助完成 BaroSage 的架构设计、代码实现、测试验证与文档编写的智能体 AI 助手。

## 许可证

基于 [MIT 许可证](./LICENSE)（`Copyright (c) 2026 Zhu555o`）发布。
