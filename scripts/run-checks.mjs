#!/usr/bin/env node
/**
 * db/consistency-checks.sql ба db/index-demo.sql-ийг psql-ээр ажиллуулж,
 * үр дүнг docs/CHECKS-RESULTS.md-д бичээд docs/PROJECT-REPORT.md-ийн
 * "<!-- AUTO:CHECKS:START --> … <!-- AUTO:CHECKS:END -->" хэсэгт буулгана.
 *
 * Ашиглах:
 *   node scripts/run-checks.mjs            # ажиллуулж, тайланд бичнэ
 *   node scripts/run-checks.mjs --check    # зөвхөн ажиллуулж шалгана
 *
 * Тохиргоо: DATABASE_URL (scripts/lib/pg.mjs-тэй ижил).
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { databaseConfig, requireBin } from './lib/pg.mjs';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const checkOnly = process.argv.includes('--check');
const config = databaseConfig();

let psql;
try {
  psql = requireBin('psql');
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const env = {
  ...process.env,
  PGPASSWORD: config.password,
  PGCLIENTENCODING: 'UTF8',
};

const baseArgs = [
  '-h', config.host,
  '-p', String(config.port),
  '-U', config.user,
  '-d', config.database,
  '-v', 'ON_ERROR_STOP=1',
];

/** psql-ийн гаралтаас зөвхөн тохиргоо/туслах мөрүүдийг хасна. */
function clean(output) {
  return output
    .split(/\r?\n/)
    .filter((line) => !/^(Border style is|Pager usage is|Output format is|Expanded display is)\b/.test(line.trim()))
    .filter((line) => !/^(CREATE VIEW|DROP VIEW)$/.test(line.trim()))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function runFile(relativePath) {
  const started = Date.now();
  const result = spawnSync(psql, [...baseArgs, '-f', join(root, relativePath)], {
    env,
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  });

  if (result.status !== 0) {
    throw new Error(`${relativePath} амжилтгүй:\n${result.stderr || result.stdout}`);
  }
  console.log(`✓ ${relativePath} (${Date.now() - started} ms)`);
  return clean(result.stdout || '');
}

const sections = [
  {
    title: '1. Хүснэгт бүрийн ачааллын шалгалт',
    file: 'db/verify-tables.sql',
    note:
      'CREATE TABLE ба жишиг өгөгдлийн дараа хүснэгт бүрт `SELECT` ажиллуулж ' +
      'шалгав (гэрийн даалгаврын шаардлага). Мөрийн тоо, төлөөлөх мөрүүд, ' +
      'баганын бүртгэл гэсэн гурван хэсэгтэй.',
  },
  {
    title: '2. Өгөгдлийн бүрэн бүтэн байдлын шалгалт',
    file: 'db/consistency-checks.sql',
    note:
      'Бизнес дүрэм бүрийг зөрчсөн мөрийн тоог гаргана. `0` нь зөрчил байхгүй, ' +
      'өөрөөр хэлбэл дүрэм биелж байна гэсэн үг — хоосон/тэг үр дүн нь алдаа биш.',
  },
  {
    title: '3. Индексийн үр нөлөө (EXPLAIN ANALYZE)',
    file: 'db/index-demo.sql',
    note:
      '`idx_transaction_account_date` индекс байгаа үе, түр хасагдсан үе, ' +
      'албадан ашигласан үеийн гүйцэтгэлийн төлөвлөгөөг харьцуулна.',
  },
];

const blocks = [];
for (const section of sections) {
  const output = runFile(section.file);
  blocks.push(
    [
      `### ${section.title}`,
      '',
      section.note,
      '',
      `Эх файл: \`${section.file}\``,
      '',
      '```text',
      output,
      '```',
      '',
    ].join('\n'),
  );
}

const generated = [
  '<!-- Энэ хэсгийг scripts/run-checks.mjs автоматаар үүсгэнэ. Гараар засах боломжгүй. -->',
  `<!-- ${new Date().toISOString()} · ${sections.length} шалгалтын багц -->`,
  '',
  ...blocks,
].join('\n');

if (!checkOnly) {
  writeFileSync(join(root, 'docs', 'CHECKS-RESULTS.md'), generated, 'utf8');

  const reportPath = join(root, 'docs', 'PROJECT-REPORT.md');
  if (existsSync(reportPath)) {
    const report = readFileSync(reportPath, 'utf8');
    const start = '<!-- AUTO:CHECKS:START -->';
    const end = '<!-- AUTO:CHECKS:END -->';

    if (report.includes(start) && report.includes(end)) {
      const updated = report.replace(
        new RegExp(`${start}[\\s\\S]*?${end}`),
        `${start}\n\n${generated}\n${end}`,
      );
      writeFileSync(reportPath, updated, 'utf8');
      console.log('✓ docs/PROJECT-REPORT.md шинэчлэгдлээ');
    } else {
      console.log('! docs/PROJECT-REPORT.md дотор AUTO:CHECKS маркер олдсонгүй');
    }
  }
}

console.log(
  checkOnly
    ? '✓ Шалгалт дууслаа (файл бичигдээгүй)'
    : '✓ docs/CHECKS-RESULTS.md бичигдлээ',
);
