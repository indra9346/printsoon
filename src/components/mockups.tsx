// Product drawings used by the logo preview. Each has a print area, in a 400 x 400 box.
export type Kind = "tshirt" | "hoodie" | "cap" | "mug" | "bottle" | "card" | "bag" | "notebook";
export const MOCKUPS: Record<Kind, { label: string; slug: string; area: [number, number, number, number]; colors: string[] }> = {
  tshirt: { label: "T-Shirt", slug: "cotton-t-shirt-men", area: [145, 130, 110, 110], colors: ["#ffffff", "#17181c", "#12294d", "#c62828", "#f5c518", "#1b7f4b"] },
  hoodie: { label: "Hoodie", slug: "sweatshirts-hoodies", area: [150, 150, 100, 80], colors: ["#b9bdc6", "#17181c", "#12294d", "#8b1e3f", "#ffffff"] },
  cap: { label: "Cap", slug: "printed-caps", area: [150, 135, 100, 75], colors: ["#e9edf5", "#17181c", "#12294d", "#c62828", "#f5c518"] },
  mug: { label: "Mug", slug: "custom-mugs", area: [115, 145, 130, 120], colors: ["#ffffff", "#17181c", "#c62828", "#1d4ed8"] },
  bottle: { label: "Water Bottle", slug: "water-bottles", area: [160, 185, 80, 110], colors: ["#f4f5f7", "#17181c", "#12294d", "#9aa3b2"] },
  card: { label: "Visiting Card", slug: "standard-visiting-card", area: [120, 135, 160, 100], colors: ["#ffffff", "#17181c", "#12294d", "#fff4ef"] },
  bag: { label: "Paper Bag", slug: "paper-bags", area: [130, 175, 140, 130], colors: ["#ffffff", "#c9a27a", "#17181c"] },
  notebook: { label: "Notebook", slug: "personalized-notebook", area: [140, 130, 130, 130], colors: ["#f08a3c", "#17181c", "#12294d", "#ffffff"] },
};
const dark = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 < 110;
};
export function Mockup({ kind, color, logo, x = 0, y = 0, scale = 1, animate, className }: { kind: Kind; color: string; logo?: string; x?: number; y?: number; scale?: number; animate?: boolean; className?: string }) {
  const [ax, ay, aw, ah] = MOCKUPS[kind].area;
  const w = aw * scale, h = ah * scale;
  const shade = dark(color) ? "#ffffff" : "#12294d";
  const line = { fill: "none", stroke: shade, strokeOpacity: 0.28, strokeWidth: 3, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const edge = { fill: color, stroke: "#12294d", strokeOpacity: 0.22, strokeWidth: 2.5, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 400 400" role="img" aria-label={`${MOCKUPS[kind].label}${logo ? " with your logo" : ""}`} className={className}>
      <rect width="400" height="400" fill="#eef2f8" />
      <ellipse cx="200" cy="368" rx="120" ry="10" fill="#12294d" opacity=".09" />
      {kind === "tshirt" && <><path {...edge} d="M145 55 L70 85 L28 160 L82 190 L98 165 L98 355 L302 355 L302 165 L318 190 L372 160 L330 85 L255 55 Q200 98 145 55Z" /><path {...line} d="M138 58 Q200 116 262 58 M98 165 L104 128 M302 165 L296 128" /></>}
      {kind === "hoodie" && <><path {...edge} d="M140 75 L78 105 L36 300 L84 312 L104 200 L104 355 L296 355 L296 200 L316 312 L364 300 L322 105 L260 75Z" /><path {...edge} d="M200 125 Q128 104 146 52 Q200 14 254 52 Q272 104 200 125Z" /><path {...line} d="M200 116 Q156 98 167 63 Q200 40 233 63 Q244 98 200 116Z M184 118 L180 160 M216 118 L220 160 M140 318 L158 262 L242 262 L260 318Z M104 340 L296 340" /></>}
      {kind === "cap" && <><path {...edge} d="M85 240 Q80 95 200 88 Q320 95 315 240 Q200 205 85 240Z" /><path {...edge} d="M85 238 Q200 200 315 238 Q352 268 330 296 Q200 238 70 296 Q48 268 85 238Z" /><circle cx="200" cy="87" r="8" {...edge} /><path {...line} d="M140 105 Q112 150 112 224 M260 105 Q288 150 288 224 M82 282 Q200 228 318 282" /></>}
      {kind === "mug" && <><path d="M282 140 Q362 135 358 205 Q354 275 280 268" fill="none" stroke={color} strokeWidth="26" /><path d="M282 127 Q376 122 371 205 Q367 288 279 281 M283 153 Q349 148 345 205 Q341 262 281 255" fill="none" stroke="#12294d" strokeOpacity=".22" strokeWidth="2.5" /><path {...edge} d="M78 100 L88 325 Q90 345 112 345 L250 345 Q272 345 274 325 L284 100Z" /><ellipse {...edge} cx="181" cy="100" rx="103" ry="17" /><ellipse cx="181" cy="102" rx="90" ry="11" fill="#12294d" opacity=".16" /></>}
      {kind === "bottle" && <><rect x="168" y="34" width="64" height="46" rx="10" fill="#2b2f3a" /><path {...edge} d="M160 82 L240 82 Q272 108 272 140 L272 340 Q272 360 250 360 L150 360 Q128 360 128 340 L128 140 Q128 108 160 82Z" /><path {...line} d="M130 150 L270 150 M130 335 L270 335" /><path d="M146 160 L146 325" stroke="#fff" strokeOpacity=".45" strokeWidth="9" strokeLinecap="round" /></>}
      {kind === "card" && <><rect x="66" y="112" width="290" height="170" rx="8" fill="#12294d" opacity=".12" transform="rotate(4 200 200)" /><rect {...edge} x="55" y="105" width="290" height="170" rx="8" /><path {...line} d="M155 254 L245 254" /></>}
      {kind === "bag" && <><path d="M150 112 Q150 48 200 48 Q250 48 250 112" fill="none" stroke="#6b5a48" strokeWidth="7" /><path {...edge} d="M95 110 L305 110 L320 355 L80 355Z" /><path {...line} d="M95 110 L106 140 L294 140 L305 110" /></>}
      {kind === "notebook" && <><rect x="108" y="58" width="206" height="298" rx="10" fill="#fff" stroke="#12294d" strokeOpacity=".22" strokeWidth="2.5" /><rect {...edge} x="96" y="50" width="206" height="298" rx="10" /><path {...line} d="M120 50 L120 348" /><path d="M284 50 L284 348" stroke="#12294d" strokeWidth="7" opacity=".55" /></>}
      {logo && <image href={logo} x={ax + (aw - w) / 2 + x} y={ay + (ah - h) / 2 + y} width={w} height={h} preserveAspectRatio="xMidYMid meet" className={animate ? "stamp" : undefined} />}
    </svg>
  );
}
