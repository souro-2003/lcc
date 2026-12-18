import Link from "next/link";
import { admin } from "@/lib/api";
import type { CscsCard } from "@/lib/types";

export default async function CardsAdmin() {
  const cards = await admin<CscsCard[]>("/admin/cards");
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-navy">CSCS cards</h1>
        <Link href="/admin/cards/new" className="btn">Add a card</Link>
      </div>
      <p className="text-sm text-ink/70">These are shown on the Apply CSCS Card page of the website.</p>
      <div className="overflow-x-auto border border-line bg-white">
        <table className="min-w-full divide-y divide-line">
          <thead className="bg-[#f5f8fa]">
            <tr>{["Colour", "Card", "Group", "Validity", "On website", ""].map((h) => <th key={h} className="th">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-line">
            {cards.map((c) => (
              <tr key={c.id}>
                <td className="td"><span className="block h-6 w-10 border border-line" style={{ backgroundColor: c.colour }} /></td>
                <td className="td font-medium text-navy">{c.title}<span className="block text-xs font-normal text-ink/50">/cscs-cards/{c.slug}</span></td>
                <td className="td">{c.cardGroup}</td>
                <td className="td">{c.validity}</td>
                <td className="td">{c.isActive ? "Yes" : "Hidden"}</td>
                <td className="td"><Link href={`/admin/cards/${c.id}`} prefetch={false} className="btn-outline btn-sm">Edit</Link></td>
              </tr>
            ))}
            {!cards.length ? <tr><td className="td text-ink/60" colSpan={6}>No cards yet.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
