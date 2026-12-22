import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, describe, it } from 'node:test'
import { loadConfig } from '../../src/config.ts'
import { atomicBuildDatabase, initSchema, openDatabase, rebuildFts, setMeta } from '../../src/db/schema.ts'
import { indexCSharp } from '../../src/indexers/index-csharp.ts'
import { indexLuaCs } from '../../src/indexers/index-luacs.ts'
import { indexModDocs } from '../../src/indexers/index-mod-docs.ts'
import { indexXmlDefs } from '../../src/indexers/index-xml-defs.ts'
import { generateDocs } from '../../src/scripts/generate-docs.ts'
import type { SourcesManifest } from '../../src/types.ts'

const tempDirs: string[] = []

function makeTempDir(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix))
  tempDirs.push(dir)
  return dir
}

function writeFixture(root: string, relPath: string, content: string): void {
  const full = join(root, relPath)
  mkdirSync(dirname(full), { recursive: true })
  writeFileSync(full, content, 'utf8')
}

after(() => {
  for (const dir of tempDirs) {
    rmSync(dir, { recursive: true, force: true })
  }
})

describe('indexers', () => {
  it('indexes Barotrauma + DLC + CoreLib + LuaCs C# symbols, [Serialize], and long-lambda Commands while skipping vendored Libraries', async () => {
    const base = makeTempDir('barosage-idx-cs-')
    const btDir = join(base, 'Barotrauma')
    const lcDir = join(base, 'LuaCs')

    // Shared reactor with combined [Editable, Serialize(...)] and Allman-style properties + #if DEBUG dual attr
    writeFixture(
      btDir,
      'Barotrauma/BarotraumaShared/SharedSource/Items/Components/Reactor.cs',
      [
        'namespace Barotrauma.Items.Components',
        '{',
        '    /// <summary>Submarine nuclear reactor.</summary>',
        '    public partial class Reactor : Powered',
        '    {',
        '        [Editable, Serialize(120.0f, IsPropertySaveable.Yes,',
        '            description: "Delay before meltdown in seconds.")]',
        '        public float MeltdownDelay',
        '        {',
        '            get; set;',
        '        }',
        '#if DEBUG',
        '        [Serialize(false, IsPropertySaveable.No, description: "Debug mode flag.")]',
        '#else',
        '        [Serialize(false, IsPropertySaveable.No)]',
        '#endif',
        '        public bool DebugFlag',
        '        {',
        '            get; set;',
        '        }',
        '        private readonly int decoyField = 0;',
        '    }',
        '}',
      ].join('\n'),
    )

    // DebugConsole with a >15 line lambda body to verify early arg stopping
    writeFixture(
      btDir,
      'Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs',
      [
        'namespace Barotrauma',
        '{',
        '    public static partial class DebugConsole',
        '    {',
        '        static void InitCommands()',
        '        {',
        '            commands.Add(new Command("spawn|spawncharacter", "spawn [name]: Spawns a creature.", (string[] args) =>',
        '            {',
        ...Array.from({ length: 18 }, (_, i) => `                var step${i} = ${i};`),
        '            }));',
        '        }',
        '    }',
        '}',
      ].join('\n'),
    )

    writeFixture(
      btDir,
      'Barotrauma/BarotraumaClient/ClientSource/Items/Components/Reactor.cs',
      'namespace Barotrauma.Items.Components\n{\n    public partial class Reactor\n    {\n        public void DrawHUD() { }\n    }\n}\n',
    )
    writeFixture(
      btDir,
      'Barotrauma/BarotraumaServer/ServerSource/Items/Components/Reactor.cs',
      'namespace Barotrauma.Items.Components\n{\n    public partial class Reactor\n    {\n        public void ServerUpdate() { }\n    }\n}\n',
    )
    writeFixture(
      btDir,
      'DLC/Home & Harbor/SharedSource/Items/DlcItem.cs',
      'namespace HomeAndHarbor\n{\n    public class DlcItem { }\n}\n',
    )
    writeFixture(
      btDir,
      'Libraries/BarotraumaLibs/BarotraumaCore/Utils/Identifier.cs',
      'namespace Barotrauma\n{\n    public struct Identifier { }\n}\n',
    )
    // Vendored library must be excluded!
    writeFixture(
      btDir,
      'Libraries/MonoGame.Framework/Vector2.cs',
      'namespace Microsoft.Xna.Framework\n{\n    public struct ExcludedVector { }\n}\n',
    )
    // LuaCs + excluded moonsharp
    writeFixture(
      lcDir,
      'SharedProject/SharedSource/Plugin.cs',
      'namespace Barotrauma.LuaCs\n{\n    public class Plugin { }\n}\n',
    )
    writeFixture(
      lcDir,
      'Libraries/moonsharp/Script.cs',
      'namespace MoonSharp\n{\n    public class ExcludedLuaVm { }\n}\n',
    )

    const cfg = loadConfig({
      projectRoot: base,
      barotraumaRepoDir: btDir,
      luacsRepoDir: lcDir,
    })

    const db = openDatabase(':memory:')
    initSchema(db)
    const res = await indexCSharp(db, cfg)
    rebuildFts(db)

    assert.equal(res.csharpSymbols, 7)
    assert.equal(res.xmlSerializeProps, 3) // MeltdownDelay + DEBUG & non-DEBUG DebugFlag
    assert.equal(res.barotraumaCommands, 1)

    const excluded = db.prepare("SELECT COUNT(*) AS n FROM csharp_symbols WHERE typeName IN ('ExcludedVector', 'ExcludedLuaVm')").get() as { n: number }
    assert.equal(excluded.n, 0)

    const sides = db.prepare("SELECT side FROM csharp_symbols WHERE typeName = 'Reactor' ORDER BY side").all() as Array<{ side: string }>
    assert.deepEqual(sides.map(s => s.side), ['client', 'server', 'shared'])

    const props = db.prepare("SELECT memberName, xmlName, isSaveable, description FROM xml_serialize_props WHERE ownerType = 'Reactor' ORDER BY line, isSaveable DESC").all() as Array<{ memberName: string; xmlName: string; isSaveable: number; description: string | null }>
    assert.equal(props[0].memberName, 'MeltdownDelay')
    assert.equal(props[0].xmlName, 'meltdownDelay'.toLowerCase())
    assert.equal(props[0].isSaveable, 1)
    assert.equal(props[0].description, 'Delay before meltdown in seconds.')
    assert.ok(props.every(p => p.memberName !== 'decoyField'))

    const cmd = db.prepare('SELECT name, realm, usage, help FROM console_commands').get() as { name: string; realm: string; usage: string; help: string }
    assert.equal(cmd.name, 'spawn|spawncharacter')
    assert.equal(cmd.realm, 'shared')
    assert.equal(cmd.usage, 'spawn [name]')
    assert.equal(cmd.help, 'Spawns a creature.')

    // Graceful missing-repo fallback
    const emptyDb = openDatabase(':memory:')
    initSchema(emptyDb)
    const missingRes = await indexCSharp(emptyDb, loadConfig({
      projectRoot: base,
      barotraumaRepoDir: join(base, 'nope-bt'),
      luacsRepoDir: join(base, 'nope-lc'),
    }))
    assert.deepEqual(missingRes, { csharpSymbols: 0, xmlSerializeProps: 0, barotraumaCommands: 0 })

    db.close()
    emptyDb.close()
  })

  it('indexes XML defs including filelist.xml, <Override>, variantof, Charactervariant, StatusEffect hooks, localization, and malformed XML resilience', async () => {
    const base = makeTempDir('barosage-idx-xml-')
    const btDir = join(base, 'Barotrauma')
    const lcDir = join(base, 'LuaCs')
    const contentDir = join(base, 'VanillaContent')

    writeFixture(
      btDir,
      'Barotrauma/BarotraumaShared/LocalMods/TestMod/filelist.xml',
      [
        '<?xml version="1.0" encoding="utf-8"?>',
        '<ContentPackage name="TestMod" modversion="1.0">',
        '  <Item file="%ModDir%/Items.xml" />',
        '</ContentPackage>',
      ].join('\n'),
    )
    writeFixture(
      btDir,
      'Barotrauma/BarotraumaShared/LocalMods/TestMod/Items.xml',
      [
        '<?xml version="1.0" encoding="utf-8"?>',
        '<Items>',
        '  <Item name="Fancy Wrench" identifier="fancywrench" variantof="wrench" tags="smallitem,tool">',
        '    <Holdable>',
        '      <StatusEffect type="OnUse" target="This">',
        '        <hook name="testmod.wrenchUsed" />',
        '        <luahook name="testmod.wrenchLua" />',
        '      </StatusEffect>',
        '    </Holdable>',
        '  </Item>',
        '</Items>',
      ].join('\n'),
    )
    writeFixture(
      btDir,
      'Barotrauma/BarotraumaShared/LocalMods/TestMod/HumanOverride.xml',
      [
        '<Override>',
        '  <Character speciesname="Human" Group="human">',
        '    <health Vitality="120" />',
        '  </Character>',
        '  <Charactervariant inherit="Crawler" speciesname="TestCrawler" />',
        '</Override>',
      ].join('\n'),
    )
    writeFixture(
      btDir,
      'Barotrauma/BarotraumaShared/LocalMods/TestMod/Malformed.xml',
      '<Items><Item identifier="uncloseditem"><Holdable>',
    )
    writeFixture(
      lcDir,
      'ContentPackageBuilder/Content/Texts/English.xml',
      [
        '<infotexts language="English">',
        '  <LuaCs.SampleKey>Hello Europa</LuaCs.SampleKey>',
        '</infotexts>',
      ].join('\n'),
    )
    writeFixture(
      contentDir,
      'Items/Tools/Tools.xml',
      '<Items><Item identifier="wrench" name="Wrench" tags="tool" /></Items>',
    )
    writeFixture(
      contentDir,
      'Events/FactionEvents.xml',
      '<RandomEvents><EventPrefabs><ScriptedEvent identifier="coalitionspecialhire1"><CheckReputationAction /></ScriptedEvent></EventPrefabs></RandomEvents>',
    )
    writeFixture(
      contentDir,
      'Talents/TalentTrees.xml',
      '<TalentTrees><TalentTree jobidentifier="captain"><SubTree identifier="captain_primary" /></TalentTree></TalentTrees>',
    )

    const cfg = loadConfig({
      projectRoot: base,
      barotraumaRepoDir: btDir,
      luacsRepoDir: lcDir,
      barotraumaContentDir: contentDir,
    })

    const db = openDatabase(':memory:')
    initSchema(db)
    const res = await indexXmlDefs(db, cfg)
    rebuildFts(db)

    assert.equal(res.contentConfigured, true)
    assert.ok(res.xmlDefs >= 6)

    const wrench = db.prepare("SELECT category, contentType, variantOf, isOverride, startLine, endLine, rawXml, referencedHooksJson FROM xml_defs WHERE identifier = 'fancywrench'").get() as {
      category: string
      contentType: string
      variantOf: string
      isOverride: number
      startLine: number
      endLine: number
      rawXml: string
      referencedHooksJson: string
    }
    assert.equal(wrench.category, 'Item')
    assert.equal(wrench.contentType, 'Item')
    assert.equal(wrench.variantOf, 'wrench')
    assert.equal(wrench.isOverride, 0)
    assert.equal(wrench.startLine, 3)
    assert.equal(wrench.endLine, 10)
    assert.ok(wrench.rawXml.includes('<Item name="Fancy Wrench"'))
    assert.deepEqual(JSON.parse(wrench.referencedHooksJson).sort(), ['testmod.wrenchLua', 'testmod.wrenchUsed'])

    const human = db.prepare("SELECT identifier, isOverride FROM xml_defs WHERE category = 'Character'").get() as { identifier: string; isOverride: number }
    assert.equal(human.identifier, 'Human')
    assert.equal(human.isOverride, 1)

    const variant = db.prepare("SELECT identifier, variantOf, isOverride FROM xml_defs WHERE category = 'Charactervariant'").get() as { identifier: string; variantOf: string; isOverride: number }
    assert.equal(variant.identifier, 'TestCrawler')
    assert.equal(variant.variantOf, 'Crawler')
    assert.equal(variant.isOverride, 1)

    const loc = db.prepare("SELECT identifier, name, displayName FROM xml_defs WHERE category = 'Text'").get() as { identifier: string; name: string; displayName: string }
    assert.equal(loc.identifier, 'LuaCs.SampleKey')
    assert.equal(loc.name, 'English')
    assert.equal(loc.displayName, 'Hello Europa')

    const contentItem = db.prepare("SELECT repo, identifier FROM xml_defs WHERE repo = 'content' AND category = 'Item'").get() as { repo: string; identifier: string }
    assert.equal(contentItem.identifier, 'wrench')

    const scriptedEvent = db.prepare("SELECT category, identifier FROM xml_defs WHERE identifier = 'coalitionspecialhire1'").get() as { category: string; identifier: string } | undefined
    assert.equal(scriptedEvent?.category, 'ScriptedEvent')

    const talentTree = db.prepare("SELECT category, identifier FROM xml_defs WHERE category = 'TalentTree'").get() as { category: string; identifier: string } | undefined
    assert.equal(talentTree?.identifier, 'captain')

    const malformed = db.prepare("SELECT identifier FROM xml_defs WHERE identifier = 'uncloseditem'").get() as { identifier: string } | undefined
    assert.equal(malformed?.identifier, 'uncloseditem')

    // contentConfigured should be false when directory is unset
    const dbNoContent = openDatabase(':memory:')
    initSchema(dbNoContent)
    const resNoContent = await indexXmlDefs(dbNoContent, loadConfig({
      projectRoot: base,
      barotraumaRepoDir: btDir,
      luacsRepoDir: lcDir,
      barotraumaContentDir: null,
    }))
    assert.equal(resNoContent.contentConfigured, false)

    db.close()
    dbNoContent.close()
  })

  it('indexes LuaCs hooks, globals, Harmony patches, and console commands from fixtures', async () => {
    const base = makeTempDir('barosage-idx-lc-')
    const lcDir = join(base, 'LuaCs')

    writeFixture(
      lcDir,
      'SharedProject/SharedSource/LuaCs/IEvents.cs',
      [
        'namespace Barotrauma.LuaCs',
        '{',
        '    public interface IEvent { }',
        '    /// <summary>Called when an item is used.</summary>',
        '    public interface IEventItemUse : IEvent',
        '    {',
        '        /// <returns>Return true to cancel default item use.</returns>',
        '        bool? OnItemUse(Item item, Character user);',
        '    }',
        '}',
      ].join('\n'),
    )

    writeFixture(
      lcDir,
      'SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs',
      [
        'namespace Barotrauma.LuaCs',
        '{',
        '    public partial class LuaScriptManagementService',
        '    {',
        '        void RegisterAliases()',
        '        {',
        '            RegisterLuaEventAlias<IEventItemUse>("item.use", nameof(IEventItemUse.OnItemUse));',
        '        }',
        '        void RegisterCommands()',
        '        {',
        '            _console.RegisterCommand("reloadlua", "Reloads all Lua scripts.", (args) => {});',
        '        }',
        '    }',
        '}',
      ].join('\n'),
    )

    writeFixture(
      lcDir,
      'SharedProject/SharedSource/LuaCs/_Services/HarmonyEventPatchesService.cs',
      [
        'namespace Barotrauma.LuaCs',
        '{',
        '    public partial class HarmonyEventPatchesService',
        '    {',
        '        [HarmonyPatch(typeof(Item), nameof(Item.Use))]',
        '        [HarmonyPrefix]',
        '        static bool ItemUse_Prefix(Item __instance, Character user)',
        '        {',
        '            return _eventService.PublishEvent<IEventItemUse>(e => e.OnItemUse(__instance, user));',
        '        }',
        '    }',
        '}',
      ].join('\n'),
    )

    writeFixture(
      lcDir,
      'SharedProject/SharedSource/LuaCs/_Services/StatusEffectService.cs',
      [
        'class StatusEffectHookAction {',
        '  void Apply() { _eventService.Call(_hookIdentifier); }',
        '}',
      ].join('\n'),
    )

    writeFixture(
      lcDir,
      'ContentPackageBuilder/Lua/DefaultHook.lua',
      [
        'Hook.Patch("Barotrauma.Character", "Kill", function(instance, ptable)',
        '    if Hook.Call("character.preKill", instance) == true then',
        '        ptable.PreventExecution = true',
        '    end',
        'end, Hook.HookMethodType.Before)',
      ].join('\n'),
    )

    writeFixture(
      lcDir,
      'ContentPackageBuilder/Lua/DefaultLib/LibShared.lua',
      [
        'local defaultLib = {}',
        'defaultLib["Item"] = CreateStatic("Barotrauma.Item", true)',
        'defaultLib["ChatMessageType"] = CreateEnum("Barotrauma.Networking.ChatMessageType")',
        'return defaultLib',
      ].join('\n'),
    )

    const cfg = loadConfig({
      projectRoot: base,
      barotraumaRepoDir: join(base, 'empty-bt'),
      luacsRepoDir: lcDir,
    })

    const db = openDatabase(':memory:')
    initSchema(db)
    const res = await indexLuaCs(db, cfg)
    rebuildFts(db)

    assert.ok(res.luaHooks >= 2)
    assert.ok(res.luaGlobals >= 2)
    assert.ok(res.harmonyPatches >= 1)
    assert.equal(res.luacsCommands, 1)

    const hook = db.prepare("SELECT luaName, eventInterface, eventMethod, targetType, targetMethod, sourceKind FROM lua_hooks WHERE luaName = 'item.use'").get() as {
      luaName: string
      eventInterface: string
      eventMethod: string
      targetType: string | null
      targetMethod: string | null
      sourceKind: string
    }
    assert.equal(hook.eventInterface, 'IEventItemUse')
    assert.equal(hook.eventMethod, 'OnItemUse')
    assert.equal(hook.targetType, 'Item')
    assert.equal(hook.targetMethod, 'Use')
    assert.equal(hook.sourceKind, 'alias')

    const luaPatchHook = db.prepare("SELECT targetType, targetMethod, sourceKind FROM lua_hooks WHERE luaName = 'character.preKill'").get() as {
      targetType: string
      targetMethod: string
      sourceKind: string
    }
    assert.equal(luaPatchHook.targetType, 'Barotrauma.Character')
    assert.equal(luaPatchHook.targetMethod, 'Kill')
    assert.equal(luaPatchHook.sourceKind, 'lua-patch')

    const itemGlobal = db.prepare("SELECT kind, targetCsType FROM lua_globals WHERE name = 'Item'").get() as { kind: string; targetCsType: string }
    assert.equal(itemGlobal.kind, 'static-type')
    assert.equal(itemGlobal.targetCsType, 'Barotrauma.Item')

    const cmd = db.prepare("SELECT name, repo, help FROM console_commands WHERE name = 'reloadlua'").get() as { name: string; repo: string; help: string }
    assert.equal(cmd.name, 'reloadlua')
    assert.equal(cmd.repo, 'luacs')
    assert.equal(cmd.help, 'Reloads all Lua scripts.')

    db.close()
  })

  it('indexes BaseBaroPlugin C# and XML templates without indexing BaroAutoDoc', async () => {
    const base = makeTempDir('barosage-idx-baseplugin-')
    const bpDir = join(base, 'BaseBaroPlugin')
    const mdDir = join(base, 'BaroModDoc')

    writeFixture(bpDir, 'SharedProject/SharedSource/Plugin.cs', 'namespace ExampleMod\n{\n    public partial class Plugin { }\n}\n')
    writeFixture(bpDir, 'ClientProject/ClientSource/PluginClient.cs', 'namespace ExampleMod\n{\n    public partial class Plugin { }\n}\n')
    writeFixture(bpDir, 'ServerProject/ServerSource/PluginServer.cs', 'namespace ExampleMod\n{\n    public partial class Plugin { }\n}\n')
    writeFixture(bpDir, 'PluginToolbox/Program.cs', 'namespace PluginToolbox\n{\n    class Program { }\n}\n')
    writeFixture(bpDir, 'ContentPackageBuilder/filelist.xml', '<ContentPackage name="%ModName%"><PluginInfo file="%ModDir%/PluginInfo.xml" /></ContentPackage>')
    writeFixture(bpDir, 'ContentPackageBuilder/PluginInfo.xml', '<PluginInfos notsyncedinmultiplayer="false" />')
    writeFixture(mdDir, 'BaroAutoDoc/Program.cs', 'namespace BaroAutoDoc\n{\n    class ExcludedAutoDoc { }\n}\n')

    const cfg = loadConfig({
      projectRoot: base,
      barotraumaRepoDir: join(base, 'none-bt'),
      luacsRepoDir: join(base, 'none-lc'),
      baroModDocRepoDir: mdDir,
      baseBaroPluginRepoDir: bpDir,
    })

    const db = openDatabase(':memory:')
    initSchema(db)
    const csRes = await indexCSharp(db, cfg)
    const xmlRes = await indexXmlDefs(db, cfg)
    rebuildFts(db)

    assert.equal(csRes.csharpSymbols, 4)
    assert.equal(xmlRes.xmlDefs, 2)

    const sides = db.prepare("SELECT side FROM csharp_symbols WHERE repo = 'basebaroplugin' ORDER BY side").all() as Array<{ side: string }>
    assert.deepEqual(sides.map(s => s.side), ['BasePluginClient', 'BasePluginServer', 'BasePluginShared', 'BasePluginToolbox'])

    const autoDoc = db.prepare("SELECT COUNT(*) AS n FROM csharp_symbols WHERE typeName = 'ExcludedAutoDoc'").get() as { n: number }
    assert.equal(autoDoc.n, 0)

    const bpXml = db.prepare("SELECT category FROM xml_defs WHERE repo = 'basebaroplugin' ORDER BY category").all() as Array<{ category: string }>
    assert.deepEqual(bpXml.map(r => r.category), ['ContentPackage', 'PluginInfos'])

    db.close()
  })

  it('indexes BaroModDoc markdown docs (frontmatter, H1, filename fallback, Plugins/Services, internal links) and handles missing dir', async () => {
    const base = makeTempDir('barosage-idx-moddocs-')
    const mdDir = join(base, 'BaroModDoc')

    writeFixture(
      mdDir,
      'docs/index.md',
      [
        '---',
        'title: Barotrauma Modding Guide',
        '---',
        'Welcome to modding.',
        '',
        'See [Reactor](ItemComponents/Reactor.md) and [External](https://example.com/x.md).',
      ].join('\n'),
    )
    writeFixture(
      mdDir,
      'docs/ItemComponents/Reactor.md',
      [
        '# Reactor',
        '',
        'Controls submarine nuclear power.',
        '',
        '## Attributes',
        '```xml',
        '# not a heading',
        '```',
        'Also see [Powered](Powered.md#attrs).',
      ].join('\n'),
    )
    writeFixture(
      mdDir,
      'docs/Plugins/Services/IBarotraumaPlugin.md',
      'Entry point interface for native plugins.\n',
    )
    writeFixture(mdDir, 'docs/assets/ignored.md', '# Should be skipped')

    const cfg = loadConfig({ projectRoot: base, baroModDocRepoDir: mdDir })
    const db = openDatabase(':memory:')
    initSchema(db)
    const res = await indexModDocs(db, cfg)
    rebuildFts(db)

    assert.equal(res.modDocs, 3)

    const indexDoc = db.prepare("SELECT title, category, summary, linksJson FROM mod_docs WHERE docPath = 'index.md'").get() as {
      title: string
      category: string
      summary: string
      linksJson: string
    }
    assert.equal(indexDoc.title, 'Barotrauma Modding Guide')
    assert.equal(indexDoc.category, 'root')
    assert.equal(indexDoc.summary, 'Welcome to modding.')
    assert.deepEqual(JSON.parse(indexDoc.linksJson), ['ItemComponents/Reactor.md'])

    const reactorDoc = db.prepare("SELECT title, category, headingsText, linksJson FROM mod_docs WHERE docPath = 'ItemComponents/Reactor.md'").get() as {
      title: string
      category: string
      headingsText: string
      linksJson: string
    }
    assert.equal(reactorDoc.title, 'Reactor')
    assert.equal(reactorDoc.category, 'ItemComponents')
    assert.ok(reactorDoc.headingsText.includes('Attributes'))
    assert.ok(!reactorDoc.headingsText.includes('not a heading'))
    assert.deepEqual(JSON.parse(reactorDoc.linksJson), ['ItemComponents/Powered.md'])

    const svcDoc = db.prepare("SELECT title, category FROM mod_docs WHERE docPath = 'Plugins/Services/IBarotraumaPlugin.md'").get() as {
      title: string
      category: string
    }
    assert.equal(svcDoc.title, 'IBarotraumaPlugin')
    assert.equal(svcDoc.category, 'Plugins/Services')

    const missingDb = openDatabase(':memory:')
    initSchema(missingDb)
    const missingRes = await indexModDocs(missingDb, loadConfig({ projectRoot: base, baroModDocRepoDir: join(base, 'missing-moddoc') }))
    assert.deepEqual(missingRes, { modDocs: 0 })

    db.close()
    missingDb.close()
  })
})

