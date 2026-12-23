import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import { connect } from "./env.mjs";
const c = await connect();
await migrate(drizzle(c), { migrationsFolder: "./drizzle" });
await c.end();
console.log("Database tables are up to date.");
