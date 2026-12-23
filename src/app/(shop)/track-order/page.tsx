import type { Metadata } from "next";
import { TrackForm } from "@/components/forms";
import { PageHead } from "@/components/page-head";
export const metadata: Metadata = { title: "Track Your Order", alternates: { canonical: "/track-order" } };
export default function Page() { return <><PageHead title="Track Your Order" sub="Your order number is on the confirmation page and email." /><div className="wrap max-w-lg py-10"><div className="panel"><TrackForm /></div></div></>; }
