import CategoryPage from "@/components/CategoryPage";
import { getSite } from "@/lib/settings";

export const revalidate = 60;

export const metadata = {
  title: "CITB Courses in London: SMSTS, SSSTS and HS&E Test",
  description: "Book CITB SMSTS, SSSTS and refresher courses and the CITB HS&E test in London. Live online or in Southall. No account needed, pay in full or by deposit.",
  alternates: { canonical: "/citb-courses" },
};

export default async function Page() {
  const { settings } = await getSite();
  return <CategoryPage category="CITB" title="CITB Courses" intro={settings.citbIntro} path="/citb-courses" />;
}
