#!/usr/bin/env node
/**
 * bank_bus датабаазыг үүсгэж, db/schema.sql + db/seed.sql ачаална.
 * Ашиглах: node scripts/setup-db.mjs
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const psql = process.env.PSQL_PATH ?? "C:\\Program Files\\PostgreSQL\\18\\bin\\psql.exe";

const url = new URL(
  process.env.DATABASE_URL ?? "postgres://bankbus:bankbus_dev_pw@127.0.0.1:5433/bank_bus",
);

const database = url.pathname.replace(/^\//, "") || "bank_bus";
const args = [
  "-h",
  url.hostname,
  "-p",
  url.port || "5432",
  "-U",
  decodeURIComponent(url.username),
  "-v",
  "ON_ERROR_STOP=1",
];

if (!existsSync(psql)) {
  console.error(`psql олдсонгүй: ${psql}\nPSQL_PATH орчны хувьсагчаар зааж өгнө үү.`);
  process.exit(1);
}

const env = { ...process.env, PGPASSWORD: decodeURIComponent(url.password) };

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
