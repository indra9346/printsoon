// Starts the project's own MySQL (port 3307, this computer only). Local testing only; Hostinger supplies MySQL in production.
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const base = process.env.MYSQL_HOME ?? "C:/Program Files/MySQL/MySQL Server 8.0";
const bin = path.join(base, "bin/mysqld.exe");
const data = path.resolve("local-mysql");
// The folder name must not start with a dot: InnoDB skips hidden folders and then fails to start.
const common = ["--no-defaults", `--basedir=${base}`, `--datadir=${data}`, "--console"];
if (!fs.existsSync(data)) {
  const r = spawnSync(bin, [...common, "--initialize-insecure"], { stdio: "inherit" });
  if (r.status) process.exit(r.status);
}
const p = spawn(
  bin,
  [...common, "--port=3307", "--bind-address=127.0.0.1", "--mysqlx=OFF", "--disable-log-bin", "--character-set-server=utf8mb4", "--collation-server=utf8mb4_unicode_ci"],
  { stdio: "inherit" },
);
p.on("exit", (c) => process.exit(c ?? 0));
