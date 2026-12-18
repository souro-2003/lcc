import { admin, call } from "@/lib/api";
import { SETTING_LABELS, type Settings } from "@/lib/settings";
import type { Course } from "@/lib/types";
import { saveSettings } from "@/lib/actions/admin";

const LONG: (keyof Settings)[] = ["heroSubtitle", "address", "companyLine", "announcement"];

export default async function SettingsAdmin({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const { saved } = await searchParams;
  const [site, all] = await Promise.all([
    call<{ settings: Settings }>("/public/site"),
    admin<Course[]>("/admin/courses"),
  ]);
  const settings = site.settings;
  const courses = all.filter((c) => c.isActive);
  const keys = Object.keys(SETTING_LABELS) as (keyof Settings)[];

  return (
    <div className="max-w-3xl space-y-5">
      <h1 className="text-2xl font-bold text-navy">Home page and contact details</h1>
      {saved ? <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">Saved. The website is updated.</p> : null}
      <form action={saveSettings} className="card space-y-5">
        {keys.map((key) => (
          <div key={key}>
            <label className="label" htmlFor={key}>{SETTING_LABELS[key]}</label>
            {key === "heroCourseSlug" ? (
              <select id={key} name={key} defaultValue={settings[key]} className="input">
                {courses.map((c) => <option key={c.slug} value={c.slug}>{c.title}</option>)}
              </select>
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
