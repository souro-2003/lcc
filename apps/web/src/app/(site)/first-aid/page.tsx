import CategoryPage from "@/components/CategoryPage";
import { getSite } from "@/lib/settings";

export const revalidate = 60;

export const metadata = {
  title: "First Aid at Work Courses in London",
  description: "First aid at work and emergency first aid courses at our Southall training centre in West London. Book online in two minutes.",
  alternates: { canonical: "/first-aid" },
};

export default async function Page() {
  const { settings } = await getSite();
  return <CategoryPage category="FIRST_AID" title="First Aid Courses" intro={settings.firstAidIntro} path="/first-aid" />;
}
