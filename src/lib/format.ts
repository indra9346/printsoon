export const rupees = (paise: number) =>
  "₹" + (paise / 100).toLocaleString("en-IN", { minimumFractionDigits: paise % 100 ? 2 : 0, maximumFractionDigits: 2 });
export const off = (price: number, regular: number) => (regular > price ? Math.round((1 - price / regular) * 100) : 0);
export const day = (d: Date | string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
export const plain = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
/** Minutes to read a text at a normal pace. */
export const minutes = (html: string) => Math.max(1, Math.round(plain(html).split(" ").length / 200));
