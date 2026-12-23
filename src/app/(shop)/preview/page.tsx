import type { Metadata } from "next";
import { PageHead } from "@/components/page-head";
import { PreviewStudio } from "@/components/preview-studio";
export const metadata: Metadata = { title: "See Your Logo on Our Products", description: "Upload your logo and preview it on T-shirts, hoodies, caps, mugs, bottles, visiting cards and more. Free to use.", alternates: { canonical: "/preview" } };
export default function Page() { return <><PageHead title="Logo Preview" sub="Upload your logo and see it on our products." /><div className="wrap py-8"><PreviewStudio /></div></>; }
