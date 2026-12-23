// Writes database/printsoon.sql: empty tables plus the catalogue, ready for Hostinger > Databases > Import data.
// Never includes customers, orders, messages, files or passwords.
import { createHash } from "node:crypto";
import fs from "node:fs";
import mysql from "mysql2";
import { connect } from "./env.mjs";
const c = await connect();
const out = ["SET NAMES utf8mb4;", "SET FOREIGN_KEY_CHECKS=0;"];
const journal = JSON.parse(fs.readFileSync("drizzle/meta/_journal.json", "utf8")).entries;
out.push("CREATE TABLE `__drizzle_migrations` (`id` serial PRIMARY KEY, `hash` text NOT NULL, `created_at` bigint);");
for (const e of journal) {
  const sql = fs.readFileSync(`drizzle/${e.tag}.sql`, "utf8");
  out.push(...sql.split("--> statement-breakpoint").map((s) => s.trim()).filter(Boolean));
  out.push(`INSERT INTO \`__drizzle_migrations\` (\`hash\`,\`created_at\`) VALUES ('${createHash("sha256").update(sql).digest("hex")}',${e.when});`);
}
const only = { products: "published=1" };
for (const t of ["categories", "products", "product_categories", "variations", "menu", "pages", "posts"]) {
  const [rows] = await c.query({ sql: `SELECT * FROM ${t}${only[t] ? ` WHERE ${only[t]}` : ""}`, dateStrings: true });
  if (!rows.length) continue;
  const cols = Object.keys(rows[0]).map((k) => `\`${k}\``).join(",");
  for (let i = 0; i < rows.length; i += 100) out.push(`INSERT INTO \`${t}\` (${cols}) VALUES\n${rows.slice(i, i + 100).map((r) => `(${mysql.escape(Object.values(r))})`).join(",\n")};`);
}
out.push("SET FOREIGN_KEY_CHECKS=1;");
fs.mkdirSync("database", { recursive: true });
fs.writeFileSync("database/printsoon.sql", out.join("\n") + "\n");
await c.end();
console.log(`database/printsoon.sql written (${Math.round(fs.statSync("database/printsoon.sql").size / 1024)} KB).`);
