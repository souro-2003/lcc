import { getSite } from "@/lib/settings";
import MapPanel from "@/components/MapPanel";
import Breadcrumbs from "@/components/Breadcrumbs";

export const revalidate = 60;

export const metadata = {
  title: "Contact Us: Call, WhatsApp or Visit Us in Southall",
  description: "Call, WhatsApp or visit Learning Connect Construction in Southall, West London. Help with bookings, CSCS cards and CITB courses.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const { settings } = await getSite();
  const tel = (n: string) => `tel:${n.replace(/\s/g, "")}`;
  const wa = settings.whatsapp ? `https://wa.me/${settings.whatsapp.replace(/\D/g, "")}` : "";
  const items: [string, React.ReactNode][] = [
    ["Call us", [settings.phone1, settings.phone2].filter(Boolean).map((n, i) => <span key={n}>{i > 0 ? " or " : ""}<a href={tel(n)} className="link">{n}</a></span>)],
    ["Phone lines open", settings.hours],
    ...(wa ? ([["WhatsApp", <a key="wa" href={wa} target="_blank" rel="noreferrer" className="link">Send us a message</a>]] as [string, React.ReactNode][]) : []),
    ...(settings.email ? ([["Email", <a key="em" href={`mailto:${settings.email}`} className="link">{settings.email}</a>]] as [string, React.ReactNode][]) : []),
    ["Training centre", settings.address],
  ];
  return (
    <>
      <Breadcrumbs items={[{ label: "Contact us", href: "/contact" }]} />
      <section className="border-b border-line bg-hero">
        <div className="wrap py-12 lg:py-16">
          <h1 className="accent text-4xl font-semibold text-navy sm:text-5xl">Contact us</h1>
          <p className="mt-5 max-w-2xl text-lg text-ink/70">Questions about a course, a CSCS card or a booking? Call, WhatsApp or visit us. We are happy to help.</p>
        </div>
      </section>
      <div className="wrap grid gap-8 py-12 lg:grid-cols-2">
        <dl className="border border-line bg-white">
          {items.map(([label, value]) => (
            <div key={label} className="flex gap-4 border-b border-line px-5 py-4 last:border-0">
              <dt className="w-40 shrink-0 font-semibold text-navy">{label}</dt>
              <dd className="text-ink/80">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="border border-line"><MapPanel address={settings.address} mapAddress={settings.mapAddress} placeId={settings.googlePlaceId} name={settings.siteName} lat={settings.geoLat} lng={settings.geoLng} rating={{ rating: settings.googleRating, reviews: settings.googleReviews, url: settings.googleReviewsUrl }} ratingBar /></div>
      </div>
    </>
  );
}
