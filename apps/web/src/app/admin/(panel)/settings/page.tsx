import { call } from "@/lib/api";
import { SETTING_LABELS, type Settings } from "@/lib/settings";
import { saveSettings } from "@/lib/actions/admin";

const LONG: (keyof Settings)[] = ["heroSubtitle", "address", "companyLine", "announcement"];
const LISTS: (keyof Settings)[] = ["heroButtons", "navLinks"];

export default async function SettingsAdmin({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const { saved } = await searchParams;
  const site = await call<{ settings: Settings }>("/public/site");
  const settings = site.settings;
  const keys = Object.keys(SETTING_LABELS) as (keyof Settings)[];

  return (
    <div className="max-w-3xl space-y-5">
      <h1 className="text-2xl font-bold text-navy">Home page and contact details</h1>
      {saved ? <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">Saved. The website is updated.</p> : null}
      <form action={saveSettings} className="card space-y-5">
        {keys.map((key) => (
          <div key={key}>
            <label className="label" htmlFor={key}>{SETTING_LABELS[key]}</label>
            {LISTS.includes(key) ? (
              <>
                <textarea id={key} name={key} defaultValue={settings[key]} rows={6} className="input font-mono text-sm" />
                <p className="mt-1 text-xs text-slate-500">
                  To book a course use /book/ plus the course web address name shown on the Courses page.
                </p>
              </>
            ) : LONG.includes(key) ? (
              <textarea id={key} name={key} defaultValue={settings[key]} rows={2} className="input" />
            ) : (
              <input id={key} name={key} defaultValue={settings[key]} className="input" />
            )}
          </div>
        ))}
        <button className="btn">Save changes</button>
      </form>
    </div>
  );
}
