#!/usr/bin/env node
/**
 * Bank Bus — portable local PostgreSQL control.
 *
 *   node scripts/db.mjs start      # create the cluster on first run, then start it
 *   node scripts/db.mjs stop       # stop it
 *   node scripts/db.mjs status     # show what is running
 *   node scripts/db.mjs reset      # delete the cluster and start a fresh one
 *   node scripts/db.mjs stop-all   # stop web (3000), api (4000) and the database
 *
 * Options:
 *   --port <n>        listen port            (default: port from DATABASE_URL, else 5433)
 *   --data-dir <path> cluster directory      (default: PGDATA, else <repo>/.pgdata)
 *   --user <name>     superuser to create    (default: user from DATABASE_URL)
 *   --force           required by `reset`
 *
 * Works on Windows, macOS and Linux — it only needs `pg_ctl`/`initdb`/`psql`
 * to be reachable (see scripts/lib/pg.mjs for the lookup order).
 */
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { platform } from 'node:os';

import { databaseConfig, portOpen, requireBin, run, sleep } from './lib/pg.mjs';

const isWin = platform() === 'win32';
const root = dirname(dirname(fileURLToPath(import.meta.url)));

const WEB_PORT = 3000;
const API_PORT = 4000;

function parseArgs(argv) {
  const options = { command: 'start', force: false, rest: [] };
  const known = new Set(['start', 'stop', 'status', 'reset', 'stop-all', 'psql']);

  let index = 0;
  if (argv.length > 0 && known.has(argv[0])) {
    options.command = argv[0];
    index = 1;
  }

  // `db.mjs psql -c "SELECT 1"` — үлдсэн аргумент psql-д шууд дамжина
  if (options.command === 'psql') {
    options.rest = argv.slice(index);
    return options;
  }

  for (; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--force') options.force = true;
    else if (arg === '--port') options.port = Number(argv[++index]);
    else if (arg === '--data-dir') options.dataDir = resolve(argv[++index]);
    else if (arg === '--user') options.user = argv[++index];
    else if (arg.startsWith('--')) throw new Error(`Unknown option: ${arg}`);
    else options.command = arg;
  }

  if (options.port !== undefined && !Number.isInteger(options.port)) {
    throw new Error('--port must be an integer');
  }
  return options;
}

const options = parseArgs(process.argv.slice(2));
const config = databaseConfig();

const port = options.port ?? config.port;
const dataDir = options.dataDir ?? (process.env.PGDATA ? resolve(process.env.PGDATA) : join(root, '.pgdata'));
const superuser = options.user ?? config.user;
const logFile = join(dataDir, 'server.log');

function serverMajorVersion() {
  try {
    const output = run(requireBin('pg_ctl'), ['--version']).stdout;
    const match = output.match(/(\d+)(?:\.\d+)?/);
    return match ? Number(match[1]) : null;
  } catch {
    return null;
  }
}

function clusterMajorVersion(dir) {
  const file = join(dir, 'PG_VERSION');
  if (!existsSync(file)) return null;
  const value = Number(readFileSync(file, 'utf8').trim().split('.')[0]);
  return Number.isInteger(value) ? value : null;
}

async function waitForPort(target, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await portOpen(target)) return true;
    await sleep(250);
  }
  return false;
}

function initCluster() {
  const initdb = requireBin('initdb');
  console.log(`• Шинэ кластер үүсгэж байна: ${dataDir}`);
  mkdirSync(dataDir, { recursive: true });

  const result = run(initdb, [
    '-D', dataDir,
    '-U', superuser,
    '--auth=trust',
    '--encoding=UTF8',
    '--no-locale',
  ]);

  if (result.status !== 0) {
    throw new Error(`initdb амжилтгүй:\n${result.stderr || result.stdout}`);
  }
  console.log(`✓ Кластер бэлэн (superuser: ${superuser})`);
}

