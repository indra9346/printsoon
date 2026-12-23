import fs from "node:fs";
import mysql from "mysql2/promise";
if (fs.existsSync(".env")) process.loadEnvFile(".env");
export async function connect() {
  if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL first (see .env.example).");
  const local = ["localhost", "127.0.0.1"].includes(new URL(process.env.DATABASE_URL).hostname);
  return mysql.createConnection({ uri: process.env.DATABASE_URL, charset: "utf8mb4", allowPublicKeyRetrieval: local });
}
