import Link from "next/link";
import { logout } from "@/lib/actions/admin";

const NAV = [
  ["/admin", "Dashboard"],
  ["/admin/bookings", "Bookings"],
  ["/admin/bookings?filter=unpaid", "Unpaid follow up"],
  ["/admin/courses", "Courses"],
  ["/admin/cards", "CSCS cards"],
  ["/admin/coupons", "Discount coupons"],
  ["/admin/media", "Images"],
  ["/admin/pages", "Terms and policies"],
  ["/admin/settings", "Home page and contact"],
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen md:flex">
      <aside className="bg-navy text-white/85 md:min-h-screen md:w-60 md:shrink-0">
        <div className="p-5">
          <p className="text-lg font-semibold text-white">LCC Admin</p>
          <p className="text-xs text-white/60">Learning Connect Construction</p>
        </div>
        <nav className="flex flex-wrap gap-1 px-3 pb-4 md:flex-col">
          {NAV.map(([href, label]) => (
            <Link key={href} href={href} className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-white/10">
              {label}
            </Link>
          ))}
          <Link href="/" target="_blank" className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-white/10">View website</Link>
          <form action={logout}>
            <button className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium hover:bg-white/10">Log out</button>
          </form>
        </nav>
      </aside>
      <main className="min-w-0 flex-1 p-4 sm:p-8">{children}</main>
    </div>
  );
}
