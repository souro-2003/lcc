import Link from "next/link";
import { notFound } from "next/navigation";
import { admin } from "@/lib/api";
import type { Course } from "@/lib/types";
import { pounds } from "@/lib/pricing";
import { deleteCourse, saveCourse } from "@/lib/actions/admin";
import ImageField from "@/components/ImageField";
import SeoFields from "@/components/SeoFields";
import { courseDescription, courseTitle } from "@/lib/seo";
import { SITE_URL } from "@/lib/settings";
import DatesField from "@/components/DatesField";
import DetailsField from "@/components/DetailsField";

export default async function CourseEdit({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;
  const c = id === "new" ? null : await admin<Course | null>(`/admin/courses/${encodeURIComponent(id)}`);
  if (id !== "new" && !c) notFound();

  return (
    <div className="space-y-5">
      <Link href="/admin/courses" className="text-sm font-semibold text-brand">Back to courses</Link>
      <h1 className="text-2xl font-semibold text-navy">{c ? "Edit course" : "Add a course"}</h1>
      {error ? <p className="rounded-xl bg-error/10 p-3 text-sm text-error">Please enter a course title.</p> : null}

      <form action={saveCourse} className="card space-y-5">
        <input type="hidden" name="id" value={c?.id ?? ""} />
        <div>
          <label className="label" htmlFor="title">Course title</label>
          <input id="title" name="title" defaultValue={c?.title} className="input" required />
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="category">Menu group</label>
            <select id="category" name="category" defaultValue={c?.category ?? "CITB"} className="input">
              <option value="CITB">CITB Courses</option>
              <option value="CSCS">CSCS Card</option>
              <option value="NVQ">NVQ</option>
              <option value="FIRST_AID">First Aid</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="type">Course type</label>
            <select id="type" name="type" defaultValue={c?.type ?? "CLASSROOM"} className="input">
              <option value="CLASSROOM">Classroom</option>
              <option value="ONLINE">Online</option>
              <option value="SELF_PACED">Self paced</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="price">Normal price (£)</label>
            <input id="price" name="price" type="number" step="0.01" min="0" defaultValue={c ? pounds(c.wasPricePence || c.pricePence) : ""} className="input" required />
          </div>
        </div>

        <div className="border border-error/25 bg-error/[0.04] p-4">
          <div className="max-w-xs">
            <label className="label" htmlFor="offerPrice">Offer price (£), optional</label>
            <input id="offerPrice" name="offerPrice" type="number" step="0.01" min="0" defaultValue={c && c.wasPricePence ? pounds(c.pricePence) : ""} className="input" placeholder="e.g. 199" />
          </div>
          <p className="mt-2 text-xs text-ink/60">
            Example: normal price 499 and offer price 199. Candidates pay £199, the site shows £499 crossed out with &quot;Save £300&quot;, and the
            course moves along the offers strip under the header. Clear this box to end the offer.
          </p>
        </div>

        <div className="rounded-xl bg-neutral/20 p-4">
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" name="allowPartial" defaultChecked={c?.allowPartial} className="h-4 w-4" />
            Allow part payment (candidate pays a deposit now and the rest later)
          </label>
          <div className="mt-3 max-w-xs">
            <label className="label" htmlFor="deposit">Deposit amount (£)</label>
            <input id="deposit" name="deposit" type="number" step="0.01" min="0" defaultValue={c && c.depositPence ? pounds(c.depositPence) : ""} className="input" />
          </div>
          <p className="mt-2 text-xs text-ink/60">Leave the box unticked for full payment only.</p>
        </div>

        <div className="grid gap-5 border border-line p-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="formType">Booking form</label>
            <select id="formType" name="formType" defaultValue={c?.formType ?? "STANDARD"} className="input">
              <option value="STANDARD">Short form (name, email, mobile)</option>
              <option value="HSE">Full CITB HS&amp;E Test form</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="trainingFee">HS&amp;E training fee (£)</label>
            <input id="trainingFee" name="trainingFee" type="number" step="0.01" min="0" defaultValue={c && c.trainingPence ? pounds(c.trainingPence) : ""} className="input" placeholder="e.g. 150" />
          </div>
          <p className="text-xs text-ink/60 sm:col-span-2">
            The full form asks every question from the paper HS&amp;E Test booking form. The training fee is added only when the candidate ticks that they need training.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="duration">Duration</label>
            <input id="duration" name="duration" defaultValue={c?.duration} className="input" placeholder="e.g. 1 day" />
          </div>
          <div>
            <label className="label" htmlFor="location">Location</label>
            <input id="location" name="location" defaultValue={c?.location} className="input" placeholder="e.g. Southall, or Live on Zoom" />
          </div>
        </div>
        <div className="border border-line p-4">
          <label className="label" htmlFor="dateMode">How candidates use the dates</label>
          <select id="dateMode" name="dateMode" defaultValue={c?.dateMode ?? "ONE"} className="input">
            <option value="ONE">Candidate chooses one date</option>
            <option value="MANY">Candidate can choose one or more dates</option>
            <option value="ALL">All dates are part of the course (candidate does not choose, the dates are shown)</option>
          </select>
          <p className="mt-2 text-xs text-ink/60">Use the last option for a course that runs over several days, for example a 5 day course with set dates.</p>
        </div>
        <div>
          <DatesField name="dates" defaultValue={c?.dates} counts={c?.dateCounts} bookingsLink={c ? `/admin/bookings?course=${c.id}` : undefined} />
        </div>
        <DetailsField name="details" defaultValue={c?.details} />
        <div>
          <label className="label" htmlFor="summary">Short summary (shown on the course card)</label>
          <input id="summary" name="summary" defaultValue={c?.summary} className="input" maxLength={300} />
        </div>
        <div>
          <label className="label" htmlFor="description">Full description (shown on the booking page)</label>
          <textarea id="description" name="description" defaultValue={c?.description} rows={8} className="input" />
          <p className="mt-1 text-xs text-ink/60">Blank line for a new paragraph. Start a line with ## for a heading or with - for a bullet point.</p>
        </div>
        <div>
          <label className="label" htmlFor="faqs">Questions and answers (shown on the course page and in Google)</label>
          <textarea id="faqs" name="faqs" defaultValue={c?.faqs} rows={6} className="input font-mono text-sm" placeholder={"How long is the course? | One day, 9am to 5pm.\nWhat do I need to bring? | Photo ID and a pen."} />
          <p className="mt-1 text-xs text-ink/60">One per line: question, then a | sign, then the answer. Use the questions people really ask you on the phone.</p>
        </div>
        <ImageField
          name="imageUrl"
          label="Course banner picture"
          defaultValue={c?.imageUrl}
          ratio={16 / 5}
          size="1600 x 500"
          hint="Shown across the top of the course page and on the course card."
        />
        <div className="grid gap-5 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="sortOrder">Display order</label>
            <input id="sortOrder" name="sortOrder" type="number" min="0" defaultValue={c?.sortOrder ?? 0} className="input" />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="slug">Web address name (optional, made from the title if empty)</label>
          <input id="slug" name="slug" defaultValue={c?.slug} className="input" />
        </div>
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" name="isActive" defaultChecked={c ? c.isActive : true} className="h-4 w-4" /> Show this course on the website
        </label>
        <SeoFields
          title={c?.seoTitle}
          description={c?.seoDescription}
          autoTitle={c ? courseTitle({ ...c, seoTitle: "" }) : "Filled in from the course name, London and the price"}
          autoDescription={c ? courseDescription({ ...c, seoDescription: "" }) : "Filled in from the summary, where it runs, the price and deposit"}
          url={`${SITE_URL.replace(/^https?:\/\//, "")}/book/${c?.slug ?? "course-name"}`}
        />
        <button className="btn">Save course</button>
      </form>

      {c ? (
        <form action={deleteCourse}>
          <input type="hidden" name="id" value={c.id} />
          <input type="hidden" name="mode" value="hide" />
          <button className="btn-outline">Hide from the website</button>
          <p className="mt-2 text-xs text-ink/60">To delete the course, use Delete on the Courses list.</p>
        </form>
      ) : null}
    </div>
  );
}
