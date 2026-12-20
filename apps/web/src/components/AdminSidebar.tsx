"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { logout } from "@/lib/actions/admin";

const ICONS: Record<string, React.ReactNode> = {
  ssp: <><path d="M9 4h6v3H9z" /><path d="M6 6H4v15h16V6h-2" /><path d="M8 12h8M8 16h5" /></>,
  slides: <><path d="M3 5h18v12H3z" /><path d="M3 14l5-4 4 3 3-2 6 4" /><path d="M9 20h6" /></>,
  dashboard: <><path d="M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z" /></>,
  bookings: <><path d="M5 4h14v16H5z" /><path d="M8 9h8M8 13h8M8 17h5" /></>,
  unpaid: <><circle cx="12" cy="12" r="8" /><path d="M12 8v4l3 2" /></>,
  courses: <><path d="M3 8l9-4 9 4-9 4z" /><path d="M7 10v5c3 2 7 2 10 0v-5" /></>,
  cards: <><rect x="3" y="6" width="18" height="12" /><path d="M3 15h18M7 10h4" /></>,
  coupons: <><path d="M4 7h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4z" /><path d="M10 7v12" /></>,
  images: <><rect x="3" y="4" width="18" height="16" /><circle cx="9" cy="10" r="2" /><path d="M21 17l-5-5-9 8" /></>,
  pages: <><path d="M6 3h9l4 4v14H6z" /><path d="M15 3v4h4M9 12h7M9 16h7" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" /></>,
  site: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18" /></>,
  logout: <><path d="M14 4h5v16h-5" /><path d="M10 8l-4 4 4 4M6 12h10" /></>,
};

const NAV: [string, string, string][] = [
  ["/admin", "Dashboard", "dashboard"],
  ["/admin/bookings", "Bookings", "bookings"],
  ["/admin/bookings?filter=unpaid", "Unpaid follow up", "unpaid"],
  ["/admin/ssp", "SSP Registration", "ssp"],
  ["/admin/slides", "Home banner", "slides"],
  ["/admin/courses", "Courses", "courses"],
  ["/admin/cards", "CSCS cards", "cards"],
  ["/admin/coupons", "Discount coupons", "coupons"],
  ["/admin/media", "Images", "images"],
  ["/admin/pages", "Terms and policies", "pages"],
  ["/admin/settings", "Home page and contact", "settings"],
];

function Icon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

export default function AdminSidebar() {
  const pathname = usePathname();
  const params = useSearchParams();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem("lcc_admin_sidebar") === "closed");
    } catch {
      // Browser storage is optional
    }
  }, []);

  function toggle() {
    const next = !collapsed;
    setCollapsed(next);
    try {
      localStorage.setItem("lcc_admin_sidebar", next ? "closed" : "open");
    } catch {
      // Browser storage is optional
    }
  }

  const isActive = (href: string) => {
    const [path, query] = href.split("?");
    if (query) return pathname === path && params.get("filter") === "unpaid";
    if (path === "/admin") return pathname === "/admin";
    if (path === "/admin/bookings") return pathname.startsWith(path) && params.get("filter") !== "unpaid";
    return pathname.startsWith(path);
  };

  const item = (active: boolean) =>
    `flex items-center gap-3 px-3 py-2.5 text-sm font-medium transition-colors ${
      active ? "border-l-[3px] border-brand bg-brand/10 text-brand" : "border-l-[3px] border-transparent text-ink/75 hover:bg-neutral/40 hover:text-navy"
    } ${collapsed ? "md:justify-center md:px-0" : ""}`;

  return (
    <aside
      className={`relative z-20 border-b border-line bg-white md:sticky md:top-0 md:h-screen md:shrink-0 md:border-b-0 md:border-r md:transition-[width] md:duration-200 ${
        collapsed ? "md:w-[76px]" : "md:w-64"
      }`}
    >
      <div className={`flex items-center border-b border-line p-4 ${collapsed ? "md:justify-center md:px-2" : ""}`}>
        <Link href="/admin" className="block max-w-full shrink-0 overflow-hidden bg-white p-1" aria-label="Admin home" title="Admin home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/lcc_logo.png" alt="Learning Connect Construction" className={`h-10 w-auto max-w-full ${collapsed ? "md:hidden" : ""}`} />
          {/* Narrow sidebar shows the book symbol only */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon-192.png" alt="" className={`hidden h-9 w-9 ${collapsed ? "md:block" : ""}`} />
        </Link>
      </div>

      <nav className="flex gap-1 overflow-x-auto p-2 md:h-[calc(100vh-90px)] md:flex-col md:overflow-y-auto md:overflow-x-hidden md:p-3">
        {NAV.map(([href, label, icon]) => (
          <Link key={href} href={href} title={collapsed ? label : undefined} className={`${item(isActive(href))} shrink-0 whitespace-nowrap`}>
            <Icon name={icon} />
            <span className={collapsed ? "md:hidden" : ""}>{label}</span>
          </Link>
        ))}
        <div className="hidden flex-1 md:block" />
        <Link href="/" target="_blank" title={collapsed ? "View website" : undefined} className={`${item(false)} shrink-0 whitespace-nowrap`}>
          <Icon name="site" />
          <span className={collapsed ? "md:hidden" : ""}>View website</span>
        </Link>
        <form action={logout} className="shrink-0">
          <button title={collapsed ? "Log out" : undefined} className={`${item(false)} w-full whitespace-nowrap text-error/90 hover:text-error`}>
            <Icon name="logout" />
            <span className={collapsed ? "md:hidden" : ""}>Log out</span>
          </button>
        </form>
      </nav>

      <button
        type="button"
        onClick={toggle}
        aria-label={collapsed ? "Expand menu" : "Collapse menu"}
        className="absolute -right-3.5 top-1/2 hidden h-7 w-7 -translate-y-1/2 items-center justify-center border border-line bg-white text-navy shadow-sm hover:bg-brand hover:text-white md:flex"
      >
        <svg viewBox="0 0 24 24" className={`h-4 w-4 transition-transform ${collapsed ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
          <path d="M15 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </aside>
  );
}
