import type { NextConfig } from "next";

const security = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=(self)" },
];
const config: NextConfig = {
  poweredByHeader: false,
  outputFileTracingRoot: import.meta.dirname,
  outputFileTracingExcludes: { "*": ["./local-mysql/**", "./uploads/**"] },
  // Hosts that copy only traced files must also take the products file, which first-run.ts loads into an empty database, and the table upgrades.
  outputFileTracingIncludes: { "/**": ["./database/printsoon.sql", "./drizzle/**"] },
  images: { formats: ["image/webp"], qualities: [75], minimumCacheTTL: 2678400 },
  headers: async () => [
    { source: "/:path*", headers: security },
    { source: "/media/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }] },
  ],
  // Old WordPress addresses keep working, so Google rankings and saved links are not lost.
  redirects: async () => [
    { source: "/product-category/:path*/:slug", destination: "/category/:slug", permanent: true },
    { source: "/product-category/:slug", destination: "/category/:slug", permanent: true },
    { source: "/my-account/:path*", destination: "/account", permanent: true },
    { source: "/contact-us-2", destination: "/contact", permanent: true },
    { source: "/contact-us", destination: "/contact", permanent: true },
    { source: "/faqs-new", destination: "/faqs", permanent: true },
    { source: "/terms-conditions-2", destination: "/terms-conditions", permanent: true },
    { source: "/cancelandreturnpolicy", destination: "/cancellation-return-policy", permanent: true },
    { source: "/refundpolicy", destination: "/refund-policy", permanent: true },
    { source: "/privacypolicy", destination: "/privacy-policy", permanent: true },
    { source: "/order-tracking", destination: "/track-order", permanent: true },
    { source: "/request-a-quote", destination: "/quote", permanent: true },
    { source: "/designer", destination: "/preview", permanent: true },
    { source: "/business-cards", destination: "/visiting-cards", permanent: true },
    { source: "/new-launches", destination: "/shop", permanent: true },
    { source: "/back-packs", destination: "/product/backpacks", permanent: true },
    { source: "/shop-cards", destination: "/visiting-cards", permanent: true },
    { source: "/shop-stickers", destination: "/labels-and-stickers-packaging", permanent: true },
    { source: "/booklets", destination: "/product/brochures2", permanent: true },
    { source: "/acrylic-photo-prints", destination: "/product/acrylic-photo-print", permanent: true },
    { source: "/t-shirts-2", destination: "/t-shirts", permanent: true },
    { source: "/rewards-recognition", destination: "/product/rewards-recognitions", permanent: true },
    { source: "/photo-gifts", destination: "/mugs-photo-frames-gifts", permanent: true },
    { source: "/new-year-hampers", destination: "/product/new-years-hampers", permanent: true },
    { source: "/corporate-gifts-2", destination: "/corporate-gifts", permanent: true },
    { source: "/visiting-cards1", destination: "/visiting-cards", permanent: true },
    { source: "/our-team", destination: "/about-us", permanent: true },
    { source: "/services", destination: "/shop", permanent: true },
    { source: "/allcategorie", destination: "/shop", permanent: true },
    { source: "/home", destination: "/", permanent: true },
    { source: "/my-orders", destination: "/account", permanent: true },
    { source: "/print-your-own", destination: "/preview", permanent: true },
    { source: "/all-categories", destination: "/shop", permanent: true },
    { source: "/browse-all-categories", destination: "/shop", permanent: true },
  ],
};
export default config;
