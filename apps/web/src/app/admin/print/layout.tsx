// Printable admin pages: plain white A4 sheets, without the admin menu.
export default function PrintLayout({ children }: { children: React.ReactNode }) {
  return <div className="print-root min-h-screen bg-[#eef2f5] print:bg-white">{children}</div>;
}
