import { SITE_URL, type Settings } from "@/lib/settings";
import { CATEGORY_LABEL, gbp } from "@/lib/pricing";
import type { Course } from "@/lib/types";

// Everything Google reads about the business and its courses lives here, so every page says the same thing.

const ORG_ID = `${SITE_URL}/#organization`;
const UK_POSTCODE = /\b[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\b/i;

const abs = (url: string) => (url.startsWith("/") ? SITE_URL + url : url);
const lines = (text: string) =>
  (text ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

// "Unit 3, Pure Life, 399 Uxbridge Road, Southall, Middlesex, UB1 3EJ" becomes street, town, county and postcode for Google
export function postalAddress(address: string) {
  let parts = address.split(",").map((p) => p.trim()).filter(Boolean);
  parts = parts.filter((p) => !/^(united kingdom|uk|great britain|england)$/i.test(p));
  let postcode = "";
  parts = parts
    .map((p) => {
      const m = p.match(UK_POSTCODE);
      if (m && !postcode) {
        postcode = m[0].toUpperCase();
        return p.replace(m[0], "").trim();
      }
      return p;
    })
    .filter(Boolean);
  const county = parts.length > 2 && /^(middlesex|greater london|surrey|kent|essex|hertfordshire|berkshire|buckinghamshire)$/i.test(parts[parts.length - 1]) ? parts.pop()! : "";
  const town = parts.length > 1 ? parts.pop()! : "";
  return {
    "@type": "PostalAddress",
    streetAddress: parts.join(", ") || address,
    ...(town ? { addressLocality: town } : {}),
    ...(county ? { addressRegion: county } : {}),
    ...(postcode ? { postalCode: postcode } : {}),
    addressCountry: "GB",
  };
}

export function businessSchema(settings: Settings, courses: Course[]) {
  const lat = parseFloat(settings.geoLat);
  const lng = parseFloat(settings.geoLng);
  // The exact Google listing tells Google which business on the map is this website
  const listing = settings.mapsUrl || (/cid=|place_id|maps\/place/.test(settings.googleReviewsUrl) ? settings.googleReviewsUrl : "");
  const sameAs = [listing, ...lines(settings.socialLinks)].filter((u) => /^https?:\/\//.test(u));
  return {
    "@context": "https://schema.org",
    "@type": ["EducationalOrganization", "LocalBusiness"],
    "@id": ORG_ID,
    name: settings.siteName,
    url: SITE_URL,
    logo: `${SITE_URL}/lcc_logo.png`,
    image: `${SITE_URL}/images/hero.jpg`,
    description: settings.seoDescription,
    telephone: settings.phone1,
    ...(settings.email ? { email: settings.email } : {}),
    address: postalAddress(settings.address),
    ...(Number.isFinite(lat) && Number.isFinite(lng) ? { geo: { "@type": "GeoCoordinates", latitude: lat, longitude: lng } } : {}),
    ...(listing ? { hasMap: listing } : {}),
    ...(lines(settings.openingHours).length ? { openingHours: lines(settings.openingHours) } : {}),
    ...(sameAs.length ? { sameAs } : {}),
    areaServed: [
      { "@type": "City", name: "London" },
      { "@type": "AdministrativeArea", name: "Greater London" },
      { "@type": "Country", name: "United Kingdom" },
    ],
    knowsAbout: ["CSCS cards", "CITB SMSTS", "CITB SSSTS", "CITB Health, Safety and Environment test", "Construction NVQ", "First aid at work"],
    priceRange: "££",
    contactPoint: {
      "@type": "ContactPoint",
      telephone: settings.phone1,
      contactType: "customer service",
      areaServed: "GB",
      availableLanguage: ["English"],
    },
    ...(courses.length
      ? {
          hasOfferCatalog: {
            "@type": "OfferCatalog",
            name: "Construction training courses",
            itemListElement: courses.map((c) => ({
              "@type": "Offer",
              price: (c.pricePence / 100).toFixed(2),
              priceCurrency: "GBP",
              url: `${SITE_URL}/book/${c.slug}`,
              itemOffered: { "@type": "Course", name: c.title, url: `${SITE_URL}/book/${c.slug}` },
            })),
          },
        }
      : {}),
  };
}

// Where a course runs, in words people search with: "in Southall, London" or "live online"
function placeWords(course: Course) {
  if (course.type === "CLASSROOM") {
    const where = course.location && !/london/i.test(course.location) ? `${course.location}, London` : course.location || "London";
    return `in ${where}`;
  }
  if (course.type === "ONLINE") return /zoom/i.test(course.location) ? "live online on Zoom" : "live online";
  return "online, at your own pace";
}

const WHERE_LINE: Record<string, (c: Course) => string> = {
  CLASSROOM: (c) => `Classroom course ${placeWords(c)}.`,
  ONLINE: (c) => `Join ${placeWords(c)} from anywhere in the UK.`,
  SELF_PACED: (c) => (c.location && !/^online$/i.test(c.location) ? `Self paced, ${c.location.charAt(0).toLowerCase()}${c.location.slice(1)}.` : "Self paced online course, start any time."),
};

// Google title for a course page. Admin can write their own; otherwise it names the course,
// London and the price, which is what people compare in search results.
export function courseTitle(course: Course) {
  if (course.seoTitle) return course.seoTitle;
  const name = course.title.replace(/\s*\(.*\)$/, "");
  const london = /london/i.test(name) ? "" : " London";
  const kind = /course|test|card|nvq/i.test(name) ? "" : " Course";
  return `${name}${kind}${london}, from ${gbp(course.pricePence)}`;
}

export function courseDescription(course: Course) {
  if (course.seoDescription) return course.seoDescription;
  const lead = course.summary ? course.summary.replace(/\.?$/, ".") : `${course.title}.`;
  const bits = [
    WHERE_LINE[course.type]?.(course) ?? "",
    `From ${gbp(course.pricePence)}${course.wasPricePence && course.wasPricePence > course.pricePence ? `, was ${gbp(course.wasPricePence)}` : ""}.`,
    course.allowPartial && course.depositPence > 0 ? `Deposit ${gbp(course.depositPence)}.` : "",
    "Book online in 2 minutes, no account needed.",
  ];
  return [lead, ...bits].filter(Boolean).join(" ").slice(0, 300);
}

// Course details for Google, with one entry for each upcoming date
export function courseSchema(course: Course, settings: Settings, dates: { date: string; start?: string; end?: string }[]) {
  const url = `${SITE_URL}/book/${course.slug}`;
  const online = course.type !== "CLASSROOM";
  const location = online
    ? { "@type": "VirtualLocation", url }
    : { "@type": "Place", name: settings.siteName, address: postalAddress(settings.address) };
  const instance = (d?: { date: string; start?: string; end?: string }) => ({
    "@type": "CourseInstance",
    courseMode: online ? "Online" : "Onsite",
    location,
    inLanguage: "en-GB",
    ...(course.duration ? { courseWorkload: course.duration } : {}),
    ...(d?.date ? { startDate: d.start ? `${d.date}T${d.start}` : d.date, ...(d.end ? { endDate: `${d.date}T${d.end}` } : {}) } : {}),
  });
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    "@id": `${url}#course`,
    name: course.title,
    description: courseDescription(course),
    url,
    inLanguage: "en-GB",
    ...(course.imageUrl ? { image: abs(course.imageUrl) } : {}),
    ...(CATEGORY_LABEL[course.category] && course.category !== "OTHER" ? { about: CATEGORY_LABEL[course.category] } : {}),
    provider: { "@type": "EducationalOrganization", "@id": ORG_ID, name: settings.siteName, sameAs: SITE_URL },
    offers: {
      "@type": "Offer",
      price: (course.pricePence / 100).toFixed(2),
      priceCurrency: "GBP",
      availability: "https://schema.org/InStock",
      category: "Paid",
      url,
    },
    hasCourseInstance: dates.length ? dates.slice(0, 10).map(instance) : [instance()],
  };
}
