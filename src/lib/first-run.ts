import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import mysql, { type RowDataPacket } from "mysql2/promise";

/** Fills a brand-new, completely empty database with the tables and catalogue. Never touches a database that has any table. */
export async function prepareDatabase() {
  const uri = process.env.DATABASE_URL;
  if (!uri) return;
  let c: mysql.Connection | undefined;
  try {
    const local = ["localhost", "127.0.0.1"].includes(new URL(uri).hostname);
    c = await mysql.createConnection({ uri, charset: "utf8mb4", multipleStatements: true, connectTimeout: 10000, allowPublicKeyRetrieval: local });
    const tables = async () => (await c!.query<RowDataPacket[]>("select table_name as name from information_schema.tables where table_schema = database()"))[0].map((r) => String(r.name));
    if ((await tables()).length) return;
    // Two copies of the site can start together: only one may fill the database, the other waits for it.
    const [[lock]] = await c.query<RowDataPacket[]>("select get_lock(concat(database(), ':first-run'), 60) as ok");
    if (Number(lock.ok) !== 1 || (await tables()).length) return;
    const sql = await fs.readFile(path.join(/*turbopackIgnore: true*/ process.cwd(), "database", "printsoon.sql"), "utf8");
    console.log("Empty database: loading the tables and products.");
    try {
      await c.query(sql);
      console.log("Database is ready.");
    } catch (e) {
      // It was empty when we began, so everything in it now is our own half-finished work.
      const made = await tables();
      if (made.length) await c.query(`set foreign_key_checks=0; drop table ${made.map((t) => mysql.escapeId(t)).join(",")}; set foreign_key_checks=1`);
      throw e;
    }
  } catch (e) {
    console.error("Could not prepare the database:", e instanceof Error ? e.message.slice(0, 300) : "unknown error");
  } finally {
    await c?.end().catch(() => {});
  }
}
