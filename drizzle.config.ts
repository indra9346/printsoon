import { defineConfig } from "drizzle-kit";
export default defineConfig({ dialect: "mysql", schema: "./src/lib/schema.ts", out: "./drizzle" });
