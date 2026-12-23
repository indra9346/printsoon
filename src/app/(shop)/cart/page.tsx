import type { Metadata } from "next";
import { CartPage } from "@/components/cart-page";
import { PageHead } from "@/components/page-head";
export const metadata: Metadata = { title: "Shopping Cart", robots: { index: false } };
export default function Page() { return <><PageHead title="Shopping Cart" /><CartPage /></>; }
