"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { checkCoupon, getResume, saveLead, startCheckout } from "@/lib/actions/booking";
import { gbp, quote, type CouponLike, type PayOption } from "@/lib/pricing";
import HseFields from "@/components/HseFields";
import { dmy, EMPTY_HSE, optLabel, type HseForm } from "@/lib/hse";

type Props = {
  course: {
    id: string;
    title: string;
    pricePence: number;
    allowPartial: boolean;
    depositPence: number;
    dates: string[];
    dateMode?: string;
    formType?: string;
    trainingPence?: number;
  };
  policies: { slug: string; title: string }[];
  cardType?: string;
  heading?: string;
};

export default function BookingForm({ course, policies, cardType, heading }: Props) {
  const resumeId = useSearchParams().get("b");
  const [resume, setResume] = useState<{ bookingId: string; firstName: string } | null>(null);
  const [step, setStep] = useState(1);
  const [bookingId, setBookingId] = useState("");
  const [details, setDetails] = useState({ firstName: "", lastName: "", email: "", phone: "" });
  // CITB Health, Safety and Environment Test: the full form and the training fee
  const hse = course.formType === "HSE";
  const [hseForm, setHseForm] = useState<HseForm>(EMPTY_HSE);
  const [trainingPence, setTrainingPence] = useState(0);

  // A link sent by the team (with ?b=...) lets a candidate carry on at the payment step.
  useEffect(() => {
    if (!resumeId) return;
    getResume(resumeId, course.id)
      .then((r) => {
        if (!r) return;
        setResume(r);
        setBookingId(r.bookingId);
        setTrainingPence(r.trainingPence ?? 0);
        setStep(2);
      })
      .catch(() => {});
  }, [resumeId, course.id]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  // With one date it is picked for the candidate, with more they choose
  const dateMode = course.dateMode === "MANY" || course.dateMode === "ALL" ? course.dateMode : "ONE";
  // ONE and MANY: what the candidate ticked (one date on its own is ticked for them). ALL: nothing to choose.
  const [picked, setPicked] = useState<string[]>(course.dates.length === 1 && dateMode !== "ALL" ? [course.dates[0]] : []);
  const preferredDate = picked[0] ?? "";
  const toggleDate = (d: string) => {
    setDateError("");
    if (dateMode === "MANY") setPicked(picked.includes(d) ? picked.filter((x) => x !== d) : [...picked, d]);
    else setPicked([d]);
  };
  const [dateError, setDateError] = useState("");
  const [payOption, setPayOption] = useState<PayOption>("FULL");
  const [codeInput, setCodeInput] = useState("");
  const [coupon, setCoupon] = useState<(NonNullable<CouponLike> & { code: string }) | null>(null);
  const [couponMsg, setCouponMsg] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [marketingOk, setMarketingOk] = useState(false);
  const [formError, setFormError] = useState("");

  const q = quote({ ...course, pricePence: course.pricePence + (hse ? trainingPence : 0) }, coupon, payOption);

  // A message disappears as soon as its box is changed
  const clearErrors = (keys: string[]) => {
    if (keys.some((k) => errors[k])) setErrors(Object.fromEntries(Object.entries(errors).filter(([k]) => !keys.includes(k))));
  };
  const set = (key: keyof typeof details) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setDetails({ ...details, [key]: e.target.value });
    clearErrors([key]);
  };
  const updateHse = (next: HseForm) => {
    clearErrors((Object.keys(next) as (keyof HseForm)[]).filter((k) => next[k] !== hseForm[k]));
    setHseForm(next);
  };

  async function submitDetails(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const res = await saveLead({ bookingId: bookingId || undefined, courseId: course.id, cardType, ...details, ...(hse ? { form: { ...hseForm, documents: hseForm.documents.map((d) => d.id) } } : {}) });
      if (res.ok && res.bookingId) {
        setBookingId(res.bookingId);
        setTrainingPence(res.trainingPence ?? 0);
        setStep(2);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        setErrors(res.errors ?? { form: "Something went wrong. Please try again." });
        // Take the candidate to the first box that needs fixing
        requestAnimationFrame(() => document.querySelector<HTMLElement>("[aria-invalid=true], .text-error")?.scrollIntoView({ behavior: "smooth", block: "center" }));
      }
    } catch {
      setErrors({ form: "Something went wrong. Please try again." });
    }
    setBusy(false);
  }

  // Checks the code with the server. Returns true when the code is valid.
  async function applyCoupon() {
    const code = codeInput.trim().toUpperCase();
    if (!code) {
      setCoupon(null);
      setCouponMsg("");
      return true;
    }
    setBusy(true);
    try {
      const res = await checkCoupon(code);
      setCoupon(res.ok && res.coupon ? res.coupon : null);
      setCouponMsg(res.message);
      return !!(res.ok && res.coupon);
    } catch {
      setCoupon(null);
      setCouponMsg("We could not check that code. Please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function pay(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    if (!hse && course.dates.length && dateMode !== "ALL" && !picked.some((d) => course.dates.includes(d))) {
      setDateError(dateMode === "MANY" ? "Please choose at least one course date." : "Please choose your course date.");
      document.getElementById("course-dates")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    // A code typed but not applied yet is checked first, and the new price shown before paying
    const typed = codeInput.trim().toUpperCase();
    if (typed !== (coupon?.code ?? "")) {
      const ok = await applyCoupon();
      if (typed) {
        // Valid: the new total and "Discount applied." show, and the candidate presses Pay again
        if (!ok) setFormError("That discount code is not valid. Remove it or try another code.");
        else document.getElementById("coupon")?.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
    }
    if (!accepted) {
      setFormError("Please tick the box to accept the terms.");
      return;
    }
    setBusy(true);
    try {
      const res = await startCheckout({
        bookingId,
        preferredDate,
        preferredDates: picked,
        payOption,
        couponCode: coupon?.code ?? "",
        acceptedTerms: accepted,
        marketingOk,
      });
      if (res.ok && res.url) {
        window.location.href = res.url;
        return;
      }
      setFormError(res.error ?? "Something went wrong. Please try again.");
    } catch {
      setFormError("Something went wrong. Please try again.");
    }
    setBusy(false);
  }

  const field = (key: keyof typeof details, label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div>
      <label htmlFor={key} className="label">{label}{hse ? <span className="text-error" aria-hidden="true"> *</span> : null}</label>
      <input
        id={key}
        className={`input ${hse && (key === "firstName" || key === "lastName") ? "uppercase placeholder:normal-case" : ""} ${errors[key] ? "border-error" : ""}`}
        value={details[key]}
        onChange={set(key)}
        aria-invalid={!!errors[key]}
        {...props}
      />
      {errors[key] ? <p className="mt-1 text-sm text-error">{errors[key]}</p> : null}
    </div>
  );

  const option = (value: PayOption, title: string, text: string) => (
    <label
      className={`flex cursor-pointer gap-3 rounded-xl border p-4 transition ${
        payOption === value ? "border-brand bg-brand/10" : "border-line bg-white"
      }`}
    >
      <input
        type="radio"
        name="payOption"
        className="mt-1 accent-[#0065bd]"
        checked={payOption === value}
        onChange={() => setPayOption(value)}
      />
      <span>
        <span className="block font-semibold text-navy">{title}</span>
        <span className="block text-sm text-ink/70">{text}</span>
      </span>
    </label>
  );

  return (
    <div className={hse ? "bg-white p-6 shadow-[0_1px_0_rgba(25,61,104,0.06),0_12px_40px_rgba(25,61,104,0.07)] sm:p-10" : "card sm:p-8"}>
      <div className="mb-6">
        <p className="text-sm font-semibold text-brand">Step {step} of 2</p>
        <h2 className="text-2xl font-semibold text-navy">{step === 1 ? heading ?? "Your details" : "Confirm and pay"}</h2>
        <div className="mt-3 h-1.5 bg-neutral">
          <div className="h-1.5 bg-teal transition-all" style={{ width: step === 1 ? "50%" : "100%" }} />
        </div>
      </div>

      {step === 1 ? (
        <form onSubmit={submitDetails} className="space-y-4" noValidate>
          {hse ? (
            <>
              <div className="space-y-2 text-[15px] leading-relaxed text-ink/75">
                <p>
                  Fill in the booking form <b className="text-navy">(IN CAPITAL LETTERS ONLY)</b> below to take your CITB Health, Safety and Environment Test. The CITB test
                  booking is <b className="text-navy">{gbp(course.pricePence)} (non-refundable)</b>, which includes the £23.50 CITB exam fee and the admin and booking fee.
                </p>
                <p className="font-medium text-navy">
                  For the initial two sessions, CITB HSE training incurs {gbp(course.trainingPence || 10000)} (non-refundable). Third training session: £50 (non-refundable).
                  Post third, free training and exams for candidates who attend Saturday training sessions. In the event that you reserve the exam slot but fail to attend the
                  training session, a fee of £50 will be incurred.
                </p>
                <p className="text-xs text-ink/55">Your answers are saved in capital letters. Required information is marked with a red star.</p>
              </div>
              <HseFields
                form={hseForm}
                setForm={updateHse}
                errors={errors}
                basics={
                  <>
                    {field("firstName", "First name or given name", { autoComplete: "given-name", placeholder: "e.g. John" })}
                    {field("lastName", "Last name or surname", { autoComplete: "family-name", placeholder: "e.g. James" })}
                    {field("phone", "Mobile number", { type: "tel", autoComplete: "tel", inputMode: "tel", placeholder: "07..." })}
                    {field("email", "Email address", { type: "email", autoComplete: "email", inputMode: "email", placeholder: "you@example.com" })}
                  </>
                }
              />
              <div className="border-t-2 border-navy pt-4 text-[15px]">
                <div className="flex justify-between text-ink/80"><span>HS&amp;E test booking</span><span>{gbp(course.pricePence)}</span></div>
                {hseForm.needTraining === "YES" && course.trainingPence ? (
                  <div className="mt-1.5 flex justify-between text-ink/80"><span>CITB HS&amp;E operative training</span><span>{gbp(course.trainingPence)}</span></div>
                ) : null}
                <div className="mt-3 flex justify-between border-t border-line pt-3 text-lg font-semibold text-navy">
                  <span>Total</span>
                  <span>{gbp(course.pricePence + (hseForm.needTraining === "YES" ? course.trainingPence ?? 0 : 0))}</span>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                {field("firstName", "First name", { autoComplete: "given-name", placeholder: "e.g. John" })}
                {field("lastName", "Last name", { autoComplete: "family-name", placeholder: "e.g. James" })}
              </div>
              {field("email", "Email address", { type: "email", autoComplete: "email", inputMode: "email", placeholder: "you@example.com" })}
              {field("phone", "Mobile number", { type: "tel", autoComplete: "tel", inputMode: "tel", placeholder: "07..." })}
            </>
          )}
          {errors.form ? <p className="rounded-xl bg-error/10 p-3 text-sm text-error">{errors.form}</p> : null}
          <button type="submit" className="btn w-full py-4 text-base" disabled={busy}>
            {busy ? "Saving..." : hse ? "Continue to payment" : "Continue"}
          </button>
          <p className="text-center text-xs text-ink/60">
            No account needed. We save these details so our team can help if you do not finish your booking.
          </p>
        </form>
      ) : (
        <form onSubmit={pay} className="space-y-6">
          {resume ? <p className="rounded-xl bg-brand/10 p-3 text-sm text-navy">Welcome back, {resume.firstName}. You are one step from finishing your booking.</p> : null}

          {hse && hseForm.appointmentDate ? (
            <div className="text-[15px]">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink/50">Your test</p>
              <p className="mt-1 font-medium text-navy">
                {dmy(hseForm.appointmentDate)}, {optLabel("appointmentTime", hseForm.appointmentTime).toLowerCase()}
                {hseForm.needTraining === "YES" ? `. Training on ${dmy(hseForm.trainingDate)}, 8am to 4pm` : ""}
              </p>
            </div>
          ) : null}

          {!hse && course.dates.length && dateMode === "ALL" ? (
            <div id="course-dates">
              <p className="label">{course.dates.length === 1 ? "Your course date" : "Your course dates"}</p>
              <ul className="divide-y divide-line border border-line bg-white">
                {course.dates.map((d) => (
                  <li key={d} className="px-4 py-3 font-semibold text-navy">{d}</li>
                ))}
              </ul>
              <p className="mt-2 text-sm text-ink/60">You attend all of these dates. There is nothing to choose.</p>
            </div>
          ) : null}

          {!hse && course.dates.length && dateMode !== "ALL" ? (
            <fieldset id="course-dates" className="space-y-3">
              <legend className="label">{dateMode === "MANY" ? "Choose your course dates (tick one or more)" : "Choose your course date"}</legend>
              {course.dates.map((d) => (
                <label
                  key={d}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition ${
                    picked.includes(d) ? "border-brand bg-brand/10" : dateError ? "border-error bg-white" : "border-line bg-white"
                  }`}
                >
                  <input
                    type={dateMode === "MANY" ? "checkbox" : "radio"}
                    name="preferredDate"
                    className="h-4 w-4 accent-[#0065bd]"
                    checked={picked.includes(d)}
                    onChange={() => toggleDate(d)}
                  />
                  <span className="font-semibold text-navy">{d}</span>
                </label>
              ))}
              {dateError ? <p className="text-sm font-semibold text-error">{dateError}</p> : null}
            </fieldset>
          ) : null}

          {q.canPartial || payOption === "PARTIAL" ? (
            <fieldset className="space-y-3">
              <legend className="label">How would you like to pay?</legend>
              {option("FULL", `Pay in full: ${gbp(q.total)}`, "Nothing more to pay later.")}
              {option(
                "PARTIAL",
                `Pay a deposit: ${gbp(course.depositPence)}`,
                `Secure your place today and pay the remaining ${gbp(Math.max(0, q.total - course.depositPence))} later.`
              )}
            </fieldset>
          ) : null}

          <div>
            <label htmlFor="coupon" className="label">Discount code (optional)</label>
            <div className="flex gap-2">
              <input
                id="coupon"
                className="input uppercase"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                onKeyDown={(e) => {
                  // Enter applies the code instead of sending the payment form
                  if (e.key === "Enter") {
                    e.preventDefault();
                    applyCoupon();
                  }
                }}
                placeholder="Enter code"
              />
              <button type="button" className="btn-outline shrink-0" onClick={applyCoupon} disabled={busy}>Apply</button>
            </div>
            {couponMsg ? <p className={`mt-1 text-sm ${coupon ? "text-navy" : "text-error"}`}>{couponMsg}</p> : null}
          </div>

          <div className="border-t-2 border-navy pt-4 text-[15px]">
            {hse && trainingPence ? (
              <>
                <div className="flex justify-between"><span>{course.title}</span><span>{gbp(course.pricePence)}</span></div>
                <div className="mt-1 flex justify-between"><span>CITB HS&amp;E operative training</span><span>{gbp(trainingPence)}</span></div>
              </>
            ) : (
              <div className="flex justify-between"><span>{course.title}</span><span>{gbp(q.subtotal)}</span></div>
            )}
            {q.discount > 0 ? (
              <div className="mt-1 flex justify-between font-semibold text-error"><span>Discount ({coupon?.code})</span><span>minus {gbp(q.discount)}</span></div>
            ) : null}
            <div className="mt-3 flex justify-between border-t border-line pt-3 font-semibold text-navy"><span>Total</span><span>{gbp(q.total)}</span></div>
            {q.partial ? (
              <div className="mt-1 flex justify-between text-ink/70"><span>To pay later</span><span>{gbp(q.balanceLater)}</span></div>
            ) : null}
            <div className="mt-2 flex justify-between text-lg font-semibold text-brand"><span>Pay today</span><span>{gbp(q.dueNow)}</span></div>
          </div>

          <div className="space-y-3 text-sm">
            <label className="flex gap-3">
              <input type="checkbox" className="mt-1 h-4 w-4 accent-[#0065bd]" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
              <span>
                I have read and accept the{" "}
                {policies.length
                  ? policies.map((p, i) => (
                      <span key={p.slug}>
                        {i > 0 ? (i === policies.length - 1 ? " and " : ", ") : ""}
                        <a href={`/policies/${p.slug}`} target="_blank" rel="noreferrer" className="font-semibold text-brand underline">{p.title}</a>
                      </span>
                    ))
                  : "terms and conditions"}
                .
              </span>
            </label>
            {hse ? null : <label className="flex gap-3">
              <input type="checkbox" className="mt-1 h-4 w-4 accent-[#0065bd]" checked={marketingOk} onChange={(e) => setMarketingOk(e.target.checked)} />
              <span>Email me about related courses and offers (optional).</span>
            </label>}
          </div>

          {formError ? <p className="rounded-xl bg-error/10 p-3 text-sm text-error">{formError}</p> : null}

          <button type="submit" className="btn w-full py-4 text-base" disabled={busy}>
            {busy ? "Please wait..." : q.dueNow > 0 ? `Pay ${gbp(q.dueNow)} securely` : "Confirm booking"}
          </button>
          {!resume ? (
            <button type="button" className="w-full text-center text-sm text-ink/60 underline" onClick={() => setStep(1)}>
              Back to my details
            </button>
          ) : null}
        </form>
      )}
    </div>
  );
}
