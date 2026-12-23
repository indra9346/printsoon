import "server-only";
import { drizzle, type MySql2Database } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "./schema";

type DB = MySql2Database<typeof schema>;
const g = globalThis as unknown as { __db?: DB };

function create(): DB {
  const uri = process.env.DATABASE_URL;
  if (!uri) throw new Error("DATABASE_URL is not set");
  const local = ["localhost", "127.0.0.1"].includes(new URL(uri).hostname);
  const pool = mysql.createPool({ uri, charset: "utf8mb4", connectionLimit: 8, enableKeepAlive: true, allowPublicKeyRetrieval: local });
  return drizzle(pool, { schema, mode: "default" });
}
/** Connects on first use, so the site can be built without a database. */
export const db = new Proxy({} as DB, {
  get(_, key) {
    const d = (g.__db ??= create());
    const v = Reflect.get(d, key);
    return typeof v === "function" ? v.bind(d) : v;
  },
});
