import { boolean, customType, date, index, int, mysqlTable, primaryKey, text, mediumtext, timestamp, uniqueIndex, varchar } from "drizzle-orm/mysql-core";

/** JSON kept as text: a real JSON column re-sorts keys in MySQL (sizes would show as L, M, S) and behaves differently on MariaDB. */
const jsonType = customType<{ data: unknown; driverData: unknown }>({
  dataType: () => "mediumtext",
  toDriver: (v) => JSON.stringify(v),
  fromDriver: (v) => (typeof v === "string" ? JSON.parse(v) : v),
});
const json = (name: string) => jsonType(name);

const id = () => int("id").autoincrement().primaryKey();
const created = () => timestamp("created_at").defaultNow().notNull();

export type Option = { name: string; values: string[] };
export type Attrs = Record<string, string>;
export type Sizes = Record<string, number>;

export const categories = mysqlTable("categories", {
  id: int("id").primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  slug: varchar("slug", { length: 160 }).notNull(),
  parentId: int("parent_id"),
}, (t) => [uniqueIndex("categories_slug").on(t.slug)]);

/** All money is stored in paise. */
export const products = mysqlTable("products", {
  id: id(),
  name: varchar("name", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 190 }).notNull(),
  short: text("short").notNull(),
  description: mediumtext("description").notNull(),
  /** variant: price set by options. flat: one price per piece. quote: no price yet. */
  mode: varchar("mode", { length: 10 }).$type<"variant" | "flat" | "quote">().notNull(),
  price: int("price"),
  regular: int("regular"),
  minQty: int("min_qty").notNull().default(1),
  sizeOption: varchar("size_option", { length: 80 }),
  options: json("options").$type<Option[]>().notNull(),
  images: json("images").$type<string[]>().notNull(),
  inStock: boolean("in_stock").notNull().default(true),
  published: boolean("published").notNull().default(true),
  bestSeller: int("best_seller").notNull().default(0),
  position: int("position").notNull().default(0),
  /** WooCommerce product number. Null for products made in this admin. */
  wpId: int("wp_id"),
  /** Fingerprint of the last WordPress version. Empty: hidden because it left WordPress. */
  wpHash: varchar("wp_hash", { length: 64 }),
  /** False once edited in this admin, so a sync does not overwrite the edit. */
  followWp: boolean("follow_wp").notNull().default(true),
  /** An edit made here is still waiting to reach WordPress. */
  pushDue: boolean("push_due").notNull().default(false),
}, (t) => [uniqueIndex("products_slug").on(t.slug), uniqueIndex("products_wp").on(t.wpId)]);

