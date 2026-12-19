import type { Course, CscsCard, PageLink } from "./types";

export type MenuItem = { label: string; href: string };
export type MenuGroup = { label: string; href: string; items: MenuItem[] };

// The main menu is built from the courses, cards and pages in the admin panel,
// so a new course appears in the right dropdown as soon as it is added.
export function buildMenu(courses: Course[], cards: CscsCard[], pages: PageLink[]): MenuGroup[] {
  const of = (cat: string) => courses.filter((c) => c.category === cat).slice(0, 8).map((c) => ({ label: c.title, href: `/book/${c.slug}` }));
  const groups = [...new Set(cards.map((c) => c.cardGroup).filter(Boolean))];
  return [
    { label: "CITB Courses", href: "/citb-courses", items: [{ label: "All CITB courses", href: "/citb-courses" }, ...of("CITB")] },
    {
      label: "CSCS Cards",
      href: "/cscs-cards",
      items: [
        { label: "All CSCS card types", href: "/cscs-cards" },
        { label: "Which card do I need?", href: "/cscs-cards#finder" },
        ...of("CSCS"),
        ...groups.map((g) => ({ label: g, href: `/cscs-cards#${g.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` })),
      ],
    },
    { label: "NVQ", href: "/nvq", items: [{ label: "All NVQ courses", href: "/nvq" }, ...of("NVQ")] },
    { label: "First Aid", href: "/first-aid", items: [{ label: "All first aid courses", href: "/first-aid" }, ...of("FIRST_AID")] },
    {
      label: "Help",
      href: "/contact",
      items: [
        { label: "About us", href: "/about" },
        { label: "Contact us", href: "/contact" },
        { label: "SSP Registration", href: "/ssp-registration" },
        { label: "Questions and answers", href: "/faqs" },
        { label: "All courses and tests", href: "/courses" },
        ...pages.filter((p) => p.showInFooter).map((p) => ({ label: p.title, href: `/policies/${p.slug}` })),
      ],
    },
  ];
}
