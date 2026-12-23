import Link from "next/link";
export function PageHead({ title, sub, trail = [] }: { title: string; sub?: React.ReactNode; trail?: [string, string][] }) {
  return (
    <div className="hero-bg border-b border-line">
      <div className="wrap py-8 sm:py-10">
        <nav aria-label="Breadcrumb" className="mb-2 text-xs text-muted"><Link href="/" className="hover:underline">Home</Link>{trail.map(([h, t]) => <span key={h}> / <Link href={h} className="hover:underline">{t}</Link></span>)} / <span aria-current="page">{title}</span></nav>
        <h1 className="text-3xl font-extrabold sm:text-[40px] sm:leading-[46px]">{title}</h1>
        {sub && <p className="mt-2 text-ink">{sub}</p>}
      </div>
    </div>
  );
}
export const JsonLd = ({ data }: { data: object }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