export const productCategories = mysqlTable("product_categories", {
  productId: int("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  categoryId: int("category_id").notNull().references(() => categories.id, { onDelete: "cascade" }),
}, (t) => [primaryKey({ columns: [t.productId, t.categoryId] })]);

export const variations = mysqlTable("variations", {
  id: id(),
  productId: int("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  attrs: json("attrs").$type<Attrs>().notNull(),
  price: int("price").notNull(),
  regular: int("regular").notNull(),
  wpId: int("wp_id"),
}, (t) => [index("variations_product").on(t.productId)]);

export const menu = mysqlTable("menu", {
  id: id(),
  label: varchar("label", { length: 120 }).notNull(),
  slug: varchar("slug", { length: 160 }).notNull(),
  items: json("items").$type<{ label: string; slug: string }[]>().notNull(),
});

export const pages = mysqlTable("pages", {
  id: id(),
  slug: varchar("slug", { length: 160 }).notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  body: mediumtext("body").notNull(),
  /** Product slugs, for landing pages such as "Startup Branding". */
  products: json("products").$type<string[]>(),
}, (t) => [uniqueIndex("pages_slug").on(t.slug)]);

export const posts = mysqlTable("posts", {
  id: id(),
  slug: varchar("slug", { length: 190 }).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  excerpt: text("excerpt").notNull(),
  body: mediumtext("body").notNull(),
  image: varchar("image", { length: 255 }),
  date: date("date", { mode: "string" }).notNull(),
  published: boolean("published").notNull().default(true),
  category: varchar("category", { length: 80 }).notNull().default(""),
  author: varchar("author", { length: 120 }).notNull().default(""),
  /** Product slugs shown under the article. */
  products: json("products").$type<string[]>(),
}, (t) => [uniqueIndex("posts_slug").on(t.slug)]);

export const users = mysqlTable("users", {
  id: id(),
  email: varchar("email", { length: 190 }).notNull(),
  name: varchar("name", { length: 120 }).notNull(),
  phone: varchar("phone", { length: 20 }),
  password: varchar("password", { length: 255 }).notNull(),
  role: varchar("role", { length: 10 }).$type<"customer" | "admin">().notNull().default("customer"),
  createdAt: created(),
}, (t) => [uniqueIndex("users_email").on(t.email)]);

/** kind "reset" rows are single-use password reset links. Only token hashes are stored. */
export const sessions = mysqlTable("sessions", {
  hash: varchar("hash", { length: 64 }).primaryKey(),
  userId: int("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  kind: varchar("kind", { length: 10 }).$type<"login" | "reset">().notNull().default("login"),
  expiresAt: timestamp("expires_at").notNull(),
});

export const files = mysqlTable("files", {
  id: varchar("id", { length: 40 }).primaryKey(),
  name: varchar("name", { length: 200 }).notNull(),
  mime: varchar("mime", { length: 100 }).notNull(),
  size: int("size").notNull(),
  createdAt: created(),
});

export const cartItems = mysqlTable("cart_items", {
  id: id(),
  cart: varchar("cart", { length: 64 }).notNull(),
  productId: int("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  attrs: json("attrs").$type<Attrs>().notNull(),
  sizes: json("sizes").$type<Sizes>(),
  qty: int("qty").notNull(),
  fileId: varchar("file_id", { length: 40 }),
  voiceId: varchar("voice_id", { length: 40 }),
  note: text("note"),
  createdAt: created(),
}, (t) => [index("cart_items_cart").on(t.cart)]);

export const coupons = mysqlTable("coupons", {
  id: id(),
  code: varchar("code", { length: 40 }).notNull(),
  type: varchar("type", { length: 10 }).$type<"percent" | "fixed">().notNull(),
  /** Percent, or paise for fixed. */
  value: int("value").notNull(),
  minTotal: int("min_total").notNull().default(0),
  firstOrderOnly: boolean("first_order_only").notNull().default(false),
  showInBanner: boolean("show_in_banner").notNull().default(false),
  active: boolean("active").notNull().default(true),
  expires: date("expires", { mode: "string" }),
  wpId: int("wp_id"),
  /** What WordPress last had, to tell which side changed. */
  wpSnap: varchar("wp_snap", { length: 255 }),
  wpDue: boolean("wp_due").notNull().default(true),
}, (t) => [uniqueIndex("coupons_code").on(t.code)]);

export type OrderStatus = "awaiting_payment" | "confirmed" | "design_approval" | "printing" | "shipped" | "delivered" | "cancelled";
export type Address = { name: string; phone: string; line1: string; line2?: string; city: string; state: string; pincode: string; gstin?: string };

export const orders = mysqlTable("orders", {
  id: id(),
  number: varchar("number", { length: 20 }).notNull(),
  token: varchar("token", { length: 64 }).notNull(),
  userId: int("user_id").references(() => users.id, { onDelete: "set null" }),
  email: varchar("email", { length: 190 }).notNull(),
  phone: varchar("phone", { length: 20 }).notNull(),
  address: json("address").$type<Address>().notNull(),
  subtotal: int("subtotal").notNull(),
  discount: int("discount").notNull().default(0),
  shipping: int("shipping").notNull(),
  total: int("total").notNull(),
  coupon: varchar("coupon", { length: 40 }),
  method: varchar("method", { length: 10 }).$type<"razorpay" | "manual">().notNull(),
  status: varchar("status", { length: 20 }).$type<OrderStatus>().notNull().default("awaiting_payment"),
  paid: boolean("paid").notNull().default(false),
  razorpayOrder: varchar("razorpay_order", { length: 60 }),
  razorpayPayment: varchar("razorpay_payment", { length: 60 }),
  tracking: varchar("tracking", { length: 255 }),
  wpOrderId: int("wp_order_id"),
  wpStatus: varchar("wp_status", { length: 40 }),
  wpTried: boolean("wp_tried").notNull().default(false),
  wpDue: boolean("wp_due").notNull().default(true),
  /** Where the customer ordered: this website, or the shop in WordPress. */
  source: varchar("source", { length: 10 }).$type<"site" | "wordpress">().notNull().default("site"),
  note: text("note"),
  createdAt: created(),
}, (t) => [uniqueIndex("orders_number").on(t.number), uniqueIndex("orders_token").on(t.token), index("orders_user").on(t.userId), index("orders_rzp").on(t.razorpayOrder), uniqueIndex("orders_wp").on(t.wpOrderId)]);

export const orderItems = mysqlTable("order_items", {
  id: id(),
  orderId: int("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  productId: int("product_id"),
  name: varchar("name", { length: 255 }).notNull(),
  image: varchar("image", { length: 255 }),
  attrs: json("attrs").$type<Attrs>().notNull(),
  sizes: json("sizes").$type<Sizes>(),
  qty: int("qty").notNull(),
  unit: int("unit").notNull(),
  total: int("total").notNull(),
  fileId: varchar("file_id", { length: 40 }),
  voiceId: varchar("voice_id", { length: 40 }),
  note: text("note"),
}, (t) => [index("order_items_order").on(t.orderId)]);

/** Every online payment attempt, as Razorpay reports it. Amounts in paise. */
export const payments = mysqlTable("payments", {
  id: varchar("id", { length: 60 }).primaryKey(),
  orderId: int("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  status: varchar("status", { length: 20 }).notNull(),
  method: varchar("method", { length: 30 }).notNull(),
  detail: varchar("detail", { length: 190 }).notNull().default(""),
  amount: int("amount").notNull(),
  fee: int("fee"),
  refunded: int("refunded").notNull().default(0),
  error: varchar("error", { length: 255 }),
  createdAt: created(),
}, (t) => [index("payments_order").on(t.orderId)]);

export const reviews = mysqlTable("reviews", {
  id: id(),
  productId: int("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 80 }).notNull(),
  rating: int("rating").notNull(),
  body: text("body").notNull(),
  verified: boolean("verified").notNull().default(false),
  approved: boolean("approved").notNull().default(false),
  createdAt: created(),
}, (t) => [index("reviews_product").on(t.productId)]);

export const messages = mysqlTable("messages", {
  id: id(),
  kind: varchar("kind", { length: 10 }).$type<"contact" | "quote">().notNull(),
  name: varchar("name", { length: 120 }).notNull(),
  email: varchar("email", { length: 190 }).notNull(),
  phone: varchar("phone", { length: 20 }),
  product: varchar("product", { length: 255 }),
  body: text("body").notNull(),
  fileId: varchar("file_id", { length: 40 }),
  done: boolean("done").notNull().default(false),
  createdAt: created(),
});

export const settings = mysqlTable("settings", {
  name: varchar("name", { length: 60 }).primaryKey(),
  value: json("value").notNull(),
});
