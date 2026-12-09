#!/usr/bin/env node
/**
 * bank_bus датабаазыг үүсгэж, db/schema.sql + db/seed.sql + db/indexes.sql +
 * db/views.sql ачаална.
 *
 * psql нь PATH, PG_BIN эсвэл PSQL_PATH-ээс автоматаар олдоно
 * (дэлгэрэнгүй: scripts/lib/pg.mjs).
 *
 * Ашиглах: node scripts/setup-db.mjs
 */
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { databaseConfig, requireBin } from "./lib/pg.mjs";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const config = databaseConfig();

let psql;
try {
  psql = requireBin("psql");
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const database = config.database;
if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(database)) {
  console.error(`Датабаазын нэр буруу: ${database}`);
  process.exit(1);
}

const args = [
  "-h",
  config.host,
  "-p",
  String(config.port),
  "-U",
  config.user,
  "-v",
  "ON_ERROR_STOP=1",
];

const env = { ...process.env, PGPASSWORD: config.password };

function run(extraArgs, label) {
  const result = spawnSync(psql, [...args, ...extraArgs], { env, encoding: "utf8" });
  if (result.status !== 0) {
    console.error(`✗ ${label} амжилтгүй`);
    console.error(result.stderr || result.stdout);
    process.exit(result.status ?? 1);
  }
  console.log(`✓ ${label}`);
}

const exists = spawnSync(
  psql,
  [...args, "-d", "postgres", "-tAc", `SELECT 1 FROM pg_database WHERE datname = '${database}'`],
  { env, encoding: "utf8" },
);

if (exists.stdout.trim() !== "1") {
  run(["-d", "postgres", "-c", `CREATE DATABASE ${database}`], `CREATE DATABASE ${database}`);
} else {
  console.log(`• ${database} датабааз байна`);
}

run(["-d", database, "-f", join(root, "db", "schema.sql")], "schema.sql");
run(["-d", database, "-f", join(root, "db", "seed.sql")], "seed.sql");
run(["-d", database, "-f", join(root, "db", "indexes.sql")], "indexes.sql");
run(["-d", database, "-f", join(root, "db", "views.sql")], "views.sql");
console.log(
  "\nБэлэн. Демо нэвтрэх: batbayar@bankbus.mn / Password123!\n" +
    "Асуулгын багц: node scripts/run-queries.mjs (үр дүн → docs/PROJECT-REPORT.md)",
);
