import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout-form";
import { PageHead } from "@/components/page-head";
import { currentUser } from "@/lib/auth";
import { razorpayReady } from "@/lib/razorpay";
import { getSettings } from "@/lib/queries";
export const metadata: Metadata = { title: "Checkout", robots: { index: false } };
export default async function Page() {
  const [u, s, online] = await Promise.all([currentUser(), getSettings(), razorpayReady()]);
  return <><PageHead title="Checkout" trail={[["/cart", "Cart"]]} /><CheckoutForm online={online} payLater={s.payLater} user={u && { name: u.name, email: u.email, phone: u.phone }} /></>;
}
