"use client";

import DocUpload from "@/components/DocUpload";
import { CITB_CONTACT_TEXT, DECLARATION_TEXT, HSE_OPTIONS, ID_NOTE, PEARSON_TEXT, type HseForm } from "@/lib/hse";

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

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-t border-line pt-7">
      <legend className="sr-only">{title}</legend>
      <h3 className="mb-5 flex items-baseline gap-3 text-[17px] font-semibold text-navy">
        <span className="text-xs font-bold tabular-nums tracking-widest text-brand">{String(n).padStart(2, "0")}</span>
        {title}
      </h3>
      <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

// A plain radio or tick option, no box around it
function Option({ type, name, checked, onChange, children }: { type: "radio" | "checkbox"; name?: string; checked: boolean; onChange: () => void; children: React.ReactNode }) {
  return (
    <label className={`inline-flex cursor-pointer items-center gap-2.5 py-1 text-[15px] ${checked ? "font-medium text-navy" : "text-ink/80"}`}>
      <input type={type} name={name} className="h-[18px] w-[18px] shrink-0 accent-[#0065bd]" checked={checked} onChange={onChange} />
      {children}
    </label>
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
      <div className="flex flex-wrap gap-x-7 gap-y-1">
        {HSE_OPTIONS[k].map(([v, l]) => (
          <Option key={v} type="radio" name={`hse-${k}`} checked={form[k] === v} onChange={() => set(k, v as never)}>
            {l}
          </Option>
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
    <div className="space-y-7">
      <Section n={1} title="Your details">
        {radios("title", "Title")}
        {form.title === "OTHER" ? text("titleOther", "Your title", true) : null}
        {basics}
        {radios("gender", "Gender", true, false)}
        {date("dateOfBirth", "Date of birth", { max: today() })}
        {radios("nationality", "Your nationality", false)}
        {form.nationality === "OTHER" ? text("nationalityOther", "Nationality", false) : null}
      </Section>

      <Section n={2} title="Full home address">
        {text("doorNo", "Door number", true, { autoComplete: "address-line1" })}
        {text("road", "Road name", true, { autoComplete: "address-line2" })}
        {text("town", "Town", true, { autoComplete: "address-level2" })}
        {text("postcode", "Postcode", true, { autoComplete: "postal-code" })}
      </Section>

      <Section n={3} title="Your test">
        {radios("examName", "Exam name")}
        {form.examName === "OTHER" ? text("examOther", "Name of the exam", true) : null}
        {/* Laid out as on the paper form: Yes with its languages underneath, then No */}
        <div className="sm:col-span-2" role="radiogroup" aria-label="Voice over language">
          <Label text="Voice over language (if available)" required />
          <div className="space-y-1">
            <Option type="radio" name="hse-voiceOver" checked={form.voiceOver === "YES"} onChange={() => set("voiceOver", "YES")}>
              Yes, I need voice over (if available)
            </Option>
            <div className={`ml-7 flex flex-wrap gap-x-7 gap-y-1 border-l-2 pl-4 ${form.voiceOver === "YES" ? "border-brand/40" : "border-line opacity-60"}`}>
              {HSE_OPTIONS.voiceLanguage.map(([v, l]) => (
                <Option
                  key={v}
                  type="radio"
                  name="hse-voiceLanguage"
                  checked={form.voiceOver === "YES" && form.voiceLanguage === v}
                  onChange={() => setForm({ ...form, voiceOver: "YES", voiceLanguage: v })}
                >
                  {l}
                </Option>
              ))}
            </div>
            {form.voiceOver === "YES" && form.voiceLanguage === "OTHER" ? (
              <div className="ml-7 max-w-sm pl-4 pt-1">
                <input
                  id="hse-voiceOther"
                  className={`input uppercase placeholder:normal-case ${errors.voiceOther ? "border-error" : ""}`}
                  value={form.voiceOther}
                  onChange={(e) => set("voiceOther", e.target.value)}
                  placeholder="Write the language"
                  aria-label="Voice over language"
                />
                <Err k="voiceOther" errors={errors} />
              </div>
            ) : null}
            <Option type="radio" name="hse-voiceOver" checked={form.voiceOver === "NO"} onChange={() => set("voiceOver", "NO")}>
              No, I do NOT need voice over
            </Option>
          </div>
          <p className="mt-2 text-sm italic text-ink/60">If you choose Yes and do not pick a language, English is chosen for you.</p>
          <Err k="voiceOver" errors={errors} />
        </div>
        {date("appointmentDate", "Preferred date of appointment", { min: today() })}
        <div className="hidden sm:block" />
        {radios("appointmentTime", "Preferred time of appointment")}
        {radios("needTraining", "Do you need CITB Health, Safety and Environment training?")}
        {form.needTraining === "YES" ? (
          <div className="sm:col-span-2 grid gap-4 sm:grid-cols-2">
            {date("trainingDate", "Training date", { min: today() })}
            <p className="self-end pb-3 text-sm text-ink/60">Training runs 8am to 4pm</p>
          </div>
        ) : null}
      </Section>

      <Section n={4} title="CITB records">
        {text("citbRegNo", "CITB registration number (CSCS card number)")}
        {text("uln", "Unique Learner Number")}
        {text("levyNo", "Employer or company CITB levy registration number")}
        {text("niNumber", "NI number")}
        {text("testingId", "CITB Testing ID")}
        {radios("bookedBefore", "Have you, or someone for you, booked a CITB HS&E test before?", false, false)}
      </Section>

      <Section n={5} title="ID and contact">
        {radios("idType", "What ID will you bring?", true, false)}
        {text("idNumber", "ID number, last 4 letters or numbers", false, { maxLength: 4 })}
        <div className="sm:col-span-2">
          {text("nextOfKin", "Next of kin, name and contact number")}
        </div>
        <div className="sm:col-span-2">
          <Label text="How should we contact you?" required />
          <div className="flex flex-wrap gap-x-7 gap-y-1">
            {HSE_OPTIONS.contact.map(([v, l]) => (
              <Option key={v} type="checkbox" checked={form.contact.includes(v)} onChange={() => toggleContact(v)}>
                {l}
              </Option>
            ))}
          </div>
          <p className="mt-1 text-xs text-ink/60">If you make no choice, we use email and text message.</p>
        </div>
        {radios("heardFrom", "How did you hear about us?", false)}
        {form.heardFrom === "OTHER" ? text("heardOther", "Where did you hear about us?", false) : null}
      </Section>

      <Section n={6} title="Documents">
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

      <fieldset className="space-y-5 border-t border-line pt-7 text-sm leading-relaxed text-ink/75">
        <legend className="sr-only">Permissions</legend>
        <h3 className="flex items-baseline gap-3 text-[17px] font-semibold text-navy">
          <span className="text-xs font-bold tabular-nums tracking-widest text-brand">07</span>
          Permissions
        </h3>
        <label className="flex cursor-pointer gap-3">
          <input type="checkbox" className="mt-0.5 h-[18px] w-[18px] shrink-0 accent-[#0065bd]" checked={form.pearsonConsent} onChange={(e) => set("pearsonConsent", e.target.checked)} />
          <span>
            {PEARSON_TEXT} <span className="text-error">*</span>
          </span>
        </label>
        <Err k="pearsonConsent" errors={errors} />
        <div>
          <p>{CITB_CONTACT_TEXT}</p>
          <div className="mt-2 flex gap-7">
            {HSE_OPTIONS.citbContact.map(([v, l]) => (
              <Option key={v} type="radio" name="hse-citbContact" checked={form.citbContact === v} onChange={() => set("citbContact", v)}>
                {l}
              </Option>
            ))}
          </div>
        </div>
        <label className="flex cursor-pointer gap-3">
          <input type="checkbox" className="mt-0.5 h-[18px] w-[18px] shrink-0 accent-[#0065bd]" checked={form.declaration} onChange={(e) => set("declaration", e.target.checked)} />
          <span>
            {DECLARATION_TEXT} <span className="text-error">*</span>
          </span>
        </label>
        <Err k="declaration" errors={errors} />
        <p className="border-l-2 border-brand pl-3 font-medium text-navy">{ID_NOTE}</p>
        <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="hse-signature" text="Candidate signature: type your full name" required />
            <input
              id="hse-signature"
              className={`input uppercase placeholder:normal-case ${errors.signature ? "border-error" : ""}`}
              value={form.signature}
              onChange={(e) => set("signature", e.target.value)}
              placeholder="Your full name"
              autoComplete="name"
            />
            <Err k="signature" errors={errors} />
          </div>
          <div>
            <span className="label">Date</span>
            <p className="input flex items-center bg-[#f3f7fb] text-ink/70">{today().split("-").reverse().join("/")}</p>
          </div>
        </div>
      </fieldset>
    </div>
  );
}
