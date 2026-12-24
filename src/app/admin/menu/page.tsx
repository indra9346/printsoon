import type { Metadata } from "next";
import { ChevronDown, SquareMenu } from "lucide-react";
import { deleteMenu, saveMenu } from "@/app/actions/admin";
import { AForm, ConfirmButton } from "@/components/admin";
import { Suggest } from "@/components/admin-data";
import { ListEditor } from "@/components/admin-list";
import { Head } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/auth";
import type { FieldDef } from "@/lib/home-data";
import { getMenu } from "@/lib/queries";
export const metadata: Metadata = { title: "Menu bar" };
const F: FieldDef[] = [{ key: "label", label: "Name in the menu" }, { key: "slug", label: "Product", type: "product" }];
export default async function Page() {
  await requireAdmin();
  const menu = await getMenu();
  return <div className="space-y-5"><Suggest links={false} /><Head icon={SquareMenu} title="Menu bar">The menus at the top of the website. Each one opens a list of products and has its own page.</Head>
    <ul className="space-y-3">{menu.map((m) => <li key={m.id} className="panel !p-0"><details className="group"><summary className="flex list-none items-center gap-3 p-4"><ChevronDown className="size-5 shrink-0 text-(--ink) transition-transform group-open:rotate-180" /><b>{m.label}</b><span className="text-sm text-muted">{m.items.length} {m.items.length === 1 ? "product" : "products"}, page /{m.slug}</span></summary><AForm action={saveMenu} className="space-y-4 border-t border-line p-5"><input type="hidden" name="id" value={m.id} /><div className="max-w-md"><label className="label" htmlFor={`l${m.id}`}>Menu name</label><input id={`l${m.id}`} name="label" defaultValue={m.label} className="field" /></div><ListEditor key={JSON.stringify(m.items)} name="items" fields={F} value={m.items} add="Add product" max={60} /></AForm><form action={deleteMenu} className="px-5 pb-5"><input type="hidden" name="id" value={m.id} /><ConfirmButton text={`Remove the menu “${m.label}” and its page? The products stay.`} className="text-sm font-semibold text-red-700 underline">Remove this menu</ConfirmButton></form></details></li>)}</ul>
    <section className="panel"><h2 className="mb-3 text-lg font-bold">New menu</h2><AForm key={menu.length} action={saveMenu} submit="Add menu"><input type="hidden" name="id" value={0} /><div className="max-w-md"><label className="label" htmlFor="new">Name</label><input id="new" name="label" className="field" /></div><ListEditor name="items" fields={F} value={[]} add="Add product" max={60} /></AForm></section></div>;
}
