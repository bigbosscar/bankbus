/**
 * PostgreSQL binary resolution + small process helpers.
 *
 * Works on Windows, macOS and Linux. Binaries are looked up in this order:
 *
 *   1. PG_BIN / PGBIN        — directory containing pg_ctl, initdb, psql
 *   2. PSQL_PATH             — explicit path to psql (kept for compatibility)
 *   3. PATH                  — `psql`, `pg_ctl`, ... as provided by the system
 *   4. common install dirs   — Program Files, Homebrew, Postgres.app, apt, yum
 *
 * Both layouts are handled:
 *   <root>/bin            e.g. D:\Program Files 2\PostgreSQL\bin
 *   <root>/<version>/bin  e.g. C:\Program Files\PostgreSQL\16\bin
 *                              /usr/lib/postgresql/16/bin
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { homedir, platform } from 'node:os';
import net from 'node:net';

const isWin = platform() === 'win32';

/** `psql` -> `psql.exe` on Windows. */
export const exeName = (name) => (isWin ? `${name}.exe` : name);

const cache = new Map();

/** Directories that may contain PostgreSQL installations. */
function installRoots() {
  const list = [];
  const custom = process.env.BANKBUS_PG_ROOT;
  if (custom) list.push(custom);

  if (isWin) {
    const pf = process.env.ProgramFiles || 'C:\\Program Files';
    const pf86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
    const local = process.env.LOCALAPPDATA || join(homedir(), 'AppData', 'Local');
    list.push(
      join(pf, 'PostgreSQL'),
      join(pf86, 'PostgreSQL'),
      join(local, 'PostgreSQL'),
    );
    for (const drive of ['C:', 'D:', 'E:', 'F:']) {
      list.push(
        `${drive}\\PostgreSQL`,
        `${drive}\\Program Files\\PostgreSQL`,
        `${drive}\\Program Files 2\\PostgreSQL`,
        `${drive}\\Program Files (x86)\\PostgreSQL`,
      );
    }
  } else if (platform() === 'darwin') {
    list.push(
      '/opt/homebrew/opt',
      '/usr/local/opt',
      '/Applications/Postgres.app/Contents/Versions',
      '/Library/PostgreSQL',
    );
  } else {
    list.push('/usr/lib/postgresql', '/usr/pgsql', '/usr/local/pgsql', '/opt/pgsql');
  }
  return list;
}

/** `bin` dirs under one root, newest version first. */
function binDirsUnder(root) {
  const out = [join(root, 'bin')];
  if (!existsSync(root)) return out;

  let entries = [];
  try {
    entries = readdirSync(root, { withFileTypes: true });
  } catch {
    return out;
  }

  const versioned = entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort((a, b) => {
      const num = (value) => Number.parseFloat(String(value).replace(/[^0-9.]/g, '')) || 0;
      return num(b) - num(a);
    });

  for (const name of versioned) out.push(join(root, name, 'bin'));
  return out;
}

/** Full path of a PostgreSQL binary, or null when it cannot be found. */
export function resolveBin(name) {
  const key = exeName(name);
  if (cache.has(key)) return cache.get(key);

  const candidates = [];

  const explicitDir = process.env.PG_BIN || process.env.PGBIN;
  if (explicitDir) candidates.push(join(explicitDir, key));
  if (name === 'psql' && process.env.PSQL_PATH) candidates.push(process.env.PSQL_PATH);

  // Let the OS resolve it from PATH first — that is what users expect.
  const probe = spawnSync(key, ['--version'], { encoding: 'utf8' });
  if (probe.status === 0) {
    cache.set(key, key);
    return key;
  }

  for (const root of installRoots()) {
    for (const dir of binDirsUnder(root)) candidates.push(join(dir, key));
  }

  const found = candidates.find((candidate) => existsSync(candidate)) ?? null;
  cache.set(key, found);
  return found;
}

/** Same as resolveBin but throws a message the user can act on. */
export function requireBin(name) {
  const bin = resolveBin(name);
  if (bin) return bin;

  throw new Error(
    [
      `"${name}" олдсонгүй — PostgreSQL суулгасан эсэхээ шалгана уу.`,
      '  • PostgreSQL-ийг суулгаад PATH-д нэмбэл хангалттай.',
      '  • Эсвэл PG_BIN орчны хувьсагчаар bin фолдерыг заана:',
      '      PowerShell : $env:PG_BIN = "C:\\Program Files\\PostgreSQL\\16\\bin"',
      '      macOS/Linux: export PG_BIN=/usr/lib/postgresql/16/bin',
    ].join('\n'),
  );
}

/** Parse DATABASE_URL into its parts, with the project default as fallback. */
export function databaseConfig(fallback = 'postgres://bankbus:bankbus_dev_pw@127.0.0.1:5433/bank_bus') {
  const raw = process.env.DATABASE_URL || fallback;
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error(`DATABASE_URL буруу форматтай: ${raw}`);
  }
  return {
    raw,
    host: url.hostname || '127.0.0.1',
    port: Number(url.port || 5432),
    user: decodeURIComponent(url.username) || 'postgres',
    password: url.password ? decodeURIComponent(url.password) : '',
    database: decodeURIComponent(url.pathname.replace(/^\//, '')) || 'postgres',
  };
}

/** True when something is already accepting connections on host:port. */
export function portOpen(port, host = '127.0.0.1', timeout = 500) {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host });
    const finish = (value) => {
      socket.destroy();
      resolve(value);
    };
    socket.once('connect', () => finish(true));
    socket.once('error', () => finish(false));
    socket.setTimeout(timeout, () => finish(false));
  });
}

/** Synchronous spawn that never throws; returns { status, stdout, stderr }. */
export function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    encoding: 'utf8',
    ...options,
  });
  return {
    status: result.status ?? 1,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
    error: result.error,
  };
}

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
