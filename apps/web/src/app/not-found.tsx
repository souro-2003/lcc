import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-hero px-5">
      <div className="max-w-lg text-center">
        <p className="text-sm font-semibold text-brand">Page not found</p>
        <h1 className="mt-2 text-4xl font-semibold text-navy">We could not find that page</h1>
        <p className="mt-4 text-ink/70">The course or page may have moved. These links will get you back on track.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn">Home</Link>
          <Link href="/courses" className="btn-outline">All courses</Link>
          <Link href="/cscs-cards" className="btn-outline">CSCS cards</Link>
        </div>
      </div>
    </main>
  );
}
