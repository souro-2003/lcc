"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { submitSsp } from "@/lib/actions/ssp";
import {
  certKindFor,
  COUNTRIES,
  DATA_USE_TEXT,
  DECLARATION_TEXT,
  ENGLISH,
  GB_LOCATION,
  ID_TYPES,
  isRefresher,
  READINESS,
  SSP_COURSES,
  UPLOAD_RULES,
  YES_NO,
  YES_NO_NA,
} from "@/lib/ssp";

// CITB Site Safety Plus course pre-registration, in four steps.
// Answers and uploads stay while moving between steps. Each step is checked before Next, and the API
// checks everything again on Submit. Questions that are hidden never block progress and are not sent.

type Upload = { kind: string; status: "uploading" | "done" | "error"; progress: number; filename: string; size: number; id?: string; error?: string };

const STEPS = ["Candidate and Course Details", "Identity and Experience", "Course Readiness and Support", "English Initial Assessment and Declaration"];

const EMPTY = {
  courseTitle: "",
  deliveryMethod: "",
  firstName: "",
  middleName: "",
  lastName: "",
  dateOfBirth: "",
  email: "",
  phone: "",
  address1: "",
  address2: "",
  city: "",
  county: "",
  postcode: "",
  country: "",
  publication: "ELECTRONIC",
  niNumber: "",
  cscsNumber: "",
  idType: "",
  jobTitle: "",
  supervisoryExperience: "",
  yearsExperience: "",
  responsibilities: "",
  previousCertificate: "",
  readiness: ["", "", "", "", "", ""],
  gbLocation: "",
  outsideCountry: "",
  sponsor: "",
  gbIntention: false,
  adjustments: "",
  adjustmentDetails: "",
  english: ["", "", "", "", ""],
  declaration: false,
};
type Form = typeof EMPTY;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UK_POSTCODE = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i;
const todayUk = () => new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" });

// Error messages for one step, for the questions that apply now
function check(step: number, f: Form, uploads: Upload[]) {
  const e: Record<string, string> = {};
  const has = (kind: string) => uploads.some((u) => u.kind === kind && u.status === "done");
  const busy = (kind: string) => uploads.some((u) => u.kind === kind && u.status === "uploading");
  if (step === 1) {
    if (!f.courseTitle) e.courseTitle = "Please choose your course";
    const cert = certKindFor(f.courseTitle);
    if (cert && busy(cert)) e.certificate = "Please wait for the upload to finish";
    else if (cert && !has(cert)) e.certificate = `Please upload your existing ${cert === "SSSTS_CERT" ? "SSSTS" : "SMSTS"} certificate`;
    if (!f.deliveryMethod) e.deliveryMethod = "Please choose classroom or remote";
    if (!f.firstName.trim()) e.firstName = "Please enter your first name";
    if (!f.lastName.trim()) e.lastName = "Please enter your last name";
    const real = /^\d{4}-\d{2}-\d{2}$/.test(f.dateOfBirth) && new Date(`${f.dateOfBirth}T12:00:00Z`).toISOString().slice(0, 10) === f.dateOfBirth;
    if (!real) e.dateOfBirth = "Please enter a real date of birth";
    else if (f.dateOfBirth > todayUk()) e.dateOfBirth = "Your date of birth cannot be in the future";
    else if (Number(f.dateOfBirth.slice(0, 4)) < 1900) e.dateOfBirth = "Please check your date of birth";
    if (!EMAIL.test(f.email.trim())) e.email = "Please enter a valid email address";
    if (f.phone.replace(/\D/g, "").length < 7) e.phone = "Please enter your mobile phone number";
    if (!f.address1.trim()) e.address1 = "Please enter your street address";
    if (!f.city.trim()) e.city = "Please enter your city";
    if (!f.postcode.trim()) e.postcode = "Please enter your postcode";
    else if (f.country === "United Kingdom" && !UK_POSTCODE.test(f.postcode.trim())) e.postcode = "Please enter a valid UK postcode";
    if (!f.country) e.country = "Please choose your country";
    if (!f.publication) e.publication = "Please choose how you want your certificate";
  }
  if (step === 2) {
    if (!f.niNumber.trim()) e.niNumber = "Please enter your National Insurance Number";
    if (!f.cscsNumber.trim()) e.cscsNumber = "Please enter your CSCS Registration Number";
    if (!f.idType) e.idType = "Please choose your ID type";
    if (busy("ID")) e.idDocument = "Please wait for the upload to finish";
    else if (!has("ID")) e.idDocument = "Please upload an image or PDF of your photographic ID";
    if (!f.jobTitle.trim()) e.jobTitle = "Please enter your current job title";
    if (!f.supervisoryExperience) e.supervisoryExperience = "Please choose yes or no";
    if (f.yearsExperience && !/^\d{1,2}$/.test(f.yearsExperience)) e.yearsExperience = "Please enter a number of years";
    if (!f.responsibilities.trim()) e.responsibilities = "Please describe three responsibilities";
  }
  if (step === 3) {
    f.readiness.forEach((r, i) => {
      if (!r) e[`readiness${i + 1}`] = "Please choose an answer";
    });
    if (!f.gbLocation) e.gbLocation = "Please choose an answer";
    else if (f.gbLocation === "NO" && !f.gbIntention) e.gbIntention = "Please tick to confirm";
    if (!f.adjustments) e.adjustments = "Please choose yes or no";
  }
  if (step === 4) {
    f.english.forEach((a, i) => {
      if (!a.trim()) e[`e${i + 1}`] = ENGLISH[i].options.length ? "Please choose an answer" : "Please write your answer";
    });
    if (!f.declaration) e.declaration = "Please confirm the declaration before submitting your registration.";
  }
  return e;
}

