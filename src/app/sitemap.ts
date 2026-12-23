import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { siteUrl } from "@/lib/mail";
import { allProducts, getMenu, getPosts } from "@/lib/queries";
import { pages } from "@/lib/schema";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [ps, menu, posts, pg] = await Promise.all([allProducts(), getMenu(), getPosts(), db.select({ slug: pages.slug }).from(pages)]);
  const urls = ["", "/shop", "/preview", "/blog", "/contact", "/quote", "/track-order", ...menu.map((m) => `/${m.slug}`), ...pg.map((p) => `/${p.slug}`), ...ps.map((p) => `/product/${p.slug}`), ...posts.map((p) => `/blog/${p.slug}`)];
  return [...new Set(urls)].map((u) => ({ url: siteUrl() + u }));
}
