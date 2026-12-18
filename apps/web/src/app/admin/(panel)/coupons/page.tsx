import { admin } from "@/lib/api";
import type { Coupon } from "@/lib/types";
import Link from "next/link";
import { gbp, pounds } from "@/lib/pricing";
import { deleteCoupon, saveCoupon, toggleCoupon } from "@/lib/actions/admin";

const ukDate = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(new Date(iso));

export default async function CouponsAdmin({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; edit?: string; saved?: string }>;
}) {
  const { error, edit, saved } = await searchParams;
  const coupons = await admin<Coupon[]>("/admin/coupons");
  const c = edit ? coupons.find((x) => x.id === edit) : undefined;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-navy">Discount coupons</h1>
      {error ? (
        <p className="bg-error/10 p-3 text-sm text-error">
          {error === "taken" ? "Another coupon already uses that code. Please choose a different code." : "Please enter a code and a value above zero."}
        </p>
      ) : null}
      {saved ? <p className="bg-teal/15 p-3 text-sm text-navy">Coupon saved. The website is updated.</p> : null}

      <form key={c?.id ?? "new"} action={saveCoupon} className={`card grid gap-4 sm:grid-cols-5 ${c ? "border-brand" : ""}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-5">
          <h2 className="text-lg font-semibold text-navy">{c ? `Edit coupon ${c.code}` : "Add a coupon"}</h2>
          {c ? <Link href="/admin/coupons" className="link text-sm">Cancel and add a new one instead</Link> : null}
        </div>
        <input type="hidden" name="id" value={c?.id ?? ""} />
        <div className="sm:col-span-2">
          <label className="label" htmlFor="code">Code</label>
          <input id="code" name="code" defaultValue={c?.code} className="input uppercase" placeholder="e.g. WELCOME10" required />
        </div>
        <div>
          <label className="label" htmlFor="type">Type</label>
          <select id="type" name="type" defaultValue={c?.type ?? "PERCENT"} className="input">
            <option value="PERCENT">Percent off</option>
            <option value="FIXED">Pounds off (£)</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="value">Value</label>
          <input id="value" name="value" type="number" step="0.01" min="0.01" defaultValue={c ? (c.type === "FIXED" ? pounds(c.value) : c.value) : undefined} className="input" placeholder="10" required />
        </div>
        <div>
          <label className="label" htmlFor="maxUses">Max uses</label>
          <input id="maxUses" name="maxUses" type="number" min="0" defaultValue={c ? c.maxUses : undefined} className="input" placeholder="0 = no limit" />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="expiresAt">Expiry date (optional, ends 11:59pm UK time)</label>
          <input id="expiresAt" name="expiresAt" type="date" defaultValue={c?.expiresAt ? ukDate(c.expiresAt) : undefined} className="input" />
        </div>
        <div className="space-y-2 sm:col-span-3 sm:pt-7">
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" name="showInHeader" defaultChecked={c?.showInHeader} className="h-4 w-4" /> Show this code in the top bar of the website
          </label>
          {c ? (
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" name="isActive" defaultChecked={c.isActive} className="h-4 w-4" /> Coupon is switched on
            </label>
          ) : null}
        </div>
        <div className="sm:col-span-5">
          <button className="btn">{c ? "Save changes" : "Save coupon"}</button>
        </div>
        {c ? <p className="text-xs text-ink/60 sm:col-span-5">Used {c.usedCount} times so far. Changing the code does not reset this count.</p> : null}
      </form>

      <div className="overflow-x-auto border border-line bg-white">
        <table className="min-w-full divide-y divide-line">
          <thead className="bg-[#f5f8fa]">
            <tr>{["Code", "Discount", "Used", "Expires", "Status", "Top bar", ""].map((h) => <th key={h} className="th">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-line">
            {coupons.map((c) => (
              <tr key={c.id} className={c.id === edit ? "bg-brand/5" : ""}>
                <td className="td font-semibold text-navy">{c.code}</td>
                <td className="td">{c.type === "PERCENT" ? `${c.value}% off` : `${gbp(c.value)} off`}</td>
                <td className="td">{c.usedCount}{c.maxUses > 0 ? ` of ${c.maxUses}` : ""}</td>
                <td className="td">{c.expiresAt ? new Date(c.expiresAt).toLocaleDateString("en-GB", { timeZone: "Europe/London" }) : "No expiry"}</td>
                <td className="td">{c.isActive ? "Active" : "Switched off"}</td>
                <td className="td">{c.showInHeader ? "Shown" : "No"}</td>
                <td className="td">
                  <div className="flex gap-2">
                    <Link href={`/admin/coupons?edit=${c.id}`} className="btn btn-sm">Edit</Link>
                    <form action={toggleCoupon}>
                      <input type="hidden" name="id" value={c.id} />
                      <button className="btn-outline btn-sm">{c.isActive ? "Switch off" : "Switch on"}</button>
                    </form>
                    <form action={deleteCoupon}>
                      <input type="hidden" name="id" value={c.id} />
                      <button className="btn-outline btn-sm text-error">Delete</button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
            {!coupons.length ? <tr><td className="td text-ink/60" colSpan={7}>No coupons yet.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
