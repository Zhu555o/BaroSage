import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { after, before, describe, it } from 'node:test'
import { loadConfig, type BaroSageConfig } from '../../src/config.ts'
import { initSchema, openDatabase, rebuildFts, setMeta } from '../../src/db/schema.ts'
import { getIndexStatusImpl } from '../../src/tools/get-index-status.ts'
import { getModDocImpl } from '../../src/tools/get-mod-doc.ts'
import { getXmlDefImpl } from '../../src/tools/get-xml-def.ts'
import { listDirectoryImpl } from '../../src/tools/list-directory.ts'
import { readCSharpSymbolImpl } from '../../src/tools/read-csharp-symbol.ts'
import { readFileImpl } from '../../src/tools/read-file.ts'
import { searchCSharpSymbolsImpl } from '../../src/tools/search-csharp-symbols.ts'
import { searchLuaBindingsImpl } from '../../src/tools/search-lua-bindings.ts'
import { searchLuaHooksImpl } from '../../src/tools/search-lua-hooks.ts'
import { searchModDocsImpl } from '../../src/tools/search-mod-docs.ts'
import { searchSourceImpl } from '../../src/tools/search-source.ts'
import { searchXmlDefsImpl } from '../../src/tools/search-xml-defs.ts'
import { searchXmlSchemaImpl } from '../../src/tools/search-xml-schema.ts'
import { MultiRootSandbox } from '../../src/utils/path-sandbox.ts'

function writeFixture(base: string, relPath: string, content: string | Buffer): void {
  const full = join(base, relPath)
  mkdirSync(join(full, '..'), { recursive: true })
  writeFileSync(full, content)
}

function getText(res: { content: Array<{ text: string }> }): string {
  return res.content[0]?.text ?? ''
}

