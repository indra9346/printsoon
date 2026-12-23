import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForms } from "@/components/auth-forms";
import { PageHead } from "@/components/page-head";
import { currentUser } from "@/lib/auth";
export const metadata: Metadata = { title: "Log In", robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await currentUser()) redirect("/account");
  return <><PageHead title="My Account" sub="Log in to see your orders and check out faster." /><div className="wrap max-w-md py-10"><LoginForms next={String((await searchParams).next ?? "/account")} /></div></>;
}
