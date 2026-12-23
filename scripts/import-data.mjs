// Loads data/catalog.json (exported from WordPress) into MySQL.
// Refuses to overwrite an existing catalogue unless run with --replace, so admin edits are never lost by accident.
import fs from "node:fs";
import { connect } from "./env.mjs";

const d = JSON.parse(fs.readFileSync("data/catalog.json", "utf8"));
const c = await connect();
const [[{ n }]] = await c.query("SELECT COUNT(*) n FROM products");
if (n && !process.argv.includes("--replace")) {
  console.log(`The catalogue already has ${n} products. Run with --replace to overwrite products, categories, menu, pages and posts.`);
  process.exit(0);
}
const j = JSON.stringify;
await c.beginTransaction();
try {
  for (const t of ["variations", "product_categories", "menu", "pages", "posts"]) await c.query(`DELETE FROM ${t}`);
  if (d.categories.length) await c.query("INSERT INTO categories (id,name,slug,parent_id) VALUES ? ON DUPLICATE KEY UPDATE name=VALUES(name),slug=VALUES(slug),parent_id=VALUES(parent_id)", [d.categories.map((x) => [x.id, x.name, x.slug, x.parent])]);
  const cols = ["id", "name", "slug", "short", "description", "mode", "price", "regular", "min_qty", "size_option", "options", "images", "in_stock", "best_seller", "position", "wp_id"];
  await c.query(`INSERT INTO products (${cols}) VALUES ? ON DUPLICATE KEY UPDATE ${cols.slice(1).map((k) => `${k}=VALUES(${k})`)}`, [
    d.products.map((p) => [p.id, p.name, p.slug, p.short, p.description, p.mode, p.price, p.regular, p.minQty ?? 1, p.sizeOption, j(p.options), j(p.images), p.inStock, p.bestSeller ?? 0, p.position, p.id]),
  ]);
  const pc = d.products.flatMap((p) => p.categories.map((k) => [p.id, k]));
  await c.query("INSERT INTO product_categories (product_id,category_id) VALUES ?", [pc]);
  const v = d.products.flatMap((p) => p.variations.map((x) => [p.id, j(x.attrs), x.price, x.regular, x.wpId ?? null]));
  for (let i = 0; i < v.length; i += 500) await c.query("INSERT INTO variations (product_id,attrs,price,regular,wp_id) VALUES ?", [v.slice(i, i + 500)]);
  await c.query("INSERT INTO menu (label,slug,items) VALUES ?", [d.menu.map((m) => [m.label, m.slug, j(m.items)])]);
  await c.query("INSERT INTO pages (slug,title,body,products) VALUES ?", [d.pages.map((p) => [p.slug, p.title, p.body, p.products ? j(p.products) : null])]);
  await c.query("INSERT INTO posts (slug,title,excerpt,body,image,date) VALUES ?", [d.posts.map((p) => [p.slug, p.title, p.excerpt, p.body, p.image, p.date])]);
  await c.commit();
  console.log(`Imported ${d.products.length} products, ${v.length} prices, ${d.categories.length} categories, ${d.pages.length} pages, ${d.posts.length} posts.`);
} catch (e) {
  await c.rollback();
  throw e;
} finally {
  await c.end();
}
