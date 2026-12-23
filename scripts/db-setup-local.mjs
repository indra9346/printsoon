// One-time local setup: secures the test server's root account, creates the database and user, and writes .env.
import mysql from "mysql2/promise";
import { randomBytes } from "node:crypto";
import fs from "node:fs";

if (fs.existsSync(".env")) {
  console.log(".env already exists; nothing to do.");
  process.exit(0);
}
const secret = (n = 24) => randomBytes(n).toString("hex");
const root = secret(), app = secret();
let c;
for (let i = 0; ; i++) {
  try {
    c = await mysql.createConnection({ host: "127.0.0.1", port: 3307, user: "root" });
    break;
  } catch (e) {
    if (i > 30) throw e;
    await new Promise((r) => setTimeout(r, 1000));
  }
}
await c.query("CREATE DATABASE IF NOT EXISTS printsoon CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
await c.query("CREATE USER 'printsoon'@'localhost' IDENTIFIED BY ?", [app]);
await c.query("GRANT ALL ON printsoon.* TO 'printsoon'@'localhost'");
await c.query("ALTER USER 'root'@'localhost' IDENTIFIED BY ?", [root]);
await c.end();
fs.writeFileSync(
  ".env",
  `# Local test settings. Never upload this file.
DATABASE_URL=mysql://printsoon:${app}@127.0.0.1:3307/printsoon
LOCAL_MYSQL_ROOT_PASSWORD=${root}
SITE_URL=http://localhost:3100
UPLOAD_DIR=./uploads
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
`,
);
console.log("Local database ready; settings written to .env");
