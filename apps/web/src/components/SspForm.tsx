"use client";

import { startTransition, useActionState } from "react";
import { submitSsp, type SspState } from "@/lib/actions/ssp";
import { COUNTRIES } from "@/lib/ssp";

type Course = { id: string; title: string; type: string };

function Field({ id, label, required, hint, error, children }: { id: string; label: string; required?: boolean; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label" htmlFor={id}>
        {label} {required ? <span className="text-error" aria-hidden="true">*</span> : <span className="text-xs font-normal text-ink/50">(optional)</span>}
      </label>
      {children}
      {hint && !error ? <p className="mt-1 text-xs text-ink/60">{hint}</p> : null}
      {error ? <p className="mt-1 text-sm font-medium text-error" id={`${id}-error`}>{error}</p> : null}
    </div>
  );
}

function Section({ step, title, children }: { step: number; title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border border-line bg-white">
      <legend className="sr-only">{title}</legend>
      <div className="flex items-center gap-3 border-b border-line bg-gradient-to-r from-brand/[0.07] to-teal/[0.12] px-6 py-3">
        <span className="flex h-7 w-7 items-center justify-center bg-brand text-sm font-bold text-white">{step}</span>
        <h2 className="text-base font-semibold text-navy">{title}</h2>
      </div>
      <div className="grid gap-5 p-6 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

// CITB Site Safety Plus pre-registration. Required boxes are marked with a red star and checked again by the API.
export default function SspForm({ courses }: { courses: Course[] }) {
  const [state, action, pending] = useActionState<SspState, FormData>(submitSsp, { ok: false });
  const e = state.errors ?? {};
  const v = state.values ?? {};
  const err = (k: string) => (e[k] ? { "aria-invalid": true, "aria-describedby": `${k}-error` } : {});

  if (state.ok) {
    return (
      <div className="border border-teal/40 bg-teal/10 p-8 text-center" role="status">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-brand">Form received</p>
        <h2 className="mt-2 text-2xl font-semibold text-navy">Thank you, your pre-registration is in</h2>
        <p className="mt-3 text-ink/80">
          Your reference is <b className="text-navy">{state.ref}</b>. Please keep it for your records.
        </p>
        <p className="mt-2 text-ink/70">Your place and delivery arrangements are confirmed only after our team contacts you.</p>
      </div>
    );
  }

  return (
    <form
      className="space-y-6"
      onSubmit={(ev) => {
        // Sent by hand instead of a form action, so a box with a mistake never clears what was already typed
        ev.preventDefault();
        const fd = new FormData(ev.currentTarget);
        startTransition(() => action(fd));
      }}
    >
      {e.form ? <p className="border border-error/30 bg-error/10 p-4 text-sm font-medium text-error">{e.form}</p> : null}
      {Object.keys(e).length && !e.form ? (
        <p className="border border-error/30 bg-error/10 p-4 text-sm font-medium text-error" role="alert">
          Please check the boxes marked in red below.
        </p>
      ) : null}
      {/* Hidden from people; only robots fill it in */}
      <div className="hidden" aria-hidden="true">
        <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>

      <Section step={1} title="Course">
        <div className="sm:col-span-2">
          <Field id="courseId" label="Course" required error={e.courseId}>
            <select id="courseId" name="courseId" required defaultValue={v.courseId ?? ""} className="input" {...err("courseId")}>
              <option value="" disabled>Please select</option>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </Field>
        </div>
        <div className="sm:col-span-2">
          <p className="label">Delivery method <span className="text-error" aria-hidden="true">*</span></p>
          <div className="mt-1 flex flex-wrap gap-3" role="radiogroup" aria-label="Delivery method">
            {[["CLASSROOM", "Classroom", "At our Southall training centre"], ["REMOTE", "Remote", "Live online with a tutor"]].map(([val, label, sub]) => (
              <label key={val} className="flex min-w-[220px] flex-1 cursor-pointer items-start gap-3 border border-line p-4 has-[:checked]:border-brand has-[:checked]:bg-brand/[0.05]">
                <input type="radio" name="deliveryMethod" value={val} required defaultChecked={v.deliveryMethod === val} className="mt-1 h-4 w-4 accent-[#0065bd]" />
                <span><span className="block font-semibold text-navy">{label}</span><span className="text-sm text-ink/60">{sub}</span></span>
              </label>
            ))}
          </div>
          {e.deliveryMethod ? <p className="mt-1 text-sm font-medium text-error">{e.deliveryMethod}</p> : null}
        </div>
      </Section>

      <Section step={2} title="Your details">
        <Field id="firstName" label="First name" required error={e.firstName}>
          <input id="firstName" name="firstName" required autoComplete="given-name" defaultValue={v.firstName} className="input" {...err("firstName")} />
        </Field>
        <Field id="middleName" label="Middle name">
          <input id="middleName" name="middleName" autoComplete="additional-name" defaultValue={v.middleName} className="input" />
        </Field>
        <Field id="lastName" label="Last name" required error={e.lastName}>
          <input id="lastName" name="lastName" required autoComplete="family-name" defaultValue={v.lastName} className="input" {...err("lastName")} />
        </Field>
        <Field id="dateOfBirth" label="Date of birth" required error={e.dateOfBirth} hint="As shown on your photo ID">
          <input id="dateOfBirth" name="dateOfBirth" type="date" required autoComplete="bday" defaultValue={v.dateOfBirth} className="input" {...err("dateOfBirth")} />
        </Field>
        <Field id="email" label="Individual email address" required error={e.email} hint="Your own email, for example name@example.com">
          <input id="email" name="email" type="email" required autoComplete="email" defaultValue={v.email} className="input" {...err("email")} />
        </Field>
        <Field id="phone" label="Mobile phone number" required error={e.phone} hint="Include the country code if outside the UK">
          <input id="phone" name="phone" type="tel" required autoComplete="tel" defaultValue={v.phone} className="input" {...err("phone")} />
        </Field>
      </Section>

      <Section step={3} title="Address">
        <div className="sm:col-span-2">
          <Field id="address1" label="Street address" required error={e.address1}>
            <input id="address1" name="address1" required autoComplete="address-line1" defaultValue={v.address1} className="input" {...err("address1")} />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field id="address2" label="Street address line 2">
            <input id="address2" name="address2" autoComplete="address-line2" defaultValue={v.address2} className="input" />
          </Field>
        </div>
        <Field id="city" label="Town or city" required error={e.city}>
          <input id="city" name="city" required autoComplete="address-level2" defaultValue={v.city} className="input" {...err("city")} />
        </Field>
        <Field id="county" label="County">
          <input id="county" name="county" autoComplete="address-level1" defaultValue={v.county} className="input" />
        </Field>
        <Field id="postcode" label="Postcode" required error={e.postcode}>
          <input id="postcode" name="postcode" required autoComplete="postal-code" defaultValue={v.postcode} className="input uppercase" {...err("postcode")} />
        </Field>
        <Field id="country" label="Country" required error={e.country}>
          <select id="country" name="country" required defaultValue={v.country ?? "United Kingdom"} className="input" {...err("country")}>
            {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
      </Section>

      <Section step={4} title="Certificate">
        <div className="sm:col-span-2">
          <p className="label">Publication preference <span className="text-error" aria-hidden="true">*</span></p>
          <div className="mt-1 flex flex-wrap gap-3" role="radiogroup" aria-label="Publication preference">
            {[["ELECTRONIC", "Electronic", "Sent by email (default)"], ["PHYSICAL", "Physical copy", "Sent by post"]].map(([val, label, sub]) => (
              <label key={val} className="flex min-w-[220px] flex-1 cursor-pointer items-start gap-3 border border-line p-4 has-[:checked]:border-brand has-[:checked]:bg-brand/[0.05]">
                <input type="radio" name="publication" value={val} required defaultChecked={(v.publication ?? "ELECTRONIC") === val} className="mt-1 h-4 w-4 accent-[#0065bd]" />
                <span><span className="block font-semibold text-navy">{label}</span><span className="text-sm text-ink/60">{sub}</span></span>
              </label>
            ))}
          </div>
        </div>
      </Section>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-ink/60"><span className="text-error">*</span> Required. Your place is confirmed only after our team contacts you.</p>
        <button className="btn min-w-[220px]" disabled={pending}>{pending ? "Sending..." : "Send pre-registration"}</button>
      </div>
    </form>
  );
}
