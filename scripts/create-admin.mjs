// Usage: ADMIN_PASSWORD=... npm run admin:create -- you@example.com "Your Name"
// Without ADMIN_PASSWORD a random one is generated and saved to admin-login.txt (git-ignored).
import { randomBytes, scryptSync } from "node:crypto";
import fs from "node:fs";
import { connect } from "./env.mjs";
const [email, name = "Admin"] = process.argv.slice(2);
if (!email?.includes("@")) throw new Error("Give the admin email address.");
const given = process.env.ADMIN_PASSWORD;
if (given && given.length < 10) throw new Error("Use at least 10 characters.");
const password = given ?? randomBytes(12).toString("base64url");
const salt = randomBytes(16).toString("hex");
const hash = `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
const c = await connect();
await c.query("INSERT INTO users (email,name,password,role) VALUES (?,?,?,'admin') ON DUPLICATE KEY UPDATE password=VALUES(password), role='admin'", [email.toLowerCase(), name, hash]);
await c.end();
if (!given) fs.writeFileSync("admin-login.txt", `Admin: ${email}\nPassword: ${password}\nDelete this file after saving the password.\n`);
console.log(`Admin ${email} is ready.${given ? "" : " The password is in admin-login.txt."}`);
