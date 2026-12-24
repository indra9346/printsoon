/** Everything on the front page that can be changed in Admin > Front page. These are the starting values. No server code here: the admin forms use it too. */
export type Tile = { title: string; image: string; href: string };
export type Home = {
  /** Order of the sections in the PrintSoon style. */
  order: SectionKey[];
  hidden: SectionKey[];
  titles: Record<string, string>;
  banners: { image: string; phone: string; href: string; alt: string }[];
  circles: Tile[]; needs: Tile[]; popular: Tile[]; launches: Tile[]; best: Tile[];
  clients: { name: string; image: string }[];
  why: { title: string; text: string; image: string }[];
  strip: Tile[];
  points: { text: string }[];
  closing: { title: string; text: string }[];
  faqs: { q: string; a: string }[];
  hero: { slug: string }[];
  words: { text: string }[];
  mosaic: { title: string; text: string; href: string; slug: string }[];
  facts: { title: string; text: string }[];
};
export type SectionKey = "banners" | "circles" | "needs" | "popular" | "launches" | "best" | "clients" | "why" | "strip" | "points" | "products" | "preview" | "reviews" | "blog" | "faqs" | "closing";
const img = (rows: string[][]): Tile[] => rows.map(([title, i, href]) => ({ title, image: `/home/${i}.webp`, href }));
const CLIENTS = ["Apollo Hospitals", "Space", "L&T Technology Services", "The Oxford Medical College, Hospital & Research Centre", "A.V. Multispeciality Hospital", "Make My Garden", "Risaya Academy", "One Digital Centricity", "BMS Institute of Technology & Management", "Sabic", "Autumn Leaves", "Samarth Biorigins"];
const SHIPPING = "Shipping is free on orders above {free}, and above {homefree} within {state}. Otherwise a flat {shipping} applies, shown at checkout before you confirm.";
export const HOME: Home = {
  order: ["banners", "circles", "needs", "popular", "launches", "best", "clients", "why", "strip", "points", "products", "preview", "reviews", "blog", "faqs", "closing"],
  hidden: [],
  titles: { circles: "Explore All Categories", needs: "Shop By Business Needs", popular: "Popular Categories", launches: "New Launches", best: "Best Sellers", clients: "Our Happy Customers", why: "Why Choose Us", points: "Why Printsoon", products: "Order Online", reviews: "What Our Customers Say", blog: "Inside PrintSoon", faqs: "Questions and Answers" },
  banners: [
    ["1", "/product/visiting-cards-and-stationary-prints", "Visiting cards and stationery: 200 visiting cards, 50 letterheads, 50 flyers, 50 envelopes and 50 stickers"],
    ["2", "/product/custom-t-shirts-caps-combo-offer", "Custom T-shirts and caps: 3 customised T-shirts with your logo front and back, and 3 printed caps"],
    ["3", "/product/single-t-shirt", "A single T-shirt with your favourite design printed on it"],
    ["4", "/product/get-500-visiting-cards", "Get 500 visiting cards on 300 GSM card, printed front and back"],
  ].map(([n, href, alt]) => ({ image: `/home/banner-${n}.webp`, phone: `/home/phone-${n}.webp`, href, alt })),
  circles: img([["Stickers", "c-stickers", "/labels-and-stickers-packaging"], ["Posters", "c-posters", "/product/posters"], ["Mugs", "c-mugs", "/product/custom-mugs"], ["Bookmarks", "c-bookmarks", "/quote?product=Bookmarks"], ["Mouse Pads", "c-mouse-pads", "/product/mouse-pads"], ["Window Stickers", "c-window-stickers", "/product/window-stickers"], ["Visiting Cards", "c-visiting-cards", "/visiting-cards"], ["Water Bottles", "c-water-bottles", "/product/water-bottles"]]),
  needs: img([["For Startups", "n-startup", "/startup-branding"], ["Events and Promotions", "n-events", "/events-promotions"], ["Cafe and Restaurant Essentials", "n-cafe", "/cafe-restaurant-essentials"], ["Employee Engagement", "n-employee", "/employee-engagement"]]),
  popular: img([["New Year Hampers", "p-hampers", "/product/new-years-hampers"], ["Sweatshirts and Hoodies", "p-hoodies", "/product/sweatshirts-hoodies"], ["Photos and Gifts", "p-photos", "/product/photo-frame-prints"], ["Rewards and Recognition", "p-rewards", "/product/rewards-recognitions"]]),
  launches: img([["Premium Polo T-Shirt", "launch-1", "/product/polo-t-shirts"], ["Premium Photo Frame", "launch-2", "/product/photo-frame-prints"], ["Customized Premium Mug", "launch-3", "/product/custom-mugs"], ["Customized Premium Bags", "launch-4", "/shopping-bags"], ["Customized Labels", "launch-5", "/labels-and-stickers-packaging"]]),
  best: img([["Awards & Trophies", "b-awards", "/product/awards-trophies"], ["Drink Essentials", "b-drink", "/drink-essentials"], ["Photo Frames", "b-frames", "/product/photo-frame-prints"], ["Shop Bags", "b-bags", "/shopping-bags"], ["Labels", "b-labels", "/labels-and-stickers-packaging"], ["Shop Business Cards", "b-cards", "/visiting-cards"], ["Mugs", "b-mugs", "/product/custom-mugs"], ["Booklets", "b-booklets", "/product/brochures2"], ["Standees", "b-standees", "/product/standees"]]),
  clients: CLIENTS.map((name, i) => ({ name, image: `/home/logo-${i + 1}.webp` })),
  why: [["High-Quality Printing", "We use advanced printing technology and premium materials to ensure sharp colors, clean finishes, and long-lasting prints."], ["Fast Turnaround Time", "PrintSoon lives up to its name—quick processing and on-time delivery without compromising quality."], ["Affordable Pricing", "Competitive pricing with transparent costs, making professional printing accessible for businesses of all sizes."], ["Customization & Flexibility", "Tailored designs, sizes, and finishes to perfectly match your brand and requirements."], ["Professional Design Support", "Our creative team helps you transform ideas into impactful print designs."], ["Customer-First Approach", "Dedicated support and clear communication from order to delivery."]].map(([title, text], i) => ({ title, text, image: `/home/why-${i + 1}.webp` })),
  strip: [{ title: "Precision bag printing services: custom bag printing with vibrant colours and durable finishes", image: "/home/strip-bags.webp", href: "/shopping-bags" }],
  points: ["Over 18 years of experience delivering expert printing solutions", "One of India’s leading print and gifting platforms offering complete end-to-end services", "Flexible order quantities starting from a single unit, perfect for trials, pilot campaigns, and custom requirements", "Designed to scale with startups, SMEs, and large enterprises through fully personalized offerings", "PrintSoon empowers businesses with reliable, high-quality printing solutions.", "From single custom orders to enterprise-scale requirements, we deliver with speed and precision."].map((text) => ({ text })),
  closing: [{ title: "Ready to Bring Your Ideas to Print?", text: "Order online with PrintSoon, visit our partner locations, or connect with our team for quick assistance. Whether it’s your very first business card, custom packaging labels, or a complete employee welcome kit, we’re here to make it happen." }],
  faqs: [
    { q: "How long will my order take to reach me?", a: "Orders are processed within 2–4 business days after confirmation. Delivery then typically takes 3–7 business days, depending on your location." },
    { q: "Do you charge for shipping?", a: SHIPPING },
    { q: "Can I order just one piece?", a: "Many products start from a single unit. The product page shows the quantities and price for each one." },
    { q: "Can I cancel my order?", a: "Orders can be cancelled only before printing begins. Once the printing process has started, cancellation is not possible." },
    { q: "What if my order arrives damaged or defective?", a: "Contact us with photos. Once verified, we ship a replacement at no extra cost or process a refund." },
    { q: "Can you help with my design?", a: "Yes. Upload your logo or tell us what you need, and our team will help you prepare the artwork." },
  ],
  hero: ["standard-visiting-card", "cotton-t-shirt-men", "printed-caps", "sweatshirts-hoodies", "custom-mugs", "custom-pens"].map((slug) => ({ slug })),
  words: ["Visiting Cards", "T-Shirts", "Hoodies", "Mugs", "Welcome Kits", "Everything"].map((text) => ({ text })),
  mosaic: [["Printed T-Shirts", "With your company logo", "/tshirts-caps-bags", "cotton-t-shirt-men"], ["Mugs & Gifts", "With your photo or logo", "/mugs-photo-frames-gifts", "custom-mugs"], ["Corporate Gifts", "With your company logo", "/corporate-gifts", "employee-welcome-kit"], ["Labels & Stickers", "With your brand name", "/labels-and-stickers-packaging", "product-stickers"], ["Visiting Cards", "With your company name", "/visiting-cards", "standard-visiting-card"]].map(([title, text, href, slug]) => ({ title, text, href, slug })),
  facts: [
    { title: "Order from a single piece", text: "Many products start from one unit, perfect for trials, pilot campaigns and custom requirements. The product page shows the price for every quantity." },
    { title: "Fast turnaround", text: "Orders are processed within 2–4 business days after confirmation. Delivery then typically takes 3–7 business days, depending on your location." },
    { title: "Design support included", text: "Upload your logo or tell us what you need. Our creative team helps you turn an idea into print-ready artwork." },
    { title: "High-quality printing", text: "Advanced printing technology and premium materials give sharp colours, clean finishes and long-lasting prints." },
    { title: "Clear, fair prices", text: "Competitive, transparent prices. You see the cost of every size, finish and quantity before you order." },
    { title: "Free shipping on bigger orders", text: SHIPPING.replace("Shipping is free on orders above", "Shipping is free above") },
  ],
};

