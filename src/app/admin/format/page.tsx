import type { Metadata } from "next";
import Image from "next/image";
import { FormatSwitch } from "@/components/format-switch";
import { Rows3 } from "lucide-react";
import { Head } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/queries";

const FORMATS = [
  ["printsoon", "PrintSoon style", "The information arranged like printsoon.in: moving banners, category circles and business needs."],
  ["printmine", "PrintMine format", "The same PrintSoon colours and motion, with the information arranged like printmine.in: big headline with products, logo preview, best sellers, facts and questions."],
] as const;
export const metadata: Metadata = { title: "Website format" };
export default async function Page() {
  await requireAdmin();
  const { format } = await getSettings();
  return (
    <div className="space-y-6">
      <Head icon={Rows3} title="Website format">Choose how the information is arranged. Colours, products, prices, orders and WordPress stay the same in both. The change shows within a few seconds.</Head>
      <FormatSwitch format={format} />
      <ul className="grid gap-5 sm:grid-cols-2">
        {FORMATS.map(([k, name, text]) => <li key={k} className={`overflow-hidden rounded-2xl bg-white ring-2 ${k === format ? "ring-green-600" : "ring-line"}`}><Image src={`/brand/format-${k}.webp`} alt={`Front page in the ${name}`} width={900} height={600} sizes="(max-width:640px) 94vw, 560px" className="h-auto w-full border-b border-line" /><div className="p-4"><h2 className="flex items-center justify-between gap-3 font-bold">{name}{k === format && <span className="rounded-full bg-green-100 px-3 py-1 text-xs text-green-800">Showing now</span>}</h2><p className="mt-1 text-sm text-muted">{text}</p></div></li>)}
      </ul>
    </div>
  );
}
