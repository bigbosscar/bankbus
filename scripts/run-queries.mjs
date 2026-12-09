#!/usr/bin/env node
/**
 * db/queries.sql дэх бүх асуулгыг psql-ээр ажиллуулж, үр дүнг Markdown болгон
 * docs/PROJECT-REPORT.md-ийн "SQL асуулга ба үр дүн" хэсэгт буулгана.
 *
 * Ашиглах:
 *   node scripts/run-queries.mjs
 *   node scripts/run-queries.mjs --check   (зөвхөн ажиллуулж шалгах, файл бичихгүй)
 *
 * Тохиргоо: DATABASE_URL, PSQL_PATH орчны хувьсагч (setup-db.mjs-тэй ижил).
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const psql = process.env.PSQL_PATH ?? 'C:\\Program Files\\PostgreSQL\\18\\bin\\psql.exe';
const checkOnly = process.argv.includes('--check');

const url = new URL(
  process.env.DATABASE_URL ?? 'postgres://bankbus:bankbus_dev_pw@127.0.0.1:5433/bank_bus',
);
const database = url.pathname.replace(/^\//, '') || 'bank_bus';

if (!existsSync(psql)) {
  console.error(`psql олдсонгүй: ${psql}\nPSQL_PATH орчны хувьсагчаар зааж өгнө үү.`);
  process.exit(1);
}

const env = {
  ...process.env,
  PGPASSWORD: decodeURIComponent(url.password),
  PGCLIENTENCODING: 'UTF8',
};
const baseArgs = [
  '-h', url.hostname,
  '-p', url.port || '5432',
  '-U', decodeURIComponent(url.username),
  '-d', database,
  '-v', 'ON_ERROR_STOP=1',
  '--csv',
];

/** queries.sql-ийг "-- @query n" тэмдэглэгээгээр блок болгон хуваана. */
function parseQueries(source) {
  const blocks = source.split(/^-- @query /m).slice(1);
  return blocks.map((chunk) => {
    const idLine = chunk.slice(0, chunk.indexOf('\n'));
    const readMeta = (key) => {
      const match = chunk.match(new RegExp(`^-- @${key}:\\s*(.+)$`, 'm'));
      return match ? match[1].trim() : '';
    };
    const sql = chunk
      .split('\n')
      .slice(1) // эхний мөр нь асуулгын дугаар ("-- @query 7" → "7")
      .filter((line) => !line.trimStart().startsWith('-- @'))
      .join('\n')
      .trim();
    return {
      id: Number(idLine.trim()),
      tier: Number(readMeta('tier')) || 1,
      title: readMeta('title') || `Асуулга ${idLine.trim()}`,
      purpose: readMeta('purpose'),
      sql,
    };
  });
}