export type FieldDef = { key: string; label: string; type?: "text" | "area" | "image" | "wide" | "link" | "product"; hint?: string };
export type ListKey = Exclude<keyof Home, "order" | "hidden" | "titles">;
const T: FieldDef[] = [{ key: "image", label: "Picture", type: "image" }, { key: "title", label: "Name" }, { key: "href", label: "Opens", type: "link" }];
/** What the admin shows for each section. "list" is missing where the content comes from somewhere else. */
export const SECTIONS: Record<SectionKey, { name: string; about: string; list?: ListKey; fields?: FieldDef[]; add?: string; max?: number; from?: [string, string] }> = {
  banners: { name: "Moving banners", about: "The big pictures at the top.", list: "banners", add: "Add banner", max: 10, fields: [{ key: "image", label: "Computer picture", type: "wide", hint: "Best size 1600 × 400" }, { key: "phone", label: "Phone picture", type: "image", hint: "Best size 750 × 800" }, { key: "href", label: "Opens", type: "link" }, { key: "alt", label: "What the banner says", type: "area", hint: "Read aloud to blind visitors and read by Google." }] },
  circles: { name: "Category circles", about: "Round pictures that move sideways.", list: "circles", add: "Add circle", max: 24, fields: T },
  needs: { name: "Business needs", about: "Four tiles in a row.", list: "needs", add: "Add tile", max: 12, fields: T },
  popular: { name: "Popular categories", about: "Four tiles in a row.", list: "popular", add: "Add tile", max: 12, fields: T },
  launches: { name: "New launches", about: "Wide pictures that move sideways. Best size 474 × 208.", list: "launches", add: "Add launch", max: 12, fields: T },
  best: { name: "Best sellers", about: "Large tiles, three in a row.", list: "best", add: "Add tile", max: 18, fields: T },
  clients: { name: "Customer logos", about: "Companies that ordered from you. Shown in both formats.", list: "clients", add: "Add customer", max: 40, fields: [{ key: "image", label: "Logo", type: "image" }, { key: "name", label: "Company name" }] },
  why: { name: "Why choose us", about: "Reasons with a small picture.", list: "why", add: "Add reason", max: 12, fields: [{ key: "image", label: "Picture", type: "image" }, { key: "title", label: "Heading" }, { key: "text", label: "Text", type: "area" }] },
  strip: { name: "Wide offer picture", about: "One picture across the page. Best size 1600 × 400.", list: "strip", add: "Add picture", max: 3, fields: [{ key: "image", label: "Picture", type: "wide" }, { key: "href", label: "Opens", type: "link" }, { key: "title", label: "What the picture says" }] },
  points: { name: "About PrintSoon", about: "The list with ticks.", list: "points", add: "Add point", max: 12, fields: [{ key: "text", label: "Point", type: "area" }] },
  products: { name: "Most ordered products", about: "Filled by itself, highest best seller score first.", from: ["/admin/products", "Set the score in Products"] },
  preview: { name: "Logo preview", about: "Lets visitors see their logo on products. Nothing to fill in." },
  reviews: { name: "Customer reviews", about: "Shows the reviews you approved.", from: ["/admin/reviews", "Open Reviews"] },
  blog: { name: "Blog articles", about: "Shows your newest articles.", from: ["/admin/blog", "Open Blog"] },
  faqs: { name: "Questions and answers", about: "Shown in both formats.", list: "faqs", add: "Add question", max: 20, fields: [{ key: "q", label: "Question" }, { key: "a", label: "Answer", type: "area", hint: "{free}, {homefree}, {state} and {shipping} are replaced by your shipping settings." }] },
  closing: { name: "Closing words", about: "The last text, above the two buttons.", list: "closing", add: "Add text", max: 1, fields: [{ key: "title", label: "Heading" }, { key: "text", label: "Text", type: "area" }] },
};
/** Parts that only the PrintMine format has. */
export const PM_SECTIONS: { key: ListKey; name: string; about: string; add: string; max: number; fields: FieldDef[] }[] = [
  { key: "words", name: "Changing words in the headline", about: "“Your Logo.” is followed by these words, one after the other.", add: "Add word", max: 12, fields: [{ key: "text", label: "Word" }] },
  { key: "hero", name: "Products beside the headline", about: "The first four are large, the rest are small.", add: "Add product", max: 8, fields: [{ key: "slug", label: "Product", type: "product" }] },
  { key: "mosaic", name: "Shop by category", about: "Five tiles. The third one is the largest.", add: "Add tile", max: 5, fields: [{ key: "title", label: "Name" }, { key: "text", label: "Small text" }, { key: "href", label: "Opens", type: "link" }, { key: "slug", label: "Picture of this product", type: "product" }] },
  { key: "facts", name: "One print partner", about: "Numbered reasons to order from you.", add: "Add reason", max: 9, fields: [{ key: "title", label: "Heading" }, { key: "text", label: "Text", type: "area", hint: "{free}, {homefree}, {state} and {shipping} are replaced by your shipping settings." }] },
];