async function start() {
  if (await portOpen(port)) {
    console.log(`• ${port} порт аль хэдийн ажиллаж байна — эхлүүлэх шаардлагагүй.`);
    console.log(`  ${config.raw}`);
    return 0;
  }

  const pgCtl = requireBin('pg_ctl');
  const binaryMajor = serverMajorVersion();

  if (!existsSync(join(dataDir, 'PG_VERSION'))) {
    initCluster();
  } else {
    const dataMajor = clusterMajorVersion(dataDir);
    if (binaryMajor && dataMajor && binaryMajor !== dataMajor) {
      throw new Error(
        [
          `Кластерын хувилбар (${dataMajor}) нь суулгасан PostgreSQL (${binaryMajor})-тэй таарахгүй.`,
          `  Кластер: ${dataDir}`,
          '  Сонголтууд:',
          '    node scripts/db.mjs reset --force          # хуучин кластерыг устгаж шинээр үүсгэнэ',
          `    node scripts/db.mjs start --data-dir <өөр_фолдер>`,
        ].join('\n'),
      );
    }
  }

  console.log(`• Postgres эхлүүлж байна (порт ${port}) …`);

  // stdio is ignored on purpose: pg_ctl leaves the postmaster running with the
  // inherited handles, which would make spawnSync wait forever on Windows.
  // Readiness is verified by polling the port instead of `pg_ctl -w`.
  const result = run(
    pgCtl,
    ['-D', dataDir, '-l', logFile, '-o', `-p ${port} -c listen_addresses=127.0.0.1`, 'start'],
    { stdio: 'ignore' },
  );

  if (!(await waitForPort(port))) {
    let detail = '';
    if (existsSync(logFile)) {
      detail = readFileSync(logFile, 'utf8').split(/\r?\n/).slice(-12).join('\n');
    }
    throw new Error(
      `Postgres эхлэхэд алдаа гарлаа (pg_ctl status ${result.status}).\n${detail}\nЛог: ${logFile}`,
    );
  }

  console.log(`✓ Postgres ажиллаж байна: postgres://${superuser}@127.0.0.1:${port}/${config.database}`);
  return 0;
}

function pidsListeningOn(target) {
  if (isWin) {
    const output = run('netstat', ['-ano', '-p', 'tcp']).stdout;
    const pattern = new RegExp(`:${target}\\s+\\S+\\s+LISTENING\\s+(\\d+)`, 'g');
    return [...output.matchAll(pattern)].map((match) => Number(match[1]));
  }
  const output = run('sh', ['-c', `lsof -ti tcp:${target} 2>/dev/null || true`]).stdout;
  return output.split(/\s+/).filter(Boolean).map(Number);
}

function killListeners(target) {
  const pids = [...new Set(pidsListeningOn(target))].filter(Number.isInteger);
  for (const pid of pids) {
    if (isWin) run('taskkill', ['/PID', String(pid), '/F']);
    else run('kill', ['-9', String(pid)]);
  }
  return pids;
}

async function stop() {
  if (!(await portOpen(port))) {
    console.log(`• ${port} порт дээр Postgres ажиллахгүй байна.`);
    return 0;
  }

  if (existsSync(join(dataDir, 'PG_VERSION'))) {
    const pgCtl = requireBin('pg_ctl');
    run(pgCtl, ['-D', dataDir, '-m', 'fast', 'stop'], { stdio: 'ignore' });
    await sleep(600);
    if (!(await portOpen(port))) {
      console.log(`✓ Postgres зогслоо (${dataDir}).`);
      return 0;
    }
  }

  const pids = killListeners(port);
  if (!pids.length) {
    console.log(`• ${port} порт дээр зогсоох процесс олдсонгүй.`);
    return 0;
  }
  console.log(`✓ ${port} портын процесс зогслоо (PID ${pids.join(', ')}).`);
  return 0;
}