describe('generateDocs drift detection', () => {
  it('writes generated docs + README managed blocks, detects intentional drift, and stays idempotent', async () => {
    const base = makeTempDir('barosage-docs-drift-')
    const dataDir = join(base, 'data')
    const docsDir = join(base, 'docs')
    mkdirSync(dataDir, { recursive: true })
    mkdirSync(docsDir, { recursive: true })

    const readmePath = join(base, 'README.md')
    writeFileSync(
      readmePath,
      [
        '# Test BaroSage',
        '',
        'Hand-written intro.',
        '',
        '<!-- AUTO-GENERATED:START:STATUS -->',
        'old status',
        '<!-- AUTO-GENERATED:END:STATUS -->',
        '',
        '<!-- AUTO-GENERATED:START:TOOLS -->',
        'old tools',
        '<!-- AUTO-GENERATED:END:TOOLS -->',
        '',
        'Hand-written footer.',
      ].join('\n'),
      'utf8',
    )

    const manifest: SourcesManifest = {
      schemaVersion: 2,
      generatedAt: '2026-12-20T00:00:00.000Z',
      repos: {
        barotrauma: {
          name: 'barotrauma',
          path: join(base, 'Barotrauma'),
          exists: true,
          remoteUrl: 'https://github.com/FakeFishGames/Barotrauma.git',
          branch: 'master',
          commit: '0ff1b79907df375b6edfc053d06435dc9f06eb4d',
          commitDate: '2026-12-16T16:38:30+02:00',
          commitSubject: 'Fixture commit',
          gameVersion: '1.15.40.0',
          modVersion: null,
        },
        luacs: {
          name: 'luacs',
          path: join(base, 'LuaCs'),
          exists: true,
          remoteUrl: 'https://github.com/Luatrauma/LuaCsForBarotraumaPlugin.git',
          branch: 'master',
          commit: '0be8b9e82da911967ca699f984a18cad984cf3a0',
          commitDate: '2026-12-16T11:36:52-03:00',
          commitSubject: 'Fixture LuaCs commit',
          gameVersion: '1.15.4.0',
          modVersion: '1.0.0',
        },
        baromoddoc: {
          name: 'baromoddoc',
          path: join(base, 'BaroModDoc'),
          exists: true,
          remoteUrl: 'https://github.com/Regalis11/BaroModDoc',
          branch: 'main',
          commit: '393fa727890beba522eec0c2caf7aeaecee3461b',
          commitDate: '2026-12-11T19:21:32-03:00',
          commitSubject: 'Fixture BaroModDoc commit',
          gameVersion: null,
          modVersion: null,
        },
        basebaroplugin: {
          name: 'basebaroplugin',
          path: join(base, 'BaseBaroPlugin'),
          exists: true,
          remoteUrl: 'https://github.com/FakeFishGames/BaseBaroPlugin',
          branch: 'master',
          commit: '19105acb68fdbe623dfaa5ff5daa3c66d476e17b',
          commitDate: '2026-11-25T11:37:23-03:00',
          commitSubject: 'Fixture BaseBaroPlugin commit',
          gameVersion: null,
          modVersion: null,
        },
        content: {
          name: 'content',
          path: '',
          exists: false,
          remoteUrl: null,
          branch: null,
          commit: null,
          commitDate: null,
          commitSubject: null,
          gameVersion: null,
          modVersion: null,
        },
      },
    }

    const cfg = loadConfig({
      projectRoot: base,
      dataDir,
      docsDir,
      barotraumaRepoDir: join(base, 'Barotrauma'),
      luacsRepoDir: join(base, 'LuaCs'),
    })

    writeFileSync(cfg.manifestPath, JSON.stringify(manifest, null, 2), 'utf8')

    await atomicBuildDatabase(cfg.dbPath, db => {
      db.prepare(`
        INSERT INTO lua_hooks (luaName, eventInterface, eventMethod, targetType, targetMethod, realm, returnBehavior, signature, docSummary, sourceKind, filePath, line)
        VALUES ('item.use', 'IEventItemUse', 'OnItemUse', 'Item', 'Use', 'shared', 'Return true to cancel.', '(Item item)', 'Item used.', 'alias', 'IEvents.cs', 10)
      `).run()
      db.prepare(`
        INSERT INTO lua_globals (name, kind, targetCsType, realm, isRestricted, description, filePath, line)
        VALUES ('Item', 'static-type', 'Barotrauma.Item', 'shared', 0, 'Item class', 'LibShared.lua', 5)
      `).run()
      setMeta(db, 'indexed_at', '2026-12-20T00:00:00.000Z')
      setMeta(db, 'sources_manifest_json', JSON.stringify(manifest))
    })

    const firstRun = await generateDocs(cfg)
    assert.ok(firstRun.updatedFiles.length >= 7)

    const readmeAfter = readFileSync(readmePath, 'utf8')
    assert.ok(readmeAfter.includes('Hand-written intro.'))
    assert.ok(readmeAfter.includes('Hand-written footer.'))
    assert.ok(!readmeAfter.includes('old status'))
    assert.ok(!readmeAfter.includes('old tools'))

    const checkClean = await generateDocs(cfg, { check: true })
    assert.deepEqual(checkClean.driftedFiles, [])

    // Second write should be fully idempotent and not duplicate history.json entries.
    const secondRun = await generateDocs(cfg)
    assert.deepEqual(secondRun.updatedFiles, [])
    const history = JSON.parse(readFileSync(cfg.historyPath, 'utf8')) as unknown[]
    assert.equal(history.length, 1)

    // Intentionally drift one generated doc + README managed block
    const hooksDocPath = join(docsDir, 'generated', 'LUA_HOOKS.md')
    writeFileSync(hooksDocPath, `${readFileSync(hooksDocPath, 'utf8')}\nmanual drift\n`, 'utf8')
    writeFileSync(readmePath, readmeAfter.replace('0ff1b799', 'deadbeef'), 'utf8')

    const checkDrifted = await generateDocs(cfg, { check: true })
    assert.equal(checkDrifted.driftedFiles.length, 2)
    assert.ok(checkDrifted.driftedFiles.some(p => p.includes('LUA_HOOKS.md')))
    assert.ok(checkDrifted.driftedFiles.some(p => p.endsWith('README.md')))

    // Re-running generateDocs restores 0 drift.
    await generateDocs(cfg)
    const checkRestored = await generateDocs(cfg, { check: true })
    assert.deepEqual(checkRestored.driftedFiles, [])
  })
})
