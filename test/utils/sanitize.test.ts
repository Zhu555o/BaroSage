import assert from 'node:assert/strict'
import { join, resolve } from 'node:path'
import { describe, it } from 'node:test'
import { sanitizeRemoteUrl, sanitizeText, toSafeDisplayPath } from '../../src/utils/sanitize.ts'

describe('sanitizeRemoteUrl', () => {
  it('strips username, password, and trailing .git from HTTPS and SSH URLs', () => {
    assert.equal(
      sanitizeRemoteUrl('https://user:secretpass@github.com/org/repo.git'),
      'https://github.com/org/repo',
    )
    assert.equal(
      sanitizeRemoteUrl('https://ghp_exampleToken12345@github.com/org/repo.git'),
      'https://github.com/org/repo',
    )
    assert.equal(
      sanitizeRemoteUrl('ssh://alice:pw@git.example.com:2222/team/proj.git'),
      'ssh://git.example.com:2222/team/proj',
    )
  })

  it('normalizes clean HTTPS URLs and SCP-style git URLs without trailing .git', () => {
    assert.equal(
      sanitizeRemoteUrl('https://github.com/FakeFishGames/Barotrauma.git'),
      'https://github.com/FakeFishGames/Barotrauma',
    )
    assert.equal(
      sanitizeRemoteUrl('https://github.com/FakeFishGames/Barotrauma'),
      'https://github.com/FakeFishGames/Barotrauma',
    )
    assert.equal(
      sanitizeRemoteUrl('git@github.com:org/repo.git'),
      'git@github.com:org/repo',
    )
  })

  it('strips password and trailing .git from malformed SCP-style URLs', () => {
    assert.equal(
      sanitizeRemoteUrl('user:secretpass@github.com:org/repo.git'),
      'user@github.com:org/repo',
    )
  })
})

describe('sanitizeText', () => {
  it('redacts embedded URL credentials, GitHub tokens, and Bearer tokens', () => {
    const raw =
      'fatal: https://bot:supersecret@github.com/o/r.git failed with ghp_1234567890abcdef12345 and github_pat_1234567890abcdef12345 Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.abc'
    const sanitized = sanitizeText(raw)
    assert.ok(!sanitized.includes('supersecret'))
    assert.ok(!sanitized.includes('ghp_1234567890'))
    assert.ok(!sanitized.includes('github_pat_1234567890'))
    assert.ok(!sanitized.includes('eyJhbGciOiJIUzI1NiJ9'))
    assert.ok(sanitized.includes('https://[REDACTED]@github.com/o/r.git'))
    assert.ok(sanitized.includes('Bearer [REDACTED]'))
  })

  it('replaces Windows and POSIX sensitive root prefixes with labels (longest first)', () => {
    const roots = [
      { path: 'D:\\ExampleRoot', label: '<workspace>' },
      { path: 'D:\\ExampleRoot\\BaroSage', label: '<barosage>' },
      { path: '/home/dev/project', label: '<proj>' },
    ]
    const winOut = sanitizeText(
      'ENOENT: open d:/exampleroot/barosage/data/index.db and D:\\ExampleRoot\\Other',
      roots,
    )
    assert.equal(winOut, 'ENOENT: open <barosage>/data/index.db and <workspace>\\Other')

    const posixOut = sanitizeText('Failed reading /home/dev/project/src/index.ts', roots)
    assert.equal(posixOut, 'Failed reading <proj>/src/index.ts')
  })
})

describe('toSafeDisplayPath', () => {
  it('returns portable relative paths inside baseDir and fallback outside', () => {
    const workspace = resolve('tmp-workspace')
    const base = join(workspace, 'BaroSage')
    assert.equal(toSafeDisplayPath(join(base, 'data', 'index.db'), base), 'data/index.db')
    assert.equal(toSafeDisplayPath(join(base, 'docs'), base), 'docs')
    assert.equal(toSafeDisplayPath(base, base), '.')
    assert.equal(
      toSafeDisplayPath(resolve('external-steam', 'Barotrauma', 'Content'), base, '(external)'),
      '(external)',
    )
    assert.equal(
      toSafeDisplayPath(join(workspace, 'OtherRepo'), base, '(outside)'),
      '(outside)',
    )
    assert.equal(toSafeDisplayPath('', base), '')
  })
})