describe('MCP tool implementations', () => {
  let rootDir: string
  let btDir: string
  let luacsDir: string
  let modDocDir: string
  let basePluginDir: string
  let contentDir: string
  let docsDir: string
  let dataDir: string
  let config: BaroSageConfig
  let configNoContent: BaroSageConfig
  let sandbox: MultiRootSandbox
  let sandboxNoContent: MultiRootSandbox
  let db: DatabaseSync

  before(() => {
    rootDir = mkdtempSync(join(tmpdir(), 'barosage-tools-test-'))
    btDir = join(rootDir, 'Barotrauma')
    luacsDir = join(rootDir, 'LuaCs')
    modDocDir = join(rootDir, 'BaroModDoc')
    basePluginDir = join(rootDir, 'BaseBaroPlugin')
    contentDir = join(rootDir, 'Content')
    docsDir = join(rootDir, 'docs')
    dataDir = join(rootDir, 'data')

    mkdirSync(btDir, { recursive: true })
    mkdirSync(luacsDir, { recursive: true })
    mkdirSync(modDocDir, { recursive: true })
    mkdirSync(basePluginDir, { recursive: true })
    mkdirSync(contentDir, { recursive: true })
    mkdirSync(docsDir, { recursive: true })
    mkdirSync(dataDir, { recursive: true })

    // Barotrauma C# multi-partial Reactor fixture
    const reactorShared = [
      'namespace Barotrauma.Items.Components',
      '{',
      '    /// <summary>Shared nuclear reactor.</summary>',
      '    public partial class Reactor : Powered',
      '    {',
      '        [Serialize(100f, IsSaveable.Yes, description: "Meltdown delay seconds")]',
      '        public float MeltDownDelay { get; set; }',
      '',
      '        /// <summary>Starts or stops fission.</summary>',
      '        [Editable]',
      '        public void UpdateReactor(float deltaTime)',
      '        {',
      '            // body line 1',
      '            // body line 2',
      '            // body line 3',
      '            // body line 4',
      '            // body line 5',
      '            // body line 6',
      '            // body line 7',
      '            // body line 8',
      '            // body line 9',
      '            // body line 10',
      '        }',
      '    }',
      '}',
    ].join('\n')

    const reactorClient = [
      'namespace Barotrauma.Items.Components',
      '{',
      '    public partial class Reactor : Powered',
      '    {',
      '        public void DrawHUD()',
      '        {',
      '            // client rendering',
      '        }',
      '    }',
      '}',
    ].join('\n')

    const reactorServer = [
      'namespace Barotrauma.Items.Components',
      '{',
      '    public partial class Reactor : Powered',
      '    {',
      '        public void ServerSync()',
      '        {',
      '            // server sync',
      '        }',
      '    }',
      '}',
    ].join('\n')

    writeFixture(btDir, 'Barotrauma/BarotraumaShared/SharedSource/Items/Components/Reactor.cs', reactorShared)
    writeFixture(btDir, 'Barotrauma/BarotraumaClient/ClientSource/Items/Components/Reactor.cs', reactorClient)
    writeFixture(btDir, 'Barotrauma/BarotraumaServer/ServerSource/Items/Components/Reactor.cs', reactorServer)
    writeFixture(btDir, 'Libraries/BarotraumaLibs/BarotraumaCore/CoreHelper.cs', 'public class CoreHelper { /* UNIQUE_MARKER_CORE */ }\n')
    writeFixture(btDir, 'Libraries/VendoredLib/Vendor.cs', 'public class Vendor { /* UNIQUE_MARKER_VENDOR */ }\n')
    writeFixture(btDir, '.hidden', 'secret\n')
    writeFixture(btDir, 'empty.txt', '')
    writeFixture(btDir, 'binary.bin', Buffer.from([0x41, 0x42, 0x00, 0x43]))
    writeFixture(btDir, 'numbered.txt', Array.from({ length: 10 }, (_, i) => `line-${i + 1}`).join('\n'))

    writeFixture(luacsDir, 'SharedProject/SharedSource/Events.cs', 'public class Events { /* CASE_Token_Luacs */ }\n')
    writeFixture(luacsDir, 'Libraries/moonsharp/Interp.cs', 'public class Interp { /* UNIQUE_MARKER_MOONSHARP */ }\n')
    writeFixture(modDocDir, 'docs/ItemComponents/Reactor.md', '# Reactor\nOfficial nuclear reactor reference.\n')
    writeFixture(basePluginDir, 'SharedProject/SharedSource/Plugin.cs', 'namespace ExampleMod { public partial class Plugin { /* BASE_PLUGIN_MARKER */ } }\n')
    writeFixture(contentDir, 'Items/tools.xml', '<Items><Item identifier="weldingtool" /></Items>\n')
    writeFixture(docsDir, 'ARCHITECTURE.md', '# Architecture\nDetails here.\n')
    writeFixture(docsDir, 'generated/TOOLS.md', '# Tools\nGenerated catalog.\n')
    writeFixture(docsDir, '.dotdir/ignored.md', '# Ignored\n')

    // Alphabetical / dir-first fixture
    writeFixture(join(btDir, 'dirtest'), 'b-file.txt', 'b')
    writeFixture(join(btDir, 'dirtest'), 'a-file.txt', 'a')
    writeFixture(join(btDir, 'dirtest'), 'z-dir/inner.txt', 'z')
    writeFixture(join(btDir, 'dirtest'), 'm-dir/inner.txt', 'm')
    writeFixture(join(btDir, 'dirtest'), '.secretfile', 'x')

    config = loadConfig({
      projectRoot: rootDir,
      barotraumaRepoDir: btDir,
      luacsRepoDir: luacsDir,
      baroModDocRepoDir: modDocDir,
      baseBaroPluginRepoDir: basePluginDir,
      barotraumaContentDir: contentDir,
      dataDir,
      docsDir,
    })

    configNoContent = loadConfig({
      projectRoot: rootDir,
      barotraumaRepoDir: btDir,
      luacsRepoDir: luacsDir,
      baroModDocRepoDir: modDocDir,
      baseBaroPluginRepoDir: basePluginDir,
      barotraumaContentDir: null,
      dataDir,
      docsDir,
    })

    sandbox = new MultiRootSandbox({
      barotrauma: btDir,
      luacs: luacsDir,
      baromoddoc: modDocDir,
      basebaroplugin: basePluginDir,
      content: contentDir,
      docs: docsDir,
    })

    sandboxNoContent = new MultiRootSandbox({
      barotrauma: btDir,
      luacs: luacsDir,
      baromoddoc: modDocDir,
      basebaroplugin: basePluginDir,
      docs: docsDir,
    })

    db = openDatabase(':memory:')
    initSchema(db)
    setMeta(db, 'schema_version', '2')
    setMeta(db, 'indexed_at', '2026-12-20T12:00:00.000Z')
    setMeta(db, 'barotrauma_commit', '11111111aaaa')
    setMeta(db, 'barotrauma_version', '1.15.40.0')
    setMeta(db, 'luacs_commit', '22222222bbbb')
    setMeta(db, 'luacs_game_version', '1.15.4.0')
    setMeta(db, 'baromoddoc_commit', '33333333cccc')
    setMeta(db, 'basebaroplugin_commit', '44444444dddd')
    setMeta(db, 'content_configured', 'true')

    const insertSym = db.prepare(`
      INSERT INTO csharp_symbols (
        repo, project, side, realm, namespace, typeName, fullName, kind,
        filePath, startLine, endLine, isPartial, baseTypesJson, attributesJson,
        docSummary, membersJson, memberNamesText
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    insertSym.run(
      'barotrauma', 'shared', 'shared', 'shared', 'Barotrauma.Items.Components', 'Reactor',
      'Barotrauma.Items.Components.Reactor', 'class',
      'Barotrauma/BarotraumaShared/SharedSource/Items/Components/Reactor.cs', 4, 24, 1,
      '["Powered","ItemComponent"]', '[]', 'Shared nuclear reactor.', '[]', 'MeltDownDelay UpdateReactor',
    )
    insertSym.run(
      'barotrauma', 'shared', 'shared', 'shared', 'Barotrauma.Items.Components', 'Powered',
      'Barotrauma.Items.Components.Powered', 'class',
      'Barotrauma/BarotraumaShared/SharedSource/Items/Components/Powered.cs', 1, 10, 0,
      '["ItemComponent"]', '[]', 'Powered component base.', '[]', 'Power',
    )
    insertSym.run(
      'barotrauma', 'shared', 'shared', 'shared', 'Barotrauma.Items.Components', 'ReactorBase',
      'Barotrauma.Items.Components.ReactorBase', 'class',
      'Barotrauma/BarotraumaShared/SharedSource/Items/ReactorBase.cs', 1, 10, 0,
      '["Powered"]', '[]', 'Abstract reactor base.', '[]', 'MaxPowerOutput',
    )
    insertSym.run(
      'barotrauma', 'client', 'client', 'client', 'Barotrauma.Items.Components', 'Reactor',
      'Barotrauma.Items.Components.Reactor', 'class',
      'Barotrauma/BarotraumaClient/ClientSource/Items/Components/Reactor.cs', 3, 9, 1,
      '["Powered"]', '[]', null, '[]', 'DrawHUD',
    )
    insertSym.run(
      'barotrauma', 'server', 'server', 'server', 'Barotrauma.Items.Components', 'Reactor',
      'Barotrauma.Items.Components.Reactor', 'class',
      'Barotrauma/BarotraumaServer/ServerSource/Items/Components/Reactor.cs', 3, 9, 1,
      '["Powered"]', '[]', null, '[]', 'ServerSync',
    )
    insertSym.run(
      'barotrauma', 'shared', 'shared', 'shared', 'Barotrauma.Events', 'SayAction',
      'Barotrauma.Events.SayAction', 'class',
      'Barotrauma/BarotraumaShared/SharedSource/Events/EventActions/SayAction.cs', 1, 20, 0,
      '["EventAction"]', '[]', 'Displays dialogue.', '[]', 'Message',
    )
    insertSym.run(
      'luacs', 'shared', 'shared', 'shared', 'Barotrauma.LuaCs', 'LuaGame',
      'Barotrauma.LuaCs.LuaGame', 'class',
      'SharedProject/SharedSource/Events.cs', 1, 1, 0,
      '[]', '[]', 'Lua Game helper.', '[]', 'SendMessage',
    )
    insertSym.run(
      'basebaroplugin', 'BasePluginShared', 'BasePluginShared', 'shared', 'ExampleMod', 'Plugin',
      'ExampleMod.Plugin', 'class',
      'SharedProject/SharedSource/Plugin.cs', 1, 1, 1,
      '["IBarotraumaPlugin"]', '[]', 'Template plugin entrypoint.', '[]', 'Init Dispose',
    )

    const insertProp = db.prepare(`
      INSERT INTO xml_serialize_props (
        repo, ownerType, ownerFullName, memberName, memberType, xmlName,
        defaultValue, isSaveable, description, filePath, line, realm
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    insertProp.run(
      'barotrauma', 'Reactor', 'Barotrauma.Items.Components.Reactor', 'MeltDownDelay', 'float',
      'meltdowndelay', '100f', 1, 'Meltdown delay seconds',
      'Barotrauma/BarotraumaShared/SharedSource/Items/Components/Reactor.cs', 7, 'shared',
    )
    insertProp.run(
      'barotrauma', 'SayAction', 'Barotrauma.Events.SayAction', 'Message', 'string',
      'message', '""', 0, 'Dialogue text',
      'Barotrauma/BarotraumaShared/SharedSource/Events/EventActions/SayAction.cs', 5, 'shared',
    )
    insertProp.run(
      'barotrauma', 'ReactorBase', 'Barotrauma.Items.Components.ReactorBase', 'MaxPowerOutput', 'float',
      'maxpoweroutput', '1000', 0, 'Max power output',
      'Barotrauma/BarotraumaShared/SharedSource/Items/ReactorBase.cs', 3, 'shared',
    )

    const insertDef = db.prepare(`
      INSERT INTO xml_defs (
        repo, category, contentType, identifier, name, displayName, variantOf,
        isOverride, tagsJson, tagsText, filePath, startLine, endLine, rawXml,
        summary, referencedHooksJson
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    insertDef.run(
      'barotrauma', 'Items', 'Item', 'base_welder', 'Base Welder', 'Base Welder', null,
      0, '["tool"]', 'tool', 'Items/base.xml', 1, 2, '<Item identifier="base_welder" />',
      'Base welding tool', '[]',
    )
    insertDef.run(
      'content', 'Items', 'Item', 'mid_welder', 'Mid Welder', 'Mid Welder', 'base_welder',
      0, '["tool","smallitem"]', 'tool smallitem', 'Items/mid.xml', 5, 6, '<Item identifier="mid_welder" variantof="base_welder" />',
      'Mid welder', '[]',
    )
    insertDef.run(
      'barotrauma', 'Items', 'Item', 'adv_welder', 'Adv Welder', 'Advanced Welder', 'mid_welder',
      1, '["tool","advanced"]', 'tool advanced', 'LocalMods/adv.xml', 10, 12,
      '<Item identifier="adv_welder" variantof="mid_welder"><StatusEffect><hook name="welder.fire"/></StatusEffect></Item>',
      'Advanced override welder', '["welder.fire"]',
    )
    insertDef.run(
      'barotrauma', 'Items', 'Item', 'cycle_a', 'Cycle A', null, 'cycle_b',
      0, '[]', '', 'cycle.xml', 1, 1, '<Item identifier="cycle_a" variantof="cycle_b" />', null, '[]',
    )
    insertDef.run(
      'barotrauma', 'Items', 'Item', 'cycle_b', 'Cycle B', null, 'cycle_a',
      0, '[]', '', 'cycle.xml', 2, 2, '<Item identifier="cycle_b" variantof="cycle_a" />', null, '[]',
    )
    insertDef.run(
      'barotrauma', 'Items', 'Item', 'orphan_item', 'Orphan', null, 'missing_parent',
      0, '[]', '', 'orphan.xml', 1, 1, '<Item identifier="orphan_item" variantof="missing_parent" />', null, '[]',
    )
    insertDef.run(
      'content', 'Text', 'infotexts', 'welder', 'welder', 'Welder Localization', null,
      0, '["english"]', 'english', 'Texts/English.xml', 1, 1,
      '<entityname.welder>Welder</entityname.welder>', 'welder localization string', '[]',
    )

    const insertHook = db.prepare(`
      INSERT INTO lua_hooks (
        luaName, eventInterface, eventMethod, targetType, targetMethod,
        realm, returnBehavior, signature, docSummary, sourceKind, filePath, line
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    insertHook.run(
      'reactor.update', 'IEventReactorUpdate', 'OnReactorUpdate', 'Barotrauma.Items.Components.Reactor',
      'UpdateReactor', 'shared', 'Return true to cancel', '(Reactor r, float dt)',
      'Runs each reactor tick', 'alias', 'SharedProject/SharedSource/Events.cs', 15,
    )
    insertHook.run(
      'item.use', null, null, 'Barotrauma.Item', 'Use', 'shared',
      'Return true to prevent use', '(Item item)', 'Default lua patch hook',
      'default_hook_lua', 'ContentPackageBuilder/Lua/DefaultHook.lua', 20,
    )
    insertHook.run(
      'statusEffect.apply.welder', null, null, 'Barotrauma.StatusEffect', 'Apply',
      'server', null, null, 'Direct status effect call',
      'direct_call', 'SharedProject/SharedSource/StatusEffectService.cs', 55,
    )
    insertHook.run(
      'xml.customHook', null, null, 'Barotrauma.StatusEffect', 'Apply',
      'shared', null, null, 'XML hook bridge',
      'xml_statuseffect_hook', 'SharedProject/SharedSource/StatusEffectService.cs', 88,
    )

    const insertGlobal = db.prepare(`
      INSERT INTO lua_globals (name, kind, targetCsType, realm, isRestricted, description, filePath, line)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `)
    insertGlobal.run(
      'Components.Reactor', 'static-type', 'Barotrauma.Items.Components.Reactor',
      'shared', 0, 'Reactor component static binding', 'LibShared.lua', 12,
    )
    insertGlobal.run(
      'File', 'global', 'System.IO.File', 'server', 1, 'Sandboxed file API', 'Setup.lua', 30,
    )

    const insertPatch = db.prepare(`
      INSERT INTO harmony_patches (
        targetType, targetMethod, patchType, patchClass, patchMethod,
        realm, emitsHook, filePath, line
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    insertPatch.run(
      'Barotrauma.Items.Components.Reactor', 'UpdateReactor', 'Prefix',
      'ReactorPatch', 'UpdatePrefix', 'shared', '["reactor.update","reactor.post"]',
      'SharedProject/SharedSource/ReactorPatch.cs', 11,
    )
    insertPatch.run(
      'Barotrauma.Items.Components.Reactor', 'ServerSync', 'Postfix',
      'ReactorServerPatch', 'SyncPostfix', 'server', 'reactor.synced',
      'ServerProject/ServerSource/ReactorServerPatch.cs', 22,
    )

    const insertCmd = db.prepare(`
      INSERT INTO console_commands (repo, name, realm, usage, help, filePath, line)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)
    insertCmd.run('barotrauma', 'spawnitem', 'server', 'spawnitem <id>', 'Spawns an item', 'DebugConsole.cs', 100)
    insertCmd.run('luacs', 'cl_reloadlua', 'client', 'cl_reloadlua', 'Reloads Lua scripts', 'Commands.cs', 44)

    const insertModDoc = db.prepare(`
      INSERT INTO mod_docs (repo, docPath, title, category, headingsText, linksJson, summary, content)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `)
    insertModDoc.run(
      'baromoddoc',
      'ItemComponents/Reactor.md',
      'Reactor',
      'ItemComponents',
      '# Reactor\n## Attributes\n## Example XML',
      '["ItemComponents/Powered.md","ItemComponents/ItemComponent.md"]',
      'Controls submarine nuclear fission power output.',
      '# Reactor\n\nControls submarine nuclear fission power output.\n\n## Attributes\n- meltdown delay\n\n## Example XML\n<Reactor maxpoweroutput="5000" />',
    )
    insertModDoc.run(
      'baromoddoc',
      'Plugins/Services/IBarotraumaPlugin.md',
      'IBarotraumaPlugin',
      'Plugins/Services',
      '# IBarotraumaPlugin\n## Methods',
      '["Plugins/GettingStarted.md"]',
      'Core lifecycle interface for native C# Barotrauma plugins.',
      '# IBarotraumaPlugin\n\nCore lifecycle interface for native C# Barotrauma plugins.\n\n## Methods\n- Init()\n- Dispose()\n- OnContentLoaded()',
    )

    rebuildFts(db)
  })

  after(() => {
    db.close()
    rmSync(rootDir, { recursive: true, force: true })
  })

  it('searchSourceImpl searches across repos, respects case sensitivity, globs, truncation, and Libraries/ exclusions', async () => {
    const emptyErr = await searchSourceImpl(config, sandbox, { query: '   ' })
    assert.equal(emptyErr.isError, true)

    const noContentErr = await searchSourceImpl(configNoContent, sandboxNoContent, {
      query: 'weldingtool',
      repo: 'content',
    })
    assert.equal(noContentErr.isError, true)
    assert.match(getText(noContentErr), /BAROTRAUMA_CONTENT_DIR/)

    const vendorExcluded = await searchSourceImpl(config, sandbox, {
      query: 'UNIQUE_MARKER_',
      repo: 'barotrauma',
    })
    assert.equal(vendorExcluded.isError, undefined)
    assert.match(getText(vendorExcluded), /UNIQUE_MARKER_CORE/)
    assert.doesNotMatch(getText(vendorExcluded), /UNIQUE_MARKER_VENDOR/)

    const vendorIncluded = await searchSourceImpl(config, sandbox, {
      query: 'UNIQUE_MARKER_',
      repo: 'barotrauma',
      include_libraries: true,
    })
    assert.match(getText(vendorIncluded), /UNIQUE_MARKER_VENDOR/)

    const moonsharpExcluded = await searchSourceImpl(config, sandbox, {
      query: 'UNIQUE_MARKER_MOONSHARP',
      repo: 'luacs',
    })
    assert.match(getText(moonsharpExcluded), /No matches found/)

    const caseMismatch = await searchSourceImpl(config, sandbox, {
      query: 'case_token_luacs',
      repo: 'luacs',
      case_sensitive: true,
    })
    assert.match(getText(caseMismatch), /No matches found/)

    const caseMatch = await searchSourceImpl(config, sandbox, {
      query: 'CASE_Token_Luacs',
      repo: 'luacs',
      case_sensitive: true,
      file_pattern: '*.cs',
    })
    assert.match(getText(caseMatch), /Events\.cs/)

    const truncated = await searchSourceImpl(config, sandbox, {
      query: 'body line',
      repo: 'barotrauma',
      max_lines: 4,
    })
    assert.match(getText(truncated), /\[TRUNCATED\]/)

    const basePluginHit = await searchSourceImpl(config, sandbox, {
      query: 'BASE_PLUGIN_MARKER',
      repo: 'basebaroplugin',
    })
    assert.match(getText(basePluginHit), /Plugin\.cs/)

    const modDocHit = await searchSourceImpl(config, sandbox, {
      query: 'nuclear reactor reference',
      repo: 'baromoddoc',
    })
    assert.match(getText(modDocHit), /Reactor\.md/)
  })

  it('readFileImpl reads slices safely and rejects traversal, binary, dirs, and out-of-range starts', () => {
    const slice = readFileImpl(sandbox, {
      path: 'barotrauma:numbered.txt',
      start_line: 3,
      line_count: 3,
    })
    assert.equal(slice.isError, undefined)
    assert.match(getText(slice), /3\| line-3/)
    assert.match(getText(slice), /5\| line-5/)
    assert.match(getText(slice), /\[TRUNCATED\]/)
    assert.match(getText(slice), /start_line=6/)

    const withRepo = readFileImpl(sandbox, { path: 'ARCHITECTURE.md', repo: 'docs', start_line: 1, line_count: 10 })
    assert.match(getText(withRepo), /# Architecture/)

    const empty = readFileImpl(sandbox, { path: 'barotrauma:empty.txt' })
    assert.match(getText(empty), /Empty file/)

    assert.equal(readFileImpl(sandbox, { path: 'barotrauma:binary.bin' }).isError, true)
    assert.equal(readFileImpl(sandbox, { path: 'barotrauma:dirtest' }).isError, true)
    assert.equal(readFileImpl(sandbox, { path: 'barotrauma:does-not-exist.txt' }).isError, true)
    assert.equal(readFileImpl(sandbox, { path: 'barotrauma:numbered.txt', start_line: 99 }).isError, true)
    assert.equal(readFileImpl(sandbox, { path: 'docs:../package.json' }).isError, true)
    assert.equal(readFileImpl(sandbox, { path: 'C:\\Windows\\System32\\drivers\\etc\\hosts' }).isError, true)
  })

  it('listDirectoryImpl lists roots, hides dotfiles, sorts dirs first, truncates, and enforces sandbox', () => {
    const roots = listDirectoryImpl(sandbox, { path: '' })
    assert.match(getText(roots), /barotrauma:/)
    assert.match(getText(roots), /luacs:/)
    assert.match(getText(roots), /baromoddoc:/)
    assert.match(getText(roots), /basebaroplugin:/)
    assert.match(getText(roots), /content:/)
    assert.match(getText(roots), /docs:/)

    const listed = listDirectoryImpl(sandbox, { path: 'barotrauma:dirtest' })
    const lines = getText(listed).split('\n').slice(1).map(l => l.trim())
    assert.deepEqual(lines, ['m-dir/', 'z-dir/', 'a-file.txt', 'b-file.txt'])

    const limited = listDirectoryImpl(sandbox, { path: 'barotrauma:dirtest', limit: 2 })
    assert.match(getText(limited), /\[TRUNCATED\]/)
    assert.match(getText(limited), /m-dir\//)
    assert.doesNotMatch(getText(limited), /a-file\.txt/)

    assert.equal(listDirectoryImpl(sandbox, { path: 'barotrauma:empty.txt' }).isError, true)
    assert.equal(listDirectoryImpl(sandbox, { path: 'barotrauma:missing' }).isError, true)
    assert.equal(listDirectoryImpl(sandbox, { path: 'docs:../Barotrauma' }).isError, true)
  })

  it('searchCSharpSymbolsImpl handles FTS5, filters, punctuation LIKE fallback, and misses', () => {
    const byFts = searchCSharpSymbolsImpl(db, { query: 'Reactor', base_type: 'ItemComponent', realm: 'shared' })
    assert.match(getText(byFts), /Barotrauma\.Items\.Components\.Reactor/)
    assert.doesNotMatch(getText(byFts), /\[barotrauma \/ client \/ client\]/)

    const byEmptyFilters = searchCSharpSymbolsImpl(db, { repo: 'luacs', namespace: 'LuaCs', kind: 'class' })
    assert.match(getText(byEmptyFilters), /Barotrauma\.LuaCs\.LuaGame/)

    const basePluginSym = searchCSharpSymbolsImpl(db, { repo: 'basebaroplugin', query: 'Plugin' })
    assert.match(getText(basePluginSym), /ExampleMod\.Plugin/)

    const fallback = searchCSharpSymbolsImpl(db, { query: 'Components.React' })
    assert.match(getText(fallback), /LIKE fallback/)
    assert.match(getText(fallback), /Reactor/)

    const none = searchCSharpSymbolsImpl(db, { query: 'NonExistentTypeXYZ' })
    assert.match(getText(none), /No C# symbols found/)
  })

  it('readCSharpSymbolImpl merges partials, extracts members with docs, summarizes, and appends patches/hooks', () => {
    const allPartials = readCSharpSymbolImpl(db, sandbox, { type_name: 'Reactor', include_patches: true })
    const allText = getText(allPartials)
    assert.match(allText, /Found 3 partial declaration\(s\)/)
    assert.match(allText, /\[barotrauma \/ shared \/ shared\]/)
    assert.match(allText, /\[barotrauma \/ client \/ client\]/)
    assert.match(allText, /\[barotrauma \/ server \/ server\]/)
    assert.match(allText, /reactor\.update, reactor\.post/)
    assert.match(allText, /reactor\.synced/)
    assert.match(allText, /IEventReactorUpdate\.OnReactorUpdate/)

    const memberOnly = readCSharpSymbolImpl(db, sandbox, {
      type_name: 'Reactor',
      member_name: 'UpdateReactor',
      include_patches: false,
    })
    const memberText = getText(memberOnly)
    assert.match(memberText, /Starts or stops fission/)
    assert.match(memberText, /\[Editable\]/)
    assert.match(memberText, /public void UpdateReactor/)
    assert.doesNotMatch(memberText, /Harmony Patches/)

    const summarized = readCSharpSymbolImpl(db, sandbox, {
      type_name: 'Reactor',
      realm: 'shared',
      max_lines: 10,
      include_patches: false,
    })
    assert.match(getText(summarized), /SUMMARIZED|TRUNCATED/)

    assert.match(getText(readCSharpSymbolImpl(db, sandbox, { type_name: 'UnknownType' })), /No indexed C# type/)
    assert.equal(readCSharpSymbolImpl(db, sandbox, { type_name: '   ' }).isError, true)
  })

  it('searchXmlDefsImpl searches FTS5/filters and notes missing BAROTRAUMA_CONTENT_DIR', () => {
    const foundNoContent = searchXmlDefsImpl(db, configNoContent, { query: 'welder', content_type: 'Item' })
    assert.match(getText(foundNoContent), /adv_welder/)
    assert.match(getText(foundNoContent), /BAROTRAUMA_CONTENT_DIR is not configured/)
    assert.match(getText(foundNoContent), /search_xml_schema/)

    const foundWithContent = searchXmlDefsImpl(db, config, { query: 'mid_welder', repo: 'content' })
    assert.match(getText(foundWithContent), /mid_welder/)
    assert.doesNotMatch(getText(foundWithContent), /BAROTRAUMA_CONTENT_DIR is not configured/)

    const fallback = searchXmlDefsImpl(db, config, { query: 'dv_weld' })
    assert.match(getText(fallback), /LIKE fallback/)
    assert.match(getText(fallback), /adv_welder/)

    const ranked = getText(searchXmlDefsImpl(db, config, { query: 'welder' }))
    const itemIdx = ranked.indexOf('base_welder')
    const textIdx = ranked.indexOf('Welder Localization')
    assert.ok(itemIdx !== -1 && textIdx !== -1 && itemIdx < textIdx, 'non-Text gameplay defs must rank ahead of Text localization entries')

    const textOnly = getText(searchXmlDefsImpl(db, config, { query: 'welder', content_type: 'Text' }))
    assert.match(textOnly, /Welder Localization/)
  })

  it('getXmlDefImpl returns verbatim XML, resolves recursive variantOf chains, and guards cycles', () => {
    const chain = getXmlDefImpl(db, { identifier: 'ADV_WELDER', include_parent: true })
    const chainText = getText(chain)
    assert.match(chainText, /OVERRIDE/)
    assert.match(chainText, /referencedHooks: welder\.fire/)
    assert.match(chainText, /\[Parent depth 1\].*mid_welder/)
    assert.match(chainText, /\[Parent depth 2\].*base_welder/)

    const noParent = getXmlDefImpl(db, { identifier: 'adv_welder', include_parent: false })
    assert.doesNotMatch(getText(noParent), /Parent depth 1/)

    const cyclic = getXmlDefImpl(db, { identifier: 'cycle_a', include_parent: true })
    assert.match(getText(cyclic), /cycle_b/)
    assert.doesNotMatch(getText(cyclic), /Parent depth 2/)

    const orphan = getXmlDefImpl(db, { identifier: 'orphan_item', include_parent: true })
    assert.match(getText(orphan), /Parent "missing_parent".*not found/)

    assert.match(getText(getXmlDefImpl(db, { identifier: 'nope' })), /No XML definition found/)
    assert.equal(getXmlDefImpl(db, { identifier: '   ' }).isError, true)
  })

  it('searchXmlSchemaImpl infers base_category dynamically and filters by type_name', () => {
    const itemComp = searchXmlSchemaImpl(db, {
      query: 'meltdowndelay',
      type_name: 'Reactor',
      base_category: 'ItemComponent',
    })
    assert.match(getText(itemComp), /\[ItemComponent \/ shared\]/)
    assert.match(getText(itemComp), /\[saveable\]/)

    const wrongCat = searchXmlSchemaImpl(db, {
      query: 'meltdowndelay',
      base_category: 'EventAction',
    })
    assert.match(getText(wrongCat), /No \[Serialize\] XML schema properties found/)

    const eventAction = searchXmlSchemaImpl(db, { base_category: 'EventAction' })
    assert.match(getText(eventAction), /SayAction\.message/)

    const inheritedComp = searchXmlSchemaImpl(db, {
      query: 'maxpoweroutput',
      base_category: 'ItemComponent',
    })
    assert.match(getText(inheritedComp), /\[ItemComponent \/ shared\] Barotrauma\.Items\.Components\.ReactorBase\.maxpoweroutput/)
  })

  it('searchLuaHooksImpl handles dotted identifiers, realm filters, and source_kind alias normalization', () => {
    const dotted = searchLuaHooksImpl(db, { query: 'item.use', source_kind: 'lua-patch' })
    assert.match(getText(dotted), /default_hook_lua/)
    assert.match(getText(dotted), /item\.use/)

    const direct = searchLuaHooksImpl(db, { query: '', source_kind: 'direct-call', realm: 'server' })
    assert.match(getText(direct), /statusEffect\.apply\.welder/)

    const xmlHook = searchLuaHooksImpl(db, { query: '', source_kind: 'xml-hook' })
    assert.match(getText(xmlHook), /xml\.customHook/)
  })

  it('searchLuaBindingsImpl searches globals with C# cross-links, patches, commands, and all scopes', () => {
    const globals = searchLuaBindingsImpl(db, { query: 'Components.Reactor', scope: 'globals' })
    assert.match(getText(globals), /csSymbol: class Barotrauma\.Items\.Components\.Reactor/)

    const restricted = searchLuaBindingsImpl(db, { query: 'File', scope: 'globals', category: 'global', realm: 'server' })
    assert.match(getText(restricted), /\[restricted\]/)

    const patches = searchLuaBindingsImpl(db, { query: '', scope: 'patches', category: 'Prefix' })
    assert.match(getText(patches), /reactor\.update, reactor\.post/)
    assert.doesNotMatch(getText(patches), /ReactorServerPatch/)

    const cmds = searchLuaBindingsImpl(db, { query: 'reload', scope: 'commands', category: 'luacs' })
    assert.match(getText(cmds), /\] cl_reloadlua \[Commands\.cs:44\]/)
    assert.doesNotMatch(getText(cmds), /cl_reloadlua cl_reloadlua/)

    const btCmds = searchLuaBindingsImpl(db, { query: 'spawnitem', scope: 'commands', category: 'barotrauma' })
    assert.match(getText(btCmds), /\] spawnitem <id> \[DebugConsole\.cs:100\]/)
    assert.doesNotMatch(getText(btCmds), /spawnitem spawnitem/)

    const all = searchLuaBindingsImpl(db, { query: '', scope: 'all', limit: 5 })
    assert.match(getText(all), /Lua Globals/)
    assert.match(getText(all), /Harmony Patches/)
    assert.match(getText(all), /Console Commands/)
  })

  it('getIndexStatusImpl reports missing DB and live row counts / repo status', () => {
    const missing = getIndexStatusImpl(null, config)
    assert.match(getText(missing), /MISSING/)
    assert.match(getText(missing), /npm run refresh/)

    const live = getIndexStatusImpl(db, config)
    assert.match(getText(live), /csharp_symbols:\s+8/)
    assert.match(getText(live), /xml_serialize_props:\s+3/)
    assert.match(getText(live), /xml_defs:\s+7/)
    assert.match(getText(live), /lua_hooks:\s+4/)
    assert.match(getText(live), /lua_globals:\s+2/)
    assert.match(getText(live), /harmony_patches:\s+2/)
    assert.match(getText(live), /console_commands:\s+2/)
    assert.match(getText(live), /mod_docs:\s+2/)
    assert.match(getText(live), /baromoddoc \[/)
    assert.match(getText(live), /basebaroplugin \[/)
    assert.match(getText(live), /content \[OK\]/)
    assert.ok(!getText(missing).includes(rootDir), 'missing status must not leak host rootDir')
    assert.ok(!getText(live).includes(rootDir), 'live status must not leak host rootDir')

    const externalMissingContent = join(tmpdir(), 'barosage-nonexistent-external-content-xyz')
    const extConfig = loadConfig({
      projectRoot: rootDir,
      barotraumaRepoDir: btDir,
      luacsRepoDir: luacsDir,
      barotraumaContentDir: externalMissingContent,
      dataDir,
      docsDir,
    })
    const extStatus = getText(getIndexStatusImpl(db, extConfig))
    assert.ok(!extStatus.includes(externalMissingContent), 'must not leak external content path')
    assert.match(extStatus, /\(external BAROTRAUMA_CONTENT_DIR\)/)
  })

  it('searchSourceImpl does not leak host path when configured repo directory is missing', async () => {
    const missingBt = join(rootDir, 'MissingBarotrauma')
    const missingConfig = loadConfig({
      projectRoot: rootDir,
      barotraumaRepoDir: missingBt,
      luacsRepoDir: luacsDir,
      dataDir,
      docsDir,
    })
    const missingSandbox = new MultiRootSandbox({
      barotrauma: missingBt,
      luacs: luacsDir,
      docs: docsDir,
    })
    const res = await searchSourceImpl(missingConfig, missingSandbox, {
      query: 'Reactor',
      repo: 'barotrauma',
    })
    assert.equal(res.isError, true)
    assert.ok(!getText(res).includes(rootDir), 'missing repo error must not leak host rootDir')
    assert.match(getText(res), /"barotrauma"/)
  })

  it('searchModDocsImpl supports FTS5, category filtering, browse mode, and LIKE fallback', () => {
    const fts = searchModDocsImpl(db, { query: 'Reactor', category: 'ItemComponents' })
    assert.match(getText(fts), /\[ItemComponents\] Reactor — ItemComponents\/Reactor\.md/)
    assert.match(getText(fts), /barosage:\/\/moddocs\/ItemComponents\/Reactor\.md/)

    const browse = searchModDocsImpl(db, { category: 'Plugins/Services' })
    assert.match(getText(browse), /IBarotraumaPlugin/)
    assert.doesNotMatch(getText(browse), /ItemComponents\/Reactor\.md/)

    const fallback = searchModDocsImpl(db, { query: 'arotraumaPlugi' })
    assert.match(getText(fallback), /LIKE fallback/)
    assert.match(getText(fallback), /IBarotraumaPlugin/)

    const snippet = searchModDocsImpl(db, { query: 'maxpoweroutput' })
    assert.match(getText(snippet), /maxpoweroutput="5000"/)

    const miss = searchModDocsImpl(db, { query: 'nonexistentdocxyz' })
    assert.match(getText(miss), /No BaroModDoc pages found/)
  })

  it('getModDocImpl resolves paths, titles, line slices, related links, and missing suggestions', () => {
    const byNoExt = getModDocImpl(db, { doc_path: 'ItemComponents/Reactor', start_line: 1, line_count: 3 })
    assert.equal(byNoExt.isError, undefined)
    assert.match(getText(byNoExt), /Title: Reactor/)
    assert.match(getText(byNoExt), /URI: barosage:\/\/moddocs\/ItemComponents\/Reactor\.md/)
    assert.match(getText(byNoExt), /\[TRUNCATED\]/)
    assert.match(getText(byNoExt), /start_line=4/)
    assert.match(getText(byNoExt), /barosage:\/\/moddocs\/ItemComponents\/Powered\.md/)

    const byUri = getModDocImpl(db, { doc_path: 'barosage://moddocs/Plugins/Services/IBarotraumaPlugin.md' })
    assert.equal(byUri.isError, undefined)
    assert.match(getText(byUri), /OnContentLoaded\(\)/)

    const byTitle = getModDocImpl(db, { doc_path: 'IBarotraumaPlugin' })
    assert.equal(byTitle.isError, undefined)
    assert.match(getText(byTitle), /Plugins\/Services\/IBarotraumaPlugin\.md/)

    assert.equal(getModDocImpl(db, { doc_path: 'ItemComponents/Reactor', start_line: 999 }).isError, true)
    assert.equal(getModDocImpl(db, { doc_path: '   ' }).isError, true)

    const notFound = getModDocImpl(db, { doc_path: 'MissingPageXYZ' })
    assert.equal(notFound.isError, true)
    assert.match(getText(notFound), /BaroModDoc page not found/)
  })
})
