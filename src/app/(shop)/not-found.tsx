import Link from "next/link";
export default function NotFound() { return <div className="wrap py-24 text-center"><h1 className="text-4xl font-extrabold">Page not found</h1><p className="mb-8 mt-3 text-ink">This page has moved or no longer exists. Try the menu or search above.</p><Link href="/shop" className="btn-brand">Browse all products</Link></div>; }