// Where to send the candidate for each error in the summary
const FIELD_ID: Record<string, string> = { certificate: "upload-cert", idDocument: "upload-ID" };
const fieldId = (k: string) => FIELD_ID[k] ?? `ssp-${k}`;

const kb = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

function Label({ htmlFor, children, required, optional }: { htmlFor?: string; children: React.ReactNode; required?: boolean; optional?: boolean }) {
  const inner = (
    <>
      {children}
      {required ? <span className="ml-1 text-error" aria-hidden="true">*</span> : null}
      {optional ? <span className="ml-1.5 text-xs font-normal text-ink/50">(optional)</span> : null}
    </>
  );
  return htmlFor ? <label htmlFor={htmlFor} className="label">{inner}</label> : <span className="label">{inner}</span>;
}

function Err({ msg, id }: { msg?: string; id: string }) {
  return msg ? <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-error">{msg}</p> : null;
}

// Plain radio options in a row, keyboard friendly
function Choices({ name, value, options, onChange, error, columns }: { name: string; value: string; options: [string, string][]; onChange: (v: string) => void; error?: string; columns?: boolean }) {
  return (
    <div id={`ssp-${name}`} role="radiogroup" tabIndex={-1} aria-invalid={!!error} className={columns ? "grid gap-2 sm:grid-cols-3" : "flex flex-wrap gap-2"}>
      {options.map(([v, l]) => (
        <label
          key={v}
          className={`flex cursor-pointer items-center gap-2.5 border px-4 py-2.5 text-[15px] transition ${
            value === v ? "border-brand bg-brand/[0.07] font-medium text-navy" : error ? "border-error/60 bg-white" : "border-line bg-white hover:border-brand/50"
          }`}
        >
          <input type="radio" name={name} value={v} checked={value === v} onChange={() => onChange(v)} className="h-4 w-4 shrink-0 accent-[#0065bd]" />
          {l}
        </label>
      ))}
    </div>
  );
}

