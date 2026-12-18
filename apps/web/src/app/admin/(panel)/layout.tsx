import { Suspense } from "react";
import AdminSidebar from "@/components/AdminSidebar";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#f5f8fa] md:flex">
      <Suspense fallback={<aside className="h-16 border-b border-line bg-white md:h-screen md:w-64 md:border-r" />}>
        <AdminSidebar />
      </Suspense>
      <main className="min-w-0 flex-1 p-4 sm:p-8">
        <div className="mx-auto max-w-[1400px]">{children}</div>
      </main>
    </div>
  );
}
