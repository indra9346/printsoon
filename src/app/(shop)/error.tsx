"use client";
export default function Error({ reset }: { reset: () => void }) { return <div className="wrap py-24 text-center"><h1 className="text-3xl font-extrabold">Something went wrong</h1><p className="mb-8 mt-3 text-ink">Please try again. If it keeps happening, message us on WhatsApp.</p><button onClick={reset} className="btn-brand">Try again</button></div>; }
