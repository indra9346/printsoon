import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown, ExternalLink, LayoutTemplate } from "lucide-react";
import { saveSection } from "@/app/actions/site";
import { AForm } from "@/components/admin";
import { ResetButton, SectionTools } from "@/components/admin-actions";
import { Suggest } from "@/components/admin-data";
import { ListEditor } from "@/components/admin-list";
import { Head, Tabs, Tag } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/auth";
import { HOME, PM_SECTIONS, SECTIONS, type FieldDef, type ListKey, type SectionKey } from "@/lib/home-data";
import { getHome, getSettings } from "@/lib/queries";
export const metadata: Metadata = { title: "Front page" };
/** Parts of the first list that the PrintMine format shows as well. */
const SHARED: SectionKey[] = ["preview", "reviews", "blog", "clients", "faqs"];
export default async function Page({ searchParams }: { searchParams: Promise<{ format?: string }> }) {
  await requireAdmin();
  const [h, s, sp] = await Promise.all([getHome(), getSettings(), searchParams]);
  const pm = (sp.format ?? s.format) === "printmine", list = pm ? SHARED : h.order;
  const Form = ({ k, fields, add, max, title }: { k: ListKey; fields: FieldDef[]; add: string; max: number; title?: string }) => <AForm action={saveSection} className="space-y-4 border-t border-line p-5"><input type="hidden" name="key" value={k} />{title !== undefined && <div className="max-w-md"><label className="label" htmlFor={`t-${k}`}>Heading on the website</label><input id={`t-${k}`} name="title" defaultValue={title} className="field" /></div>}<ListEditor key={JSON.stringify(h[k])} name="rows" fields={fields} value={h[k] as Record<string, string>[]} add={add} max={max} /></AForm>;
  const Row = ({ name, about, n, off, tools, children }: { name: string; about: string; n?: number; off?: boolean; tools?: React.ReactNode; children?: React.ReactNode }) => <li className={`panel relative !p-0 ${off ? "opacity-75" : ""}`}>{children ? <details className="group"><summary className={`flex list-none items-center gap-3 p-4 ${tools ? "pr-44" : ""}`}><ChevronDown className="size-5 shrink-0 text-(--ink) transition-transform group-open:rotate-180" /><span className="min-w-0"><b>{name}</b>{n !== undefined && <span className="ml-2 text-sm text-muted">{n}</span>}<span className="block text-[13px] text-muted">{about}</span></span></summary>{children}</details> : <div className="p-4 pl-12 pr-44"><b>{name}</b><span className="block text-[13px] text-muted">{about}</span></div>}{tools && <div className="absolute right-4 top-4">{tools}</div>}</li>;
  return <div className="space-y-5"><Suggest /><Head icon={LayoutTemplate} title="Front page" action={<Link href="/" target="_blank" className="btn-line"><ExternalLink className="size-4" />See it</Link>}>The parts are listed from top to bottom, as visitors see them. Open one to change its pictures and words, or use the switch to hide it.</Head>
    <div className="flex flex-wrap items-center gap-3"><Tabs at={`/admin/front?format=${pm ? "printmine" : "printsoon"}`} items={[["/admin/front?format=printsoon", "PrintSoon style"], ["/admin/front?format=printmine", "PrintMine format"]]} />{(pm ? "printmine" : "printsoon") === s.format ? <Tag tone="good">Visitors see this one now</Tag> : <Tag tone="wait">Not shown now</Tag>}</div>
    <ul className="space-y-3">
      {pm && PM_SECTIONS.map((x) => <Row key={x.key} name={x.name} about={x.about} n={h[x.key].length}><Form k={x.key} fields={x.fields} add={x.add} max={x.max} /><div className="px-5 pb-5"><ResetButton k={x.key} /></div></Row>)}
      {list.map((k, i) => { const x = SECTIONS[k], shown = !h.hidden.includes(k); return <Row key={k} name={x.name} about={x.about} n={x.list && h[x.list].length} off={!shown} tools={<SectionTools k={k} name={x.name} shown={shown} first={!i} last={i === list.length - 1} move={!pm} />}>
        {x.list && x.fields ? <><Form k={x.list} fields={x.fields} add={x.add!} max={x.max!} title={!pm && HOME.titles[k] ? h.titles[k] : undefined} /><div className="px-5 pb-5"><ResetButton k={x.list} /></div></> : x.from && <p className="border-t border-line p-5"><Link href={x.from[0]} className="adm-open text-sm">{x.from[1]}</Link></p>}</Row>; })}
    </ul></div>;
}
