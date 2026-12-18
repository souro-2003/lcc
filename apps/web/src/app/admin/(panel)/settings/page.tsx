import { call } from "@/lib/api";
import { SETTING_LABELS, type Settings } from "@/lib/settings";
import { saveSettings } from "@/lib/actions/admin";
import ImageField from "@/components/ImageField";

const LONG: (keyof Settings)[] = ["heroSubtitle", "cardsIntro", "cardsBlurb", "citbIntro", "nvqIntro", "firstAidIntro", "aboutText", "seoDescription", "address", "companyLine", "announcement"];
const LISTS: (keyof Settings)[] = ["heroButtons", "heroSlides", "homeTiles", "partnerLogos", "whyPoints", "faqs", "homeSteps", "bookingPoints"];

export default async function SettingsAdmin({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const { saved } = await searchParams;
  const site = await call<{ settings: Settings }>("/public/site");
  const settings = site.settings;
  const keys = Object.keys(SETTING_LABELS) as (keyof Settings)[];

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold text-navy">Home page and contact details</h1>
      {saved ? <p className="rounded-xl bg-teal/15 p-3 text-sm text-navy">Saved. The website is updated.</p> : null}
      <form action={saveSettings} className="card space-y-5">
        {keys.map((key) =>
          key === "heroImage" ? (
            <ImageField key={key} name={key} label="Home banner picture" defaultValue={settings[key]} ratio={2} size="1600 x 800" hint="Shown at the top of the home page." />
          ) : (
          <div key={key}>
            <label className="label" htmlFor={key}>{SETTING_LABELS[key]}</label>
            {LISTS.includes(key) ? (
              <>
                <textarea id={key} name={key} defaultValue={settings[key]} rows={6} className="input font-mono text-sm" />
                <p className="mt-1 text-xs text-ink/60">
                  To book a course use /book/ plus the course web address name shown on the Courses page. Photo links come from the
                  Images page in this menu.
                </p>
              </>
            ) : LONG.includes(key) ? (
              <textarea id={key} name={key} defaultValue={settings[key]} rows={key === "aboutText" ? 8 : 3} className="input" />
            ) : (
              <input id={key} name={key} defaultValue={settings[key]} className="input" />
            )}
          </div>
          )
        )}
        <button className="btn">Save changes</button>
      </form>
    </div>
  );
}
