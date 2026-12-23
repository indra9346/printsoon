import type { Metadata } from "next";
import { ForgotForm } from "@/components/auth-forms";
import { PageHead } from "@/components/page-head";
export const metadata: Metadata = { title: "Forgot Password", robots: { index: false } };
export default function Page() { return <><PageHead title="Forgot Password" /><div className="wrap max-w-md py-10"><div className="panel"><ForgotForm /></div></div></>; }
