import type { Metadata } from "next";
import { ResetForm } from "@/components/auth-forms";
import { PageHead } from "@/components/page-head";
export const metadata: Metadata = { title: "New Password", robots: { index: false }, referrer: "no-referrer" };
export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) { return <><PageHead title="Choose a New Password" /><div className="wrap max-w-md py-10"><div className="panel"><ResetForm token={String((await searchParams).token ?? "")} /></div></div></>; }
