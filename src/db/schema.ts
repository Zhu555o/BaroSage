import { existsSync, mkdirSync, renameSync, rmSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

export interface OpenDatabaseOptions {
  readonly?: boolean
}

export const SCHEMA_VERSION = '2'

export const FTS_TABLES = [
  'csharp_symbols_fts',
  'xml_serialize_props_fts',
  'xml_defs_fts',
  'lua_hooks_fts',
  'lua_globals_fts',
  'harmony_patches_fts',
  'console_commands_fts',
  'mod_docs_fts',
] as const

export function openDatabase(
  dbPath: string,
  options: OpenDatabaseOptions = {},
): DatabaseSync {
  const readonly = options.readonly ?? false

  if (!readonly && dbPath !== ':memory:') {
    mkdirSync(dirname(dbPath), { recursive: true })
  }

  const db = new DatabaseSync(dbPath, { readOnly: readonly })

  if (!readonly && dbPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;')
    db.exec('PRAGMA synchronous = NORMAL;')
  }
  db.exec('PRAGMA foreign_keys = ON;')

  return db
}

export function initSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS csharp_symbols (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      repo TEXT NOT NULL,
      project TEXT NOT NULL,
      side TEXT NOT NULL,
      realm TEXT NOT NULL,
      namespace TEXT,
      typeName TEXT NOT NULL,
      fullName TEXT NOT NULL,
      kind TEXT NOT NULL,
      filePath TEXT NOT NULL,
      startLine INTEGER NOT NULL,
      endLine INTEGER NOT NULL,
      isPartial INTEGER NOT NULL DEFAULT 0,
      baseTypesJson TEXT NOT NULL DEFAULT '[]',
      attributesJson TEXT NOT NULL DEFAULT '[]',
      docSummary TEXT,
      membersJson TEXT NOT NULL DEFAULT '[]',
      memberNamesText TEXT NOT NULL DEFAULT '',
      UNIQUE(repo, filePath, fullName, startLine)
    );

    CREATE INDEX IF NOT EXISTS idx_csharp_type ON csharp_symbols(typeName);
    CREATE INDEX IF NOT EXISTS idx_csharp_full ON csharp_symbols(fullName);
    CREATE INDEX IF NOT EXISTS idx_csharp_repo_realm ON csharp_symbols(repo, realm);

    CREATE VIRTUAL TABLE IF NOT EXISTS csharp_symbols_fts USING fts5(
      typeName,
      fullName,
      namespace,
      docSummary,
      memberNamesText,
      baseTypesJson,
      content='csharp_symbols',
      content_rowid='id',
      tokenize='unicode61 tokenchars ''_'''
    );

    CREATE TABLE IF NOT EXISTS xml_serialize_props (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      repo TEXT NOT NULL,
      ownerType TEXT NOT NULL,
      ownerFullName TEXT,
      memberName TEXT NOT NULL,
      memberType TEXT,
      xmlName TEXT,
      defaultValue TEXT,
      isSaveable INTEGER NOT NULL DEFAULT 0,
      description TEXT,
      filePath TEXT NOT NULL,
      line INTEGER NOT NULL,
      realm TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_serialize_owner ON xml_serialize_props(ownerType);
    CREATE INDEX IF NOT EXISTS idx_serialize_member ON xml_serialize_props(memberName);

    CREATE VIRTUAL TABLE IF NOT EXISTS xml_serialize_props_fts USING fts5(
      ownerType,
      ownerFullName,
      memberName,
      xmlName,
      description,
      content='xml_serialize_props',
      content_rowid='id',
      tokenize='unicode61 tokenchars ''_'''
    );

    CREATE TABLE IF NOT EXISTS xml_defs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      repo TEXT NOT NULL,
      category TEXT NOT NULL,
      contentType TEXT,
      identifier TEXT NOT NULL,
      name TEXT,
      displayName TEXT,
      variantOf TEXT,
      isOverride INTEGER NOT NULL DEFAULT 0,
      tagsJson TEXT NOT NULL DEFAULT '[]',
      tagsText TEXT NOT NULL DEFAULT '',
      filePath TEXT NOT NULL,
      startLine INTEGER NOT NULL,
      endLine INTEGER NOT NULL,
      rawXml TEXT NOT NULL,
      summary TEXT,
      referencedHooksJson TEXT NOT NULL DEFAULT '[]'
    );

    CREATE INDEX IF NOT EXISTS idx_xml_defs_id ON xml_defs(identifier);
    CREATE INDEX IF NOT EXISTS idx_xml_defs_cat ON xml_defs(category);

    CREATE VIRTUAL TABLE IF NOT EXISTS xml_defs_fts USING fts5(
      identifier,
      name,
      displayName,
      category,
      tagsText,
      summary,
      content='xml_defs',
      content_rowid='id',
      tokenize='unicode61 tokenchars ''_'''
    );

    CREATE TABLE IF NOT EXISTS lua_hooks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      luaName TEXT NOT NULL,
      eventInterface TEXT,
      eventMethod TEXT,
      targetType TEXT,
      targetMethod TEXT,
      realm TEXT NOT NULL,
      returnBehavior TEXT,
      signature TEXT,
      docSummary TEXT,
      sourceKind TEXT NOT NULL,
      filePath TEXT NOT NULL,
      line INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_lua_hooks_name ON lua_hooks(luaName);
    CREATE INDEX IF NOT EXISTS idx_lua_hooks_target ON lua_hooks(targetType, targetMethod);

    CREATE VIRTUAL TABLE IF NOT EXISTS lua_hooks_fts USING fts5(
      luaName,
      eventInterface,
      eventMethod,
      targetType,
      targetMethod,
      docSummary,
      content='lua_hooks',
      content_rowid='id',
      tokenize='unicode61 tokenchars ''_'''
    );

    CREATE TABLE IF NOT EXISTS lua_globals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      kind TEXT NOT NULL,
      targetCsType TEXT,
      realm TEXT NOT NULL,
      isRestricted INTEGER NOT NULL DEFAULT 0,
      description TEXT,
      filePath TEXT NOT NULL,
      line INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_lua_globals_name ON lua_globals(name);
    CREATE INDEX IF NOT EXISTS idx_lua_globals_target ON lua_globals(targetCsType);

    CREATE VIRTUAL TABLE IF NOT EXISTS lua_globals_fts USING fts5(
      name,
      kind,
      targetCsType,
      description,
      content='lua_globals',
      content_rowid='id',
      tokenize='unicode61 tokenchars ''_'''
    );

    CREATE TABLE IF NOT EXISTS harmony_patches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      targetType TEXT NOT NULL,
      targetMethod TEXT,
      patchType TEXT NOT NULL,
      patchClass TEXT NOT NULL,
      patchMethod TEXT NOT NULL,
      realm TEXT NOT NULL,
      emitsHook TEXT,
      filePath TEXT NOT NULL,
      line INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_harmony_target ON harmony_patches(targetType, targetMethod);
    CREATE INDEX IF NOT EXISTS idx_harmony_hook ON harmony_patches(emitsHook);

    CREATE VIRTUAL TABLE IF NOT EXISTS harmony_patches_fts USING fts5(
      targetType,
      targetMethod,
      patchClass,
      patchMethod,
      emitsHook,
      content='harmony_patches',
      content_rowid='id',
      tokenize='unicode61 tokenchars ''_'''
    );

    CREATE TABLE IF NOT EXISTS console_commands (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      repo TEXT NOT NULL,
      name TEXT NOT NULL,
      realm TEXT NOT NULL,
      usage TEXT,
      help TEXT,
      filePath TEXT NOT NULL,
      line INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_console_cmd_name ON console_commands(name);

    CREATE VIRTUAL TABLE IF NOT EXISTS console_commands_fts USING fts5(
      name,
      usage,
      help,
      content='console_commands',
      content_rowid='id',
      tokenize='unicode61 tokenchars ''_'''
    );

    CREATE TABLE IF NOT EXISTS mod_docs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      repo TEXT NOT NULL,
      docPath TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      headingsText TEXT NOT NULL,
      linksJson TEXT NOT NULL,
      summary TEXT NOT NULL,
      content TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_mod_docs_category ON mod_docs(category);
    CREATE INDEX IF NOT EXISTS idx_mod_docs_title ON mod_docs(title);

    CREATE VIRTUAL TABLE IF NOT EXISTS mod_docs_fts USING fts5(
      docPath,
      title,
      category,
      headingsText,
      summary,
      content,
      content='mod_docs',
      content_rowid='id',
      tokenize='unicode61 tokenchars ''_'''
    );
  `)
}

let savepointCounter = 0

export function withTransaction<T>(db: DatabaseSync, fn: () => T): T {
  const spName = `sp_barosage_${++savepointCounter}`
  db.exec(`SAVEPOINT ${spName};`)
  try {
    const result = fn()
    db.exec(`RELEASE SAVEPOINT ${spName};`)
    return result
  } catch (error) {
    try {
      db.exec(`ROLLBACK TO SAVEPOINT ${spName};`)
      db.exec(`RELEASE SAVEPOINT ${spName};`)
    } catch {
      // Ignore rollback failure if connection is already broken.
    }
    throw error
  }
}

export function rebuildFts(db: DatabaseSync): void {
  for (const table of FTS_TABLES) {
    db.exec(`INSERT INTO ${table}(${table}) VALUES('rebuild');`)
  }
}

export function setMeta(db: DatabaseSync, key: string, value: string): void {
  db.prepare(
    'INSERT INTO meta (key, value) VALUES ($key, $value) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
  ).run({ $key: key, $value: value })
}

export function getMeta(db: DatabaseSync, key: string): string | null {
  const row = db
    .prepare('SELECT value FROM meta WHERE key = $key')
    .get({ $key: key }) as { value: string } | undefined
  return row?.value ?? null
}

/**
 * Builds a fresh SQLite database at a temp path, populates & rebuilds FTS indexes,
 * checkpoints into a single clean file, and atomically swaps it over `targetPath`.
 */
export async function atomicBuildDatabase(
  targetPath: string,
  builderFn: (db: DatabaseSync) => void | Promise<void>,
): Promise<void> {
  mkdirSync(dirname(targetPath), { recursive: true })
  const tempPath = `${targetPath}.tmp-${process.pid}-${Date.now()}`
  const db = openDatabase(tempPath, { readonly: false })

  let closed = false
  try {
    initSchema(db)
    await builderFn(db)
    rebuildFts(db)
    db.exec('PRAGMA wal_checkpoint(TRUNCATE);')
    db.exec('PRAGMA journal_mode = DELETE;')
    db.close()
    closed = true

    for (const suffix of ['-wal', '-shm']) {
      const sidecar = `${targetPath}${suffix}`
      if (existsSync(sidecar)) {
        rmSync(sidecar, { force: true })
      }
    }

    renameSync(tempPath, targetPath)
  } catch (error) {
    if (!closed) {
      try {
        db.close()
      } catch {
        // Ignore close error during failure cleanup.
      }
    }
    for (const suffix of ['', '-wal', '-shm']) {
      const leftover = `${tempPath}${suffix}`
      if (existsSync(leftover)) {
        rmSync(leftover, { force: true })
      }
    }
    throw error
  }
}
