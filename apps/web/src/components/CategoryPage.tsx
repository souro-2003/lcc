import Link from "next/link";
import { cached } from "@/lib/api";
import { getSite, SITE_URL } from "@/lib/settings";
import type { Course } from "@/lib/types";
import Breadcrumbs from "./Breadcrumbs";
import CourseCard from "./CourseCard";
import JsonLd from "./JsonLd";

// One page per course group (CITB, NVQ, First Aid): its own address, title and text for Google.
export default async function CategoryPage({
  category,
  title,
  intro,
  path,
}: {
  category: string;
  title: string;
  intro: string;
  path: string;
}) {
  const [courses, site] = await Promise.all([cached<Course[]>("/public/courses", []), getSite()]);
  const list = courses.filter((c) => c.category === category);
  const { phone1, whatsapp } = site.settings;

  return (
    <>
      <Breadcrumbs items={[{ label: title, href: path }]} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: title,
          itemListElement: list.map((c, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}/book/${c.slug}`, name: c.title })),
        }}
      />
      <section className="border-b border-line bg-hero">
        <div className="wrap py-12 lg:py-16">
          <h1 className="accent text-4xl font-semibold leading-tight text-navy sm:text-5xl">{title}</h1>
          <p className="mt-5 max-w-3xl text-lg leading-relaxed text-ink/70">{intro}</p>
          <p className="mt-4 text-sm font-semibold text-navy">
            {list.length} {list.length === 1 ? "course" : "courses"} available to book online
          </p>
        </div>
      </section>
      <section className="wrap py-12">
        {list.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((c) => <CourseCard key={c.id} course={c} />)}
          </div>
        ) : (
          <p className="card text-ink/70">New dates are being added. Please call us on {phone1} and we will help you book.</p>
        )}
      </section>
      <section className="wrap pb-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border border-line bg-neutral/30 p-6 sm:p-8">
          <div>
            <h2 className="text-xl font-semibold text-navy">Not sure which course is right for you?</h2>
            <p className="mt-1 text-ink/70">Talk to our team. We will point you to the right course before you pay.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href={`tel:${phone1.replace(/\s/g, "")}`} className="btn">Call {phone1}</a>
            {whatsapp ? (
              <a href={`https://wa.me/${whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="btn-outline">WhatsApp us</a>
            ) : null}
            <Link href="/courses" className="btn-outline">See all courses</Link>
          </div>
        </div>
      </section>
    </>
  );
}
