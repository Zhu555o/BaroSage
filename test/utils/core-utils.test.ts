import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import {
  extractCSharpMembers,
  extractCSharpTypes,
  summarizeCSharpBlock,
  tokenizeCSharpLines,
} from '../../src/utils/csharp-lexer.ts'
import { buildFtsQuery, escapeLikePattern } from '../../src/utils/fts.ts'
import { MultiRootSandbox } from '../../src/utils/path-sandbox.ts'

describe('MultiRootSandbox', () => {
  const tempDirs: string[] = []

  function makeSandboxFixture() {
    const base = mkdtempSync(join(tmpdir(), 'barosage-sandbox-'))
    tempDirs.push(base)
    const btRoot = join(base, 'Barotrauma')
    const docsRoot = join(base, 'docs')
    const outsideRoot = join(base, 'outside')
    mkdirSync(join(btRoot, 'SharedSource', 'Items'), { recursive: true })
    mkdirSync(docsRoot, { recursive: true })
    mkdirSync(outsideRoot, { recursive: true })
    writeFileSync(join(btRoot, 'SharedSource', 'Items', 'Item.cs'), 'class Item {}', 'utf8')
    writeFileSync(join(outsideRoot, 'secret.txt'), 'secret', 'utf8')
    return { base, btRoot, docsRoot, outsideRoot }
  }

  after(() => {
    for (const dir of tempDirs) {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('parses scoped paths across colon, slash, exact root, and defaultRoot forms', () => {
    const { btRoot, docsRoot } = makeSandboxFixture()
    const sandbox = new MultiRootSandbox({ barotrauma: btRoot, docs: docsRoot })

    assert.deepEqual(sandbox.parseScopedPath('barotrauma:SharedSource/Items/Item.cs'), {
      root: 'barotrauma',
      relativePath: 'SharedSource/Items/Item.cs',
    })
    assert.deepEqual(sandbox.parseScopedPath('barotrauma/SharedSource/Items/Item.cs'), {
      root: 'barotrauma',
      relativePath: 'SharedSource/Items/Item.cs',
    })
    assert.deepEqual(sandbox.parseScopedPath('docs'), {
      root: 'docs',
      relativePath: '',
    })
    assert.deepEqual(sandbox.parseScopedPath('SharedSource/Items/Item.cs', 'barotrauma'), {
      root: 'barotrauma',
      relativePath: 'SharedSource/Items/Item.cs',
    })
    assert.deepEqual(sandbox.parseScopedPath('', 'docs'), {
      root: 'docs',
      relativePath: '',
    })
  })

  it('rejects unknown roots, missing scope, null bytes, and absolute OS paths', () => {
    const { btRoot } = makeSandboxFixture()
    const sandbox = new MultiRootSandbox({ barotrauma: btRoot })

    assert.throws(() => sandbox.parseScopedPath('unknown:file.cs'), /Unknown sandbox root/i)
    assert.throws(() => sandbox.parseScopedPath('file.cs'), /Missing sandbox root scope/i)
    assert.throws(() => sandbox.parseScopedPath('barotrauma:a\0b.cs'), /null byte/i)
    assert.throws(() => sandbox.parseScopedPath('C:\\Windows\\System32\\cmd.exe'), /absolute path/i)
    assert.throws(() => sandbox.parseScopedPath('/etc/passwd'), /absolute path/i)
    assert.throws(() => sandbox.validateAndResolve('docs', 'README.md'), /not configured/i)
  })

  it('rejects .. path traversal and resolves valid paths inside configured roots', () => {
    const { btRoot, docsRoot } = makeSandboxFixture()
    const sandbox = new MultiRootSandbox({ barotrauma: btRoot, docs: docsRoot })

    const resolved = sandbox.resolveScoped('barotrauma:SharedSource/Items/Item.cs')
    assert.equal(resolved.root, 'barotrauma')
    assert.ok(resolved.fullPath.endsWith(join('SharedSource', 'Items', 'Item.cs')))

    assert.throws(
      () => sandbox.resolveScoped('barotrauma:../outside/secret.txt'),
      /traversal/i,
    )
    assert.throws(
      () => sandbox.resolveScoped('docs:../Barotrauma/SharedSource/Items/Item.cs'),
      /traversal/i,
    )
  })

  it('handles case-insensitive path matching on Windows', () => {
    const { btRoot } = makeSandboxFixture()
    const sandbox = new MultiRootSandbox({ barotrauma: btRoot })

    if (process.platform === 'win32') {
      const resolved = sandbox.resolveScoped('BAROTRAUMA:sharedsource/items/item.cs')
      assert.equal(resolved.root, 'barotrauma')
      assert.ok(resolved.fullPath.toLowerCase().endsWith('\\sharedsource\\items\\item.cs'))
    } else {
      const resolved = sandbox.resolveScoped('BAROTRAUMA:SharedSource/Items/Item.cs')
      assert.equal(resolved.root, 'barotrauma')
    }
  })

  it('rejects symlink/junction escapes pointing outside the root', () => {
    const { btRoot, outsideRoot } = makeSandboxFixture()
    const sandbox = new MultiRootSandbox({ barotrauma: btRoot })
    const linkPath = join(btRoot, 'escape-link')

    try {
      symlinkSync(outsideRoot, linkPath, process.platform === 'win32' ? 'junction' : 'dir')
    } catch {
      // Skip if host filesystem disallows link creation in this environment.
      return
    }

    assert.throws(
      () => sandbox.resolveScoped('barotrauma:escape-link/secret.txt'),
      /symlink outside/i,
    )
  })
})

describe('csharp-lexer', () => {
  it('ignores braces inside comments, regular/verbatim/interpolated/raw strings, and char literals', () => {
    const source = [
      'namespace Demo;',
      'public class LexTest',
      '{',
      '    // comment with { } braces',
      '    /* block comment {',
      '       still comment } */',
      '    public string A = "{ }";',
      '    public string B = @"{ ""nested"" }";',
      '    public string C = $"val={1 + 2} }}";',
      '    public string D = """',
      '        { raw string braces }',
      '        """;',
      "    public char E = '{';",
      '    public void Run() { }',
      '}',
    ].join('\n')

    const lines = tokenizeCSharpLines(source, 'shared')
    const types = extractCSharpTypes(source, 'shared')
    assert.equal(types.length, 1)
    assert.equal(types[0].fullName, 'Demo.LexTest')
    assert.equal(types[0].startLine, 2)
    assert.equal(types[0].endLine, 15)

    const members = extractCSharpMembers(lines, types[0].startLine, types[0].endLine, types[0].typeName, types[0].kind)
    const names = members.map(m => m.name)
    assert.deepEqual(names, ['A', 'B', 'C', 'D', 'E', 'Run'])
  })

  it('tracks #if CLIENT / #elif SERVER / #else / #endif branch depths and realms accurately', () => {
    const source = [
      'namespace Barotrauma',
      '{',
      '    public partial class DualSide',
      '    {',
      '#if CLIENT',
      '        public void Render()',
      '        {',
      '            Draw();',
      '        }',
      '#elif SERVER',
      '        public void Broadcast()',
      '        {',
      '            Send();',
      '        }',
      '#else',
      '        public void Fallback()',
      '        {',
      '        }',
      '#endif',
      '#if DEBUG',
      '        public void DebugOnly()',
      '        {',
      '        }',
      '#endif',
      '        public int SharedProp { get; set; }',
      '    }',
      '}',
    ].join('\n')

    const lines = tokenizeCSharpLines(source, 'shared')
    const types = extractCSharpTypes(source, 'shared')
    assert.equal(types.length, 1)
    assert.equal(types[0].isPartial, true)
    assert.equal(types[0].endLine, 26)

    const members = extractCSharpMembers(lines, types[0].startLine, types[0].endLine, types[0].typeName, types[0].kind)
    const byName = new Map(members.map(m => [m.name, m]))
    assert.equal(byName.get('Render')?.realm, 'client')
    assert.equal(byName.get('Broadcast')?.realm, 'server')
    // `#else` following `#elif SERVER` negates to `!SERVER`, which derives `client` in Barotrauma's 2-realm model.
    assert.equal(byName.get('Fallback')?.realm, 'client')
    assert.equal(byName.get('DebugOnly')?.realm, 'shared')
    assert.equal(byName.get('SharedProp')?.realm, 'shared')
  })

  it('does not drift brace depth across split single-branch #if DEBUG try/catch blocks (Item.cs regression)', () => {
    const source = [
      'namespace Barotrauma',
      '{',
      '    public partial class Item',
      '    {',
      '        public void SetTransform(bool hasBody)',
      '        {',
      '            if (hasBody)',
      '            {',
      '#if DEBUG',
      '                try',
      '                {',
      '#endif',
      '                    ApplyTransform();',
      '#if DEBUG',
      '                }',
      '                catch (Exception e)',
      '                {',
      '                    Log(e);',
      '                }',
      '#endif',
      '            }',
      '        }',
      '',
      '        public void Use(float deltaTime)',
      '        {',
      '            RunEffect(deltaTime);',
      '        }',
      '    }',
      '}',
    ].join('\n')

    const lines = tokenizeCSharpLines(source, 'shared')
    assert.equal(lines[lines.length - 1].braceDepthAfter, 0)

    const types = extractCSharpTypes(source, 'shared')
    assert.equal(types.length, 1)
    assert.equal(types[0].startLine, 3)
    assert.equal(types[0].endLine, 28)

    const members = extractCSharpMembers(lines, types[0].startLine, types[0].endLine, types[0].typeName, types[0].kind)
    const byName = new Map(members.map(m => [m.name, m]))
    assert.equal(byName.get('SetTransform')?.kind, 'method')
    assert.equal(byName.get('SetTransform')?.startLine, 5)
    assert.equal(byName.get('SetTransform')?.endLine, 22)
    assert.equal(byName.get('Use')?.kind, 'method')
    assert.equal(byName.get('Use')?.startLine, 24)
    assert.equal(byName.get('Use')?.endLine, 27)
  })

  it('extracts Allman braces, XML summaries, attributes, base types, nested types, and enum values', () => {
    const source = [
      'namespace Barotrauma.Items.Components',
      '{',
      '    /// <summary>',
      '    /// Powers the submarine <see cref="Reactor"/> grid.',
      '    /// </summary>',
      '    [Serializable]',
      '    public partial class CustomReactor : Powered, IServerSerializable',
      '    {',
      '        public enum Mode',
      '        {',
      '            /// <summary>Idle state.</summary>',
      '            Idle = 0,',
      '            Active = 1,',
      '        }',
      '',
      '        /// <summary>Current heat.</summary>',
      '        public float Temperature',
      '        {',
      '            get; set;',
      '        }',
      '',
      '        public Dictionary<string, int> Outputs',
      '        {',
      '            get; set;',
      '        }',
      '',
      '        public int InlineProp { get; set; }',
      '',
      '        public event Action? Overheated;',
      '        public CustomReactor() { }',
      '        public void Tick(float dt) { }',
      '    }',
      '}',
    ].join('\n')

    const lines = tokenizeCSharpLines(source, 'shared')
    const types = extractCSharpTypes(source, 'shared')
    assert.equal(types.length, 2)

    const reactor = types.find(t => t.typeName === 'CustomReactor')!
    assert.equal(reactor.fullName, 'Barotrauma.Items.Components.CustomReactor')
    assert.deepEqual(reactor.baseTypes, ['Powered', 'IServerSerializable'])
    assert.deepEqual(reactor.attributes, ['[Serializable]'])
    assert.equal(reactor.docSummary, 'Powers the submarine Reactor grid.')

    const members = extractCSharpMembers(lines, reactor.startLine, reactor.endLine, reactor.typeName, reactor.kind)
    const map = new Map(members.map(m => [m.name, m]))
    assert.equal(map.get('Temperature')?.kind, 'property')
    assert.equal(map.get('Temperature')?.docSummary, 'Current heat.')
    assert.equal(map.get('Outputs')?.kind, 'property')
    assert.equal(map.get('InlineProp')?.kind, 'property')
    assert.equal(map.get('Overheated')?.kind, 'event')
    assert.equal(map.get('CustomReactor')?.kind, 'constructor')
    assert.equal(map.get('Tick')?.kind, 'method')

    const modeEnum = types.find(t => t.typeName === 'Mode')!
    assert.equal(modeEnum.fullName, 'Barotrauma.Items.Components.CustomReactor.Mode')
    const enumMembers = extractCSharpMembers(lines, modeEnum.startLine, modeEnum.endLine, modeEnum.typeName, modeEnum.kind)
    assert.deepEqual(enumMembers.map(m => m.name), ['Idle', 'Active'])
    assert.equal(enumMembers[0].docSummary, 'Idle state.')
  })

  it('summarizes oversized C# blocks while leaving short blocks unchanged', () => {
    const shortLines = ['class A', '{', '    void Foo() { }', '}']
    const shortRes = summarizeCSharpBlock(shortLines, 10)
    assert.equal(shortRes.truncated, false)
    assert.equal(shortRes.text, shortLines.join('\n'))

    const longLines = [
      'public class Big',
      '{',
      '    public int Value { get; set; }',
      '    public void Compute()',
      '    {',
      '        int x = 1;',
      '        int y = 2;',
      '        if (x < y)',
      '        {',
      '            x += y;',
      '        }',
      '    }',
      '}',
    ]
    const longRes = summarizeCSharpBlock(longLines, 8, 100)
    assert.equal(longRes.truncated, true)
    assert.ok(longRes.text.includes('public void Compute()'))
    assert.ok(longRes.text.includes('// ... implementation hidden'))
    assert.ok(!longRes.text.includes('x += y;'))
  })
})

describe('fts helpers', () => {
  it('builds safe FTS5 queries for words, reserved keywords, dotted identifiers, and phrases', () => {
    assert.equal(buildFtsQuery('   '), null)
    assert.equal(buildFtsQuery('***'), null)
    assert.equal(buildFtsQuery('reactor'), '"reactor"*')
    assert.equal(buildFtsQuery('x'), '"x"')
    assert.equal(buildFtsQuery('AND'), '"AND"')
    assert.equal(buildFtsQuery('item.use'), '"item.use"')
    assert.equal(buildFtsQuery('Components.Reactor'), '"Components.Reactor"')
    assert.equal(buildFtsQuery('Barotrauma.Item'), '"Barotrauma.Item"')
    assert.equal(buildFtsQuery('damage OR heal'), '"damage"* "OR" "heal"*')
    assert.equal(buildFtsQuery('damage heal', 'or'), '"damage"* OR "heal"*')
    assert.equal(buildFtsQuery('hello "world foo"'), '"hello"* "world foo"')
    assert.equal(buildFtsQuery('hello world', 'phrase'), '"hello world"')
  })

  it('escapes SQL LIKE wildcards and backslashes', () => {
    assert.equal(escapeLikePattern('100%_test\\path'), '100\\%\\_test\\\\path')
  })
})
