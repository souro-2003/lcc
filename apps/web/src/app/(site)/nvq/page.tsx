import CategoryPage from "@/components/CategoryPage";
import { getSite } from "@/lib/settings";

export const revalidate = 60;

export const metadata = {
  title: "Construction NVQ Courses in London",
  description: "Work based construction NVQs assessed on site, leading to the Blue, Gold or Black CSCS card. Book online with Learning Connect Construction.",
  alternates: { canonical: "/nvq" },
};

export default async function Page() {
  const { settings } = await getSite();
  return <CategoryPage category="NVQ" title="NVQ Courses" intro={settings.nvqIntro} path="/nvq" />;
}