export default function SspForm() {
  const [step, setStep] = useState(1);
  const [f, setF] = useState<Form>(EMPTY);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [key] = useState(() => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`));
  const summary = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setF((old) => ({ ...old, [k]: v }));
    if (errors[k as string]) setErrors((old) => Object.fromEntries(Object.entries(old).filter(([x]) => x !== k)));
  };
  const clearErr = (k: string) => errors[k] && setErrors((old) => Object.fromEntries(Object.entries(old).filter(([x]) => x !== k)));

  const cert = certKindFor(f.courseTitle);
  const refresher = isRefresher(f.courseTitle);

  // Leaving the page with unsent answers asks first
  useEffect(() => {
    const dirty = !done && (f.firstName || f.courseTitle || uploads.length);
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [done, f.firstName, f.courseTitle, uploads.length]);

  function showErrors(e: Record<string, string>) {
    setErrors(e);
    // The summary is read out and shown first; then the first box with a mistake gets focus
    requestAnimationFrame(() => {
      summary.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      summary.current?.focus({ preventScroll: true });
    });
  }

  function goTo(n: number) {
    setStep(n);
    setErrors({});
    requestAnimationFrame(() => top.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function next() {
    const e = check(step, f, uploads);
    if (Object.keys(e).length) return showErrors(e);
    goTo(step + 1);
  }

  // One file at a time, sent with a progress bar. Choosing again replaces the earlier file.
  function upload(kind: string, file: File) {
    const rule = UPLOAD_RULES[kind];
    const ext = (file.name.split(".").pop() ?? "").toLowerCase();
    const okExt = ["jpg", "jpeg", "png", "pdf"].includes(ext);
    const base: Upload = { kind, status: "uploading", progress: 0, filename: file.name, size: file.size };
    if (!okExt) return setUploads((u) => [...u.filter((x) => x.kind !== kind), { ...base, status: "error", error: "Please choose a JPG, JPEG, PNG or PDF file" }]);
    if (file.size > rule.max) return setUploads((u) => [...u.filter((x) => x.kind !== kind), { ...base, status: "error", error: `The file is too large. ${rule.limit}` }]);
    setUploads((u) => [...u.filter((x) => x.kind !== kind), base]);
    clearErr(kind === "ID" ? "idDocument" : "certificate");

    const body = new FormData();
    body.append("kind", kind);
    body.append("file", file);
    const xhr = new XMLHttpRequest();
    const update = (patch: Partial<Upload>) => setUploads((u) => u.map((x) => (x.kind === kind && x.filename === file.name ? { ...x, ...patch } : x)));
    xhr.upload.onprogress = (ev) => ev.lengthComputable && update({ progress: Math.round((ev.loaded / ev.total) * 100) });
    xhr.onload = () => {
      let res: { ok?: boolean; doc?: { id: string }; error?: string } = {};
      try {
        res = JSON.parse(xhr.responseText);
      } catch {
        // handled below
      }
      if (xhr.status === 200 && res.ok && res.doc) update({ status: "done", progress: 100, id: res.doc.id });
      else update({ status: "error", error: res.error ?? "The upload failed. Please try again." });
    };
    xhr.onerror = () => update({ status: "error", error: "The upload failed. Please check your connection and try again." });
    xhr.open("POST", "/api/ssp-upload");
    xhr.send(body);
  }

  async function submit() {
    if (sending) return;
    // Every step is checked again, in case something changed
    for (let s = 1; s <= 4; s++) {
      const e = check(s, f, uploads);
      if (Object.keys(e).length) {
        if (s !== step) setStep(s);
        return showErrors(e);
      }
    }
    setSending(true);
    const docs = uploads.filter((u) => u.status === "done" && (u.kind === "ID" || u.kind === cert)).map((u) => u.id!);
    const res = await submitSsp({
      submissionKey: key,
      courseTitle: f.courseTitle,
      deliveryMethod: f.deliveryMethod,
      firstName: f.firstName,
      middleName: f.middleName,
      lastName: f.lastName,
      dateOfBirth: f.dateOfBirth,
      email: f.email,
      phone: f.phone,
      address1: f.address1,
      address2: f.address2,
      city: f.city,
      county: f.county,
      postcode: f.postcode,
      country: f.country,
      publication: f.publication,
      documents: docs,
      declaration: f.declaration,
      answers: {
        niNumber: f.niNumber,
        cscsNumber: f.cscsNumber,
        idType: f.idType,
        jobTitle: f.jobTitle,
        supervisoryExperience: f.supervisoryExperience,
        yearsExperience: f.yearsExperience,
        responsibilities: f.responsibilities,
        previousCertificate: refresher ? f.previousCertificate : "",
        readiness: f.readiness,
        gbLocation: f.gbLocation,
        outsideCountry: f.gbLocation === "NO" ? f.outsideCountry : "",
        sponsor: f.gbLocation === "NO" ? f.sponsor : "",
        gbIntention: f.gbLocation === "NO" && f.gbIntention,
        adjustments: f.adjustments,
        adjustmentDetails: f.adjustments === "YES" ? f.adjustmentDetails : "",
        english: f.english,
      },
    });
    setSending(false);
    if (res.ok && res.ref) {
      setDone(res.ref);
      requestAnimationFrame(() => top.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
      return;
    }
    if (res.step && res.step !== step) setStep(res.step);
    showErrors(res.errors ?? { form: "Sorry, something went wrong. Please try again." });
  }

  const errorList = useMemo(() => Object.entries(errors), [errors]);
  const aria = (k: string) => (errors[k] ? { "aria-invalid": true, "aria-describedby": `ssp-${k}-error` } : {});
  const input = (k: keyof Form, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <input
      id={`ssp-${k}`}
      className={`input ${errors[k] ? "border-error" : ""}`}
      value={String(f[k] ?? "")}
      onChange={(e) => set(k, e.target.value as never)}
      {...aria(k)}
      {...props}
    />
  );
  const area = (k: keyof Form, rows = 4) => (
    <textarea id={`ssp-${k}`} rows={rows} className={`input min-h-[110px] ${errors[k] ? "border-error" : ""}`} value={String(f[k] ?? "")} onChange={(e) => set(k, e.target.value as never)} {...aria(k)} />
  );

  // Upload box: choose, see progress and file name, replace or remove
  const uploadBox = (kind: string, idSuffix: string, errKey: string) => {
    const u = uploads.find((x) => x.kind === kind);
    const rule = UPLOAD_RULES[kind];
    return (
      <div id={`upload-${idSuffix}`} tabIndex={-1}>
        <Label required>{rule.label}</Label>
        <p className="-mt-1 mb-2 text-sm text-ink/60">{rule.limit}</p>
        {u && u.status !== "error" ? (
          <div className="flex items-center gap-4 border border-line bg-white p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-brand/10 text-xs font-bold uppercase text-brand">
              {(u.filename.split(".").pop() ?? "").slice(0, 4)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-navy">{u.filename}</p>
              {u.status === "uploading" ? (
                <div className="mt-2 h-1.5 w-full bg-line" role="progressbar" aria-valuenow={u.progress} aria-valuemin={0} aria-valuemax={100} aria-label="Upload progress">
                  <div className="h-full bg-brand transition-all" style={{ width: `${u.progress}%` }} />
                </div>
              ) : (
                <p className="text-sm">
                  <span className="font-semibold text-[#2f7d5b]">Uploaded</span> <span className="text-ink/60">{kb(u.size)}</span>
                </p>
              )}
            </div>
            {u.status === "done" ? (
              <div className="flex shrink-0 gap-2">
                <label className="btn-outline btn-sm cursor-pointer">
                  Replace
                  <input type="file" accept=".jpg,.jpeg,.png,.pdf" className="sr-only" onChange={(e) => e.target.files?.[0] && upload(kind, e.target.files[0])} />
                </label>
                <button type="button" className="btn-outline btn-sm text-error" onClick={() => setUploads((all) => all.filter((x) => x.kind !== kind))}>
                  Remove
                </button>
              </div>
            ) : null}
          </div>
        ) : (
          <label
            className={`flex cursor-pointer flex-col items-center justify-center gap-1 border-2 border-dashed px-4 py-7 text-center transition hover:border-brand hover:bg-brand/[0.04] ${
              errors[errKey] || u?.status === "error" ? "border-error/60 bg-error/[0.03]" : "border-line bg-white"
            }`}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const file = e.dataTransfer.files?.[0];
              if (file) upload(kind, file);
            }}
          >
            <svg viewBox="0 0 24 24" className="h-7 w-7 text-brand" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="font-semibold text-navy">Choose a file</span>
            <span className="text-sm text-ink/60">or drag it here</span>
            <input type="file" accept=".jpg,.jpeg,.png,.pdf" className="sr-only" onChange={(e) => e.target.files?.[0] && upload(kind, e.target.files[0])} />
          </label>
        )}
        {u?.status === "error" ? <p className="mt-1.5 text-sm font-medium text-error">{u.error}</p> : null}
        <Err msg={errors[errKey]} id={`ssp-${errKey}`} />
      </div>
    );
  };

  if (done) {
    return (
      <div ref={top} className="scroll-mt-40 border border-line bg-white px-6 py-12 text-center sm:px-12" role="status">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#2f7d5b]/10 text-[#2f7d5b]">
          <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
            <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <h2 className="mt-5 text-3xl font-semibold text-navy">Thank You!</h2>
        <p className="mt-2 text-lg text-ink/80">Your submission has been received.</p>
        <p className="mx-auto mt-6 inline-block border border-brand/30 bg-brand/[0.05] px-6 py-3 text-ink/80">
          Your reference: <b className="text-lg tracking-wide text-navy">{done}</b>
        </p>
        <p className="mx-auto mt-6 max-w-xl text-ink/70">
          Learning Connect will review your registration and contact you. Your place and delivery arrangements are confirmed only after confirmation from
          Learning Connect. Please keep your reference for your records.
        </p>
      </div>
    );
  }

  return (
    <div ref={top} className="scroll-mt-40">
      {/* Progress */}
      <div className="mb-6">
        <div className="flex items-center justify-between text-sm">
          <p className="font-semibold text-brand">Step {step} of 4</p>
          <p className="hidden text-ink/60 sm:block">{STEPS[step - 1]}</p>
        </div>
        <ol className="mt-3 grid grid-cols-4 gap-2" aria-label="Form steps">
          {STEPS.map((s, i) => (
            <li key={s} aria-current={i + 1 === step ? "step" : undefined}>
              <span className={`block h-1.5 ${i + 1 <= step ? "bg-brand" : "bg-line"}`} />
              <span className={`mt-2 hidden text-xs leading-snug md:block ${i + 1 === step ? "font-semibold text-navy" : "text-ink/55"}`}>{s}</span>
            </li>
          ))}
        </ol>
      </div>

      <form
        noValidate
        className="border border-line bg-white"
        onSubmit={(e) => {
          e.preventDefault();
          if (step < 4) next();
          else submit();
        }}
      >
        <div className="border-b border-line px-6 py-5 sm:px-8">
          <h2 className="text-xl font-semibold text-navy">{STEPS[step - 1]}</h2>
          <p className="mt-1 text-sm text-ink/60">
            Required information is marked with a red star <span className="text-error">*</span>
          </p>
        </div>

        <div className="space-y-6 px-6 py-6 sm:px-8 sm:py-7">
          {errorList.length ? (
            <div ref={summary} tabIndex={-1} role="alert" className="scroll-mt-44 border-l-4 border-error bg-error/[0.06] p-4 outline-none">
              <p className="font-semibold text-error">
                {errorList.length === 1 ? "There is 1 problem on this step" : `There are ${errorList.length} problems on this step`}
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                {errorList.map(([k, msg]) =>
                  k === "form" ? (
                    <li key={k}>{msg}</li>
                  ) : (
                    <li key={k}>
                      <a
                        href={`#${fieldId(k)}`}
                        className="text-error underline"
                        onClick={(ev) => {
                          ev.preventDefault();
                          const el = document.getElementById(fieldId(k));
                          el?.scrollIntoView({ behavior: "smooth", block: "center" });
                          (el?.querySelector("input,select,textarea") as HTMLElement | null)?.focus({ preventScroll: true }) ?? el?.focus({ preventScroll: true });
                        }}
                      >
                        {msg}
                      </a>
                    </li>
                  )
                )}
              </ul>
            </div>
          ) : null}

          {step === 1 ? (
            <>
              <div>
                <Label htmlFor="ssp-courseTitle" required>Course</Label>
                <select
                  id="ssp-courseTitle"
                  className={`input ${errors.courseTitle ? "border-error" : ""}`}
                  value={f.courseTitle}
                  onChange={(e) => {
                    set("courseTitle", e.target.value);
                    clearErr("certificate");
                  }}
                  {...aria("courseTitle")}
                >
                  <option value="">Please Select</option>
                  {SSP_COURSES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <Err msg={errors.courseTitle} id="ssp-courseTitle" />
              </div>

              {cert ? uploadBox(cert, "cert", "certificate") : null}

              <div>
                <Label required>Delivery method</Label>
                <Choices name="deliveryMethod" value={f.deliveryMethod} options={[["CLASSROOM", "Classroom"], ["REMOTE", "Remote"]]} onChange={(v) => set("deliveryMethod", v)} error={errors.deliveryMethod} />
                <Err msg={errors.deliveryMethod} id="ssp-deliveryMethod" />
              </div>

              <div className="grid gap-5 sm:grid-cols-3">
                <div>
                  <Label htmlFor="ssp-firstName" required>First name</Label>
                  {input("firstName", { autoComplete: "given-name" })}
                  <Err msg={errors.firstName} id="ssp-firstName" />
                </div>
                <div>
                  <Label htmlFor="ssp-middleName" optional>Middle name</Label>
                  {input("middleName", { autoComplete: "additional-name" })}
                </div>
                <div>
                  <Label htmlFor="ssp-lastName" required>Last name</Label>
                  {input("lastName", { autoComplete: "family-name" })}
                  <Err msg={errors.lastName} id="ssp-lastName" />
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <Label htmlFor="ssp-dateOfBirth" required>Date of birth</Label>
                  {input("dateOfBirth", { type: "date", max: todayUk(), autoComplete: "bday" })}
                  <p className="mt-1 text-xs text-ink/55">Day, month, year (DD-MM-YYYY)</p>
                  <Err msg={errors.dateOfBirth} id="ssp-dateOfBirth" />
                </div>
                <div>
                  <Label htmlFor="ssp-email" required>Individual email address</Label>
                  {input("email", { type: "email", autoComplete: "email", placeholder: "example@example.com" })}
                  <Err msg={errors.email} id="ssp-email" />
                </div>
              </div>

              <div>
                <Label htmlFor="ssp-phone" required>Mobile phone number (including country code if outside UK)</Label>
                {input("phone", { type: "tel", autoComplete: "tel", inputMode: "tel" })}
                <Err msg={errors.phone} id="ssp-phone" />
              </div>

              <div className="space-y-4 border-t border-line pt-6">
                <p className="font-semibold text-navy">
                  Address <span className="text-error" aria-hidden="true">*</span>
                </p>
                <div>
                  <Label htmlFor="ssp-address1" required>Street Address</Label>
                  {input("address1", { autoComplete: "address-line1" })}
                  <Err msg={errors.address1} id="ssp-address1" />
                </div>
                <div>
                  <Label htmlFor="ssp-address2" optional>Street Address Line 2</Label>
                  {input("address2", { autoComplete: "address-line2" })}
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="ssp-city" required>City</Label>
                    {input("city", { autoComplete: "address-level2" })}
                    <Err msg={errors.city} id="ssp-city" />
                  </div>
                  <div>
                    <Label htmlFor="ssp-county" optional>County</Label>
                    {input("county", { autoComplete: "address-level1" })}
                  </div>
                  <div>
                    <Label htmlFor="ssp-postcode" required>Postcode</Label>
                    {input("postcode", { autoComplete: "postal-code" })}
                    <Err msg={errors.postcode} id="ssp-postcode" />
                  </div>
                  <div>
                    <Label htmlFor="ssp-country" required>Country</Label>
                    <select id="ssp-country" className={`input ${errors.country ? "border-error" : ""}`} value={f.country} onChange={(e) => set("country", e.target.value)} {...aria("country")}>
                      <option value="">Please Select</option>
                      {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <Err msg={errors.country} id="ssp-country" />
                  </div>
                </div>
              </div>

              <div className="border-t border-line pt-6">
                <Label required>Publication preference</Label>
                <Choices name="publication" value={f.publication} options={[["ELECTRONIC", "Electronic (default)"], ["PHYSICAL", "Physical copy"]]} onChange={(v) => set("publication", v)} error={errors.publication} />
                <Err msg={errors.publication} id="ssp-publication" />
              </div>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <Label htmlFor="ssp-niNumber" required>National Insurance Number</Label>
                  {input("niNumber", { autoComplete: "off", placeholder: "e.g. QQ123456C" })}
                  <Err msg={errors.niNumber} id="ssp-niNumber" />
                </div>
                <div>
                  <Label htmlFor="ssp-cscsNumber" required>CSCS Registration Number</Label>
                  {input("cscsNumber", { autoComplete: "off", inputMode: "text" })}
                  <Err msg={errors.cscsNumber} id="ssp-cscsNumber" />
                </div>
              </div>

              <div>
                <Label required>ID type</Label>
                <Choices name="idType" value={f.idType} options={ID_TYPES} onChange={(v) => set("idType", v)} error={errors.idType} columns />
                <Err msg={errors.idType} id="ssp-idType" />
              </div>

              <div>
                <p className="mb-3 border-l-4 border-brand bg-brand/[0.05] px-4 py-3 text-sm text-navy">
                  Please upload one clear image or PDF of your photographic ID. You must also show your original photographic ID before the course.
                </p>
                {uploadBox("ID", "ID", "idDocument")}
              </div>

              <div className="space-y-5 border-t border-line pt-6">
                <div>
                  <Label htmlFor="ssp-jobTitle" required>Current job title</Label>
                  {input("jobTitle")}
                  <Err msg={errors.jobTitle} id="ssp-jobTitle" />
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <Label required>Supervisory or management experience</Label>
                    <Choices name="supervisoryExperience" value={f.supervisoryExperience} options={YES_NO} onChange={(v) => set("supervisoryExperience", v)} error={errors.supervisoryExperience} />
                    <Err msg={errors.supervisoryExperience} id="ssp-supervisoryExperience" />
                  </div>
                  <div>
                    <Label htmlFor="ssp-yearsExperience" optional>Years of experience</Label>
                    {input("yearsExperience", { type: "number", min: 0, max: 60, inputMode: "numeric" })}
                    <Err msg={errors.yearsExperience} id="ssp-yearsExperience" />
                  </div>
                </div>
                <div>
                  <Label htmlFor="ssp-responsibilities" required>Describe three supervisory or management responsibilities in your current or planned role.</Label>
                  {area("responsibilities")}
                  <Err msg={errors.responsibilities} id="ssp-responsibilities" />
                </div>
                {refresher ? (
                  <div>
                    <Label htmlFor="ssp-previousCertificate" optional>Previous certificate details (course title, certificate number and expiry date)</Label>
                    {area("previousCertificate", 3)}
                  </div>
                ) : null}
              </div>
            </>
          ) : null}

          {step === 3 ? (
            <>
              <div className="space-y-5">
                {READINESS.map((q, i) => (
                  <div key={q} className={i ? "border-t border-line pt-5" : ""}>
                    <Label required>{`${i + 1}. ${q}`}</Label>
                    <Choices
                      name={`readiness${i + 1}`}
                      value={f.readiness[i]}
                      options={YES_NO_NA}
                      onChange={(v) => {
                        setF((old) => ({ ...old, readiness: old.readiness.map((x, j) => (j === i ? v : x)) }));
                        clearErr(`readiness${i + 1}`);
                      }}
                      error={errors[`readiness${i + 1}`]}
                    />
                    <Err msg={errors[`readiness${i + 1}`]} id={`ssp-readiness${i + 1}`} />
                  </div>
                ))}
              </div>

              <div className="border-t border-line pt-6">
                <Label required>For remote training, will you be physically located in Great Britain (England, Scotland or Wales)?</Label>
                <Choices name="gbLocation" value={f.gbLocation} options={GB_LOCATION} onChange={(v) => set("gbLocation", v)} error={errors.gbLocation} />
                <Err msg={errors.gbLocation} id="ssp-gbLocation" />
                {f.gbLocation === "NO" ? (
                  <div className="mt-5 space-y-5 border-l-2 border-brand/40 pl-5">
                    <div>
                      <Label htmlFor="ssp-outsideCountry" optional>If not attending from Great Britain, what country will you be in?</Label>
                      {input("outsideCountry")}
                    </div>
                    <div>
                      <Label htmlFor="ssp-sponsor" optional>If not attending from Great Britain, please state your GB construction employer or sponsor.</Label>
                      {input("sponsor")}
                    </div>
                    <div id="ssp-gbIntention" tabIndex={-1}>
                      <Label required>Declaration of intention to work within the Great Britain construction industry</Label>
                      <label className="flex cursor-pointer items-start gap-3 text-[15px]">
                        <input type="checkbox" className="mt-1 h-[18px] w-[18px] shrink-0 accent-[#0065bd]" checked={f.gbIntention} onChange={(e) => set("gbIntention", e.target.checked)} />
                        I intend to work within the Great Britain construction industry.
                      </label>
                      <Err msg={errors.gbIntention} id="ssp-gbIntention" />
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="border-t border-line pt-6">
                <Label required>Do you require any reasonable adjustments?</Label>
                <Choices name="adjustments" value={f.adjustments} options={YES_NO} onChange={(v) => set("adjustments", v)} error={errors.adjustments} />
                <Err msg={errors.adjustments} id="ssp-adjustments" />
                {f.adjustments === "YES" ? (
                  <div className="mt-5">
                    <Label htmlFor="ssp-adjustmentDetails" optional>Please provide details of any reasonable adjustments requested.</Label>
                    {area("adjustmentDetails", 3)}
                    <p className="mt-1 text-xs text-ink/55">Please do not include detailed medical records.</p>
                  </div>
                ) : null}
              </div>
            </>
          ) : null}

          {step === 4 ? (
            <>
              <p className="border-l-4 border-brand bg-brand/[0.05] px-4 py-3 text-sm text-navy">
                The centre reviews your responses and checks speaking and listening separately. This is not an automatic admission decision.
              </p>
              {ENGLISH.map((e, i) => (
                <div key={e.q} className={i ? "border-t border-line pt-5" : ""}>
                  <Label htmlFor={e.options.length ? undefined : `ssp-e${i + 1}`} required>{`Q${i + 1}. ${e.q}`}</Label>
                  {e.options.length ? (
                    <Choices
                      name={`e${i + 1}`}
                      value={f.english[i]}
                      options={e.options.map((o) => [o, o])}
                      onChange={(v) => {
                        setF((old) => ({ ...old, english: old.english.map((x, j) => (j === i ? v : x)) }));
                        clearErr(`e${i + 1}`);
                      }}
                      error={errors[`e${i + 1}`]}
                    />
                  ) : (
                    <textarea
                      id={`ssp-e${i + 1}`}
                      rows={3}
                      className={`input min-h-[100px] ${errors[`e${i + 1}`] ? "border-error" : ""}`}
                      value={f.english[i]}
                      onChange={(ev) => {
                        const v = ev.target.value;
                        setF((old) => ({ ...old, english: old.english.map((x, j) => (j === i ? v : x)) }));
                        clearErr(`e${i + 1}`);
                      }}
                    />
                  )}
                  <Err msg={errors[`e${i + 1}`]} id={`ssp-e${i + 1}`} />
                </div>
              ))}

              <div id="ssp-declaration" tabIndex={-1} className="border-t border-line pt-6">
                <Label required>Declaration</Label>
                <label className={`flex cursor-pointer items-start gap-3 border p-4 text-[15px] leading-relaxed ${errors.declaration ? "border-error/60 bg-error/[0.03]" : f.declaration ? "border-brand bg-brand/[0.05]" : "border-line"}`}>
                  <input type="checkbox" className="mt-1 h-[18px] w-[18px] shrink-0 accent-[#0065bd]" checked={f.declaration} onChange={(e) => set("declaration", e.target.checked)} {...aria("declaration")} />
                  <span className="text-ink/85">{DECLARATION_TEXT}</span>
                </label>
                <Err msg={errors.declaration} id="ssp-declaration" />
                <p className="mt-3 text-xs leading-relaxed text-ink/55">{DATA_USE_TEXT}</p>
              </div>
            </>
          ) : null}
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-line bg-[#f8fafc] px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          {step > 1 ? (
            <button type="button" className="btn-outline" onClick={() => goTo(step - 1)} disabled={sending}>
              Back
            </button>
          ) : (
            <span />
          )}
          <button type="submit" className="btn min-w-[200px]" disabled={sending}>
            {step < 4 ? "Next" : sending ? "Submitting..." : "Submit Registration"}
          </button>
        </div>
      </form>
    </div>
  );
}