async function status() {
  const running = await portOpen(port);
  console.log('PostgreSQL төлөв');
  console.log(`  Кластер фолдер : ${dataDir}${existsSync(dataDir) ? '' : '  (байхгүй)'}`);
  console.log(`  Кластер хувилбар: ${clusterMajorVersion(dataDir) ?? '—'}`);
  console.log(`  Суулгасан бинар  : ${serverMajorVersion() ?? '—'}`);
  console.log(`  Порт            : ${port} — ${running ? 'ажиллаж байна' : 'унтраалгатай'}`);
  console.log(`  Датабааз        : ${config.database}`);
  console.log(`  URL             : ${config.raw}`);
  return 0;
}

async function reset() {
  if (!options.force) {
    throw new Error(
      `Кластерыг устгах бол --force нэмнэ үү:\n  node scripts/db.mjs reset --force\n  (устгах фолдер: ${dataDir})`,
    );
  }
  if (await portOpen(port)) {
    await stop();
  }
  if (existsSync(dataDir)) {
    rmSync(dataDir, { recursive: true, force: true });
    console.log(`✓ Устгав: ${dataDir}`);
  }
  return start();
}

async function stopAll() {
  for (const [name, target] of [
    ['Next.js web', WEB_PORT],
    ['Express API', API_PORT],
  ]) {
    const pids = killListeners(target);
    console.log(
      pids.length
        ? `[stop] ${name} (порт ${target}, PID ${pids.join(', ')})`
        : `[skip] ${name} (порт ${target}) ажиллахгүй байна`,
    );
  }

  if (await portOpen(port)) await stop();
  else console.log(`[skip] Postgres (порт ${port}) ажиллахгүй байна`);

  await sleep(300);
  for (const target of [WEB_PORT, API_PORT, port]) {
    const busy = await portOpen(target);
    console.log(`[${busy ? 'warn' : 'ok'}] порт ${target} ${busy ? 'одоо ч ажиллаж байна' : 'чөлөөтэй'}`);
  }
  console.log('\nДахин эхлүүлэх:  npm run db:start  →  npm run db:setup  →  npm run dev:api / dev:web');
  return 0;
}

/**
 * Интерактив psql бүрхүүл нээх (Windows дээр psql PATH-д байхгүй ч ажиллана).
 * Нэмэлт аргументыг psql-д шууд дамжуулна: `db.mjs psql -c "SELECT 1"`.
 */
async function openShell() {
  if (!(await portOpen(port))) {
    throw new Error(
      `Postgres ${port} порт дээр ажиллахгүй байна — эхлээд: npm run db:start`,
    );
  }

  const psql = requireBin('psql');
  const args = [
    '-h', config.host,
    '-p', String(port),
    '-U', config.user,
    '-d', config.database,
    ...options.rest,
  ];

  // Windows дээр консолын кодлолыг UTF-8 болгоно. Үгүй бол psql нь кирилл
  // үсэг агуулсан утгыг WIN1252 руу хөрвүүлэх гэж
  // "character with byte sequence ... has no equivalent in encoding WIN1252"
  // алдаа өгнө.
  if (process.platform === 'win32') {
    spawnSync('cmd', ['/c', 'chcp 65001'], { stdio: 'ignore' });
  }

  console.log(`psql → ${config.database} @ ${config.host}:${port}`);
  console.log('Гарахдаа: \\q   ·   Тусламж: \\?   ·   Хүснэгтүүд: \\dt\n');

  const result = spawnSync(psql, args, {
    stdio: 'inherit',
    env: { ...process.env, PGPASSWORD: config.password, PGCLIENTENCODING: 'UTF8' },
  });
  return result.status ?? 0;
}

const commands = {
  start,
  stop,
  status,
  reset,
  'stop-all': stopAll,
  psql: openShell,
};

const handler = commands[options.command];
if (!handler) {
  console.error(`Тодорхойгүй команд: ${options.command}`);
  console.error(`Боломжит: ${Object.keys(commands).join(', ')}`);
  process.exit(1);
}

try {
  process.exitCode = await handler();
} catch (error) {
  console.error(`\n✗ ${error.message}`);
  process.exitCode = 1;
}
