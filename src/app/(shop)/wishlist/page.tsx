import type { Metadata } from "next";
import { WishPage } from "@/components/cart-page";
import { PageHead } from "@/components/page-head";
export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };
export default function Page() { return <><PageHead title="Wishlist" /><WishPage /></>; }