/** RFC4180-той нийцсэн энгийн CSV parser. */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];

    if (quoted) {
      if (char === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      quoted = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (char !== '\r') {
      field += char;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((item) => item.length > 0 && !(item.length === 1 && item[0] === ''));
}

const escapeCell = (value) => String(value ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');

function toMarkdownTable(rows, maxRows = 10) {
  if (rows.length === 0) return '_Үр дүн хоосон — өгөгдөлд тохирох мөр байхгүй._';
  const header = rows[0];
  const body = rows.slice(1);
  const lines = [
    `| ${header.map(escapeCell).join(' | ')} |`,
    `| ${header.map(() => '---').join(' | ')} |`,
    ...body.slice(0, maxRows).map((row) => {
      const cells = header.map((_, index) => escapeCell(row[index] ?? ''));
      return `| ${cells.join(' | ')} |`;
    }),
  ];
  if (body.length > maxRows) {
    lines.push(`| _… нийт ${body.length} мөр, эхний ${maxRows}-г харуулав_ |${header
      .slice(1)
      .map(() => ' |')
      .join('')}`);
  }
  return lines.join('\n');
}

const tierNames = {
  1: 'Шатлал 1 — Нэг хүснэгт (SELECT / WHERE / IN / BETWEEN / IS NULL / ORDER BY)',
  2: 'Шатлал 2 — JOIN ба нэгтгэх функц (GROUP BY / COUNT / SUM / LEFT JOIN / FILTER)',
  3: 'Шатлал 3 — Дэд асуулга, харагдац, цонхны функц (NOT EXISTS / IN / VIEW / RANK)',
};

const source = readFileSync(join(root, 'db', 'queries.sql'), 'utf8');
const queries = parseQueries(source);

if (queries.length === 0) {
  console.error('queries.sql-ээс асуулга олдсонгүй.');
  process.exit(1);
}

console.log(`Асуулгын тоо: ${queries.length}\n`);

const sections = [];
let failures = 0;
let lastTier = 0;

for (const query of queries) {
  // SQL-ийг stdin-ээр дамжуулна: Windows дээр `-c` аргумент нь ANSI код
  // хуудас руу хөрвүүлэгдэж, монгол/тире тэмдэгт алдаа өгдөг.
  const result = spawnSync(psql, baseArgs, { env, encoding: 'utf8', input: query.sql });

  if (result.status !== 0) {
    failures += 1;
    console.error(`✗ Асуулга ${query.id} — ${query.title}`);
    console.error((result.stderr || result.stdout).trim().split('\n').slice(0, 4).join('\n'));
    sections.push(
      [
        `### Асуулга ${query.id}. ${query.title}`,
        '',
        `**Зорилго:** ${query.purpose}`,
        '',
        '```sql',
        query.sql,
        '```',
        '',
        `> ⚠️ Асуулга ажилласангүй: ${(result.stderr || '').trim().split('\n')[0]}`,
        '',
      ].join('\n'),
    );
    continue;
  }

  const rows = parseCsv(result.stdout);
  console.log(`✓ Асуулга ${query.id} — ${query.title} (${Math.max(0, rows.length - 1)} мөр)`);

  if (lastTier !== query.tier) {
    lastTier = query.tier;
    sections.push(`### ${tierNames[query.tier]}\n`);
  }

  sections.push(
    [
      `#### Асуулга ${query.id}. ${query.title}`,
      '',
      `**Зорилго:** ${query.purpose}`,
      '',
      '```sql',
      query.sql,
      '```',
      '',
      `**Үр дүн (${Math.max(0, rows.length - 1)} мөр):**`,
      '',
      toMarkdownTable(rows),
      '',
    ].join('\n'),
  );
}

const generated = [
  '<!-- Энэ хэсгийг scripts/run-queries.mjs автоматаар үүсгэнэ. Гараар засах боломжгүй. -->',
  `<!-- ${new Date().toISOString()} · ${queries.length} асуулга · ${failures} алдаа -->`,
  '',
  ...sections,
]
  .join('\n')
  .concat('\n');

writeFileSync(join(root, 'docs', 'QUERY-RESULTS.md'), generated, 'utf8');

const reportPath = join(root, 'docs', 'PROJECT-REPORT.md');
if (!checkOnly && existsSync(reportPath)) {
  const report = readFileSync(reportPath, 'utf8');
  const start = '<!-- AUTO:QUERIES:START -->';
  const end = '<!-- AUTO:QUERIES:END -->';

  if (report.includes(start) && report.includes(end)) {
    const updated = report.replace(
      new RegExp(`${start}[\\s\\S]*?${end}`),
      `${start}\n\n${generated}\n${end}`,
    );
    writeFileSync(reportPath, updated, 'utf8');
    console.log('\n✓ docs/PROJECT-REPORT.md шинэчлэгдлээ');
  }
}

console.log(`✓ docs/QUERY-RESULTS.md бичигдлээ (${queries.length - failures}/${queries.length} амжилттай)`);
if (failures > 0) process.exit(1);
