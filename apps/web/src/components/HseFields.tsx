"use client";

import DocUpload from "@/components/DocUpload";
import { CITB_CONTACT_TEXT, HSE_OPTIONS, ID_NOTE, PEARSON_TEXT, type HseForm } from "@/lib/hse";

type Props = {
  form: HseForm;
  setForm: (f: HseForm) => void;
  errors: Record<string, string>;
  /** Name, email and mobile boxes from the main booking form */
  basics: React.ReactNode;
};

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" });

function Err({ k, errors }: { k: string; errors: Record<string, string> }) {
  return errors[k] ? <p className="mt-1 text-sm font-medium text-error">{errors[k]}</p> : null;
}

function Label({ htmlFor, text, required }: { htmlFor?: string; text: string; required?: boolean }) {
  const inner = (
    <>
      {text} {required ? <span className="text-error" aria-hidden="true">*</span> : <span className="text-xs font-normal text-ink/50">(if known)</span>}
    </>
  );
  return htmlFor ? <label htmlFor={htmlFor} className="label">{inner}</label> : <span className="label">{inner}</span>;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border border-line">
      <legend className="sr-only">{title}</legend>
      <h3 className="border-b border-line bg-gradient-to-r from-brand/[0.07] to-teal/[0.10] px-4 py-2.5 text-sm font-semibold uppercase tracking-wide text-navy">{title}</h3>
      <div className="grid gap-4 p-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

// Extra questions for the CITB Health, Safety and Environment Test, as on the paper booking form
export default function HseFields({ form, setForm, errors, basics }: Props) {
  const set = <K extends keyof HseForm>(k: K, v: HseForm[K]) => setForm({ ...form, [k]: v });
  const text = (k: keyof HseForm, label: string, required = false, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <Label htmlFor={`hse-${k}`} text={label} required={required} />
      <input
        id={`hse-${k}`}
        className={`input uppercase placeholder:normal-case ${errors[k] ? "border-error" : ""}`}
        value={String(form[k] ?? "")}
        onChange={(e) => set(k, e.target.value as never)}
        aria-invalid={!!errors[k]}
        {...props}
      />
      <Err k={k} errors={errors} />
    </div>
  );
  const radios = (k: keyof HseForm, label: string, required = true, wide = true) => (
    <div className={wide ? "sm:col-span-2" : ""} role="radiogroup" aria-label={label}>
      <Label text={label} required={required} />
      <div className="mt-1 flex flex-wrap gap-2">
        {HSE_OPTIONS[k].map(([v, l]) => (
          <label
            key={v}
            className={`flex cursor-pointer items-center gap-2 border px-3 py-2 text-sm transition ${form[k] === v ? "border-brand bg-brand/10 font-semibold text-navy" : "border-line bg-white"}`}
          >
            <input type="radio" name={`hse-${k}`} className="h-4 w-4 accent-[#0065bd]" checked={form[k] === v} onChange={() => set(k, v as never)} />
            {l}
          </label>
        ))}
      </div>
      <Err k={k} errors={errors} />
    </div>
  );
  const date = (k: keyof HseForm, label: string, opts: { min?: string; max?: string } = {}) => (
    <div>
      <Label htmlFor={`hse-${k}`} text={label} required />
      <input id={`hse-${k}`} type="date" className={`input ${errors[k] ? "border-error" : ""}`} value={String(form[k] ?? "")} onChange={(e) => set(k, e.target.value as never)} {...opts} />
      <Err k={k} errors={errors} />
    </div>
  );

  const toggleContact = (v: string) => {
    let next = form.contact.includes(v) ? form.contact.filter((c) => c !== v) : [...form.contact, v];
    if (v === "DO_NOT_CONTACT" && next.includes(v)) next = [v];
    else next = next.filter((c) => c !== "DO_NOT_CONTACT");
    set("contact", next);
  };

  return (
    <div className="space-y-5">
      <Section title="Your details">
        {radios("title", "Title")}
        {form.title === "OTHER" ? text("titleOther", "Your title", true) : null}
        {basics}
        {radios("gender", "Gender", true, false)}
        {date("dateOfBirth", "Date of birth", { max: today() })}
        {radios("nationality", "Your nationality", false)}
        {form.nationality === "OTHER" ? text("nationalityOther", "Nationality", false) : null}
      </Section>

      <Section title="Full home address">
        {text("doorNo", "Door number", true, { autoComplete: "address-line1" })}
        {text("road", "Road name", true, { autoComplete: "address-line2" })}
        {text("town", "Town", true, { autoComplete: "address-level2" })}
        {text("postcode", "Postcode", true, { autoComplete: "postal-code" })}
      </Section>

      <Section title="Your test">
        {radios("examName", "Exam name")}
        {form.examName === "OTHER" ? text("examOther", "Name of the exam", true) : null}
        {radios("voiceOver", "Voice over language")}
        {form.voiceOver === "YES" ? radios("voiceLanguage", "Which language?", true, form.voiceLanguage !== "OTHER") : null}
        {form.voiceOver === "YES" && form.voiceLanguage === "OTHER" ? text("voiceOther", "Language", true) : null}
        {date("appointmentDate", "Preferred date of appointment", { min: today() })}
        <div className="hidden sm:block" />
        {radios("appointmentTime", "Preferred time of appointment")}
        {radios("needTraining", "Do you need CITB Health, Safety and Environment training?")}
        {form.needTraining === "YES" ? (
          <div className="sm:col-span-2 grid gap-4 sm:grid-cols-2">
            {date("trainingDate", "Training date", { min: today() })}
            <p className="self-end pb-3 text-sm font-semibold text-navy">Training runs 8am to 4pm</p>
          </div>
        ) : null}
      </Section>

      <Section title="CITB records">
        {text("citbRegNo", "CITB registration number (CSCS card number)")}
        {text("uln", "Unique Learner Number")}
        {text("levyNo", "Employer or company CITB levy registration number")}
        {text("niNumber", "NI number")}
        {text("testingId", "CITB Testing ID")}
        {radios("bookedBefore", "Have you, or someone for you, booked a CITB HS&E test before?", false, false)}
      </Section>

      <Section title="ID and contact">
        {radios("idType", "What ID will you bring?", true, false)}
        {text("idNumber", "ID number, last 4 letters or numbers", false, { maxLength: 4 })}
        <div className="sm:col-span-2">
          {text("nextOfKin", "Next of kin, name and contact number")}
        </div>
        <div className="sm:col-span-2">
          <Label text="How should we contact you?" required />
          <div className="mt-1 flex flex-wrap gap-2">
            {HSE_OPTIONS.contact.map(([v, l]) => (
              <label key={v} className={`flex cursor-pointer items-center gap-2 border px-3 py-2 text-sm transition ${form.contact.includes(v) ? "border-brand bg-brand/10 font-semibold text-navy" : "border-line bg-white"}`}>
                <input type="checkbox" className="h-4 w-4 accent-[#0065bd]" checked={form.contact.includes(v)} onChange={() => toggleContact(v)} />
                {l}
              </label>
            ))}
          </div>
          <p className="mt-1 text-xs text-ink/60">If you make no choice, we use email and text message.</p>
        </div>
        {radios("heardFrom", "How did you hear about us?", false)}
        {form.heardFrom === "OTHER" ? text("heardOther", "Where did you hear about us?", false) : null}
      </Section>

      <Section title="Documents">
        <DocUpload
          kind="ID"
          label="Photo or scan of your ID"
          hint="Your passport or driving licence, the same ID you will bring on the day. A clear phone photo or a PDF is fine."
          required
          max={4}
          docs={form.documents}
          onChange={(documents) => set("documents", documents)}
          error={errors.documents}
        />
        <DocUpload
          kind="OTHER"
          label="Other documents"
          hint="For example your CSCS card, a certificate or a letter from your employer. Up to 6 pictures or PDF pages."
          max={6}
          docs={form.documents}
          onChange={(documents) => set("documents", documents)}
        />
      </Section>

      <div className="space-y-4 border border-line bg-neutral/20 p-4 text-sm text-ink/80">
        <label className="flex gap-3">
          <input type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-[#0065bd]" checked={form.pearsonConsent} onChange={(e) => set("pearsonConsent", e.target.checked)} />
          <span>
            {PEARSON_TEXT} <span className="text-error">*</span>
          </span>
        </label>
        <Err k="pearsonConsent" errors={errors} />
        <div>
          <p>{CITB_CONTACT_TEXT}</p>
          <div className="mt-2 flex gap-2">
            {HSE_OPTIONS.citbContact.map(([v, l]) => (
              <label key={v} className={`flex cursor-pointer items-center gap-2 border px-3 py-1.5 transition ${form.citbContact === v ? "border-brand bg-brand/10 font-semibold text-navy" : "border-line bg-white"}`}>
                <input type="radio" name="hse-citbContact" className="h-4 w-4 accent-[#0065bd]" checked={form.citbContact === v} onChange={() => set("citbContact", v)} />
                {l}
              </label>
            ))}
          </div>
        </div>
        <p className="font-medium text-navy">{ID_NOTE}</p>
      </div>
    </div>
  );
}
