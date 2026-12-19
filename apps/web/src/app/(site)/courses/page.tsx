import { Suspense } from "react";
import { cached } from "@/lib/api";
import type { Course } from "@/lib/types";
import CourseList from "@/components/CourseList";

export const revalidate = 60;

export const metadata = {
  title: "Construction Courses in London: CITB, CSCS, NVQ and First Aid",
  description:
    "Construction courses in London: CSCS green card, CITB SMSTS and SSSTS, the CITB HS&E test, NVQs and first aid. Classroom in Southall or live online. Compare prices and book in 2 minutes.",
  alternates: { canonical: "/courses" },
};

export default async function CoursesPage() {
  const courses = await cached<Course[]>("/public/courses", []);
  return (
    <div className="wrap py-10">
      <Suspense fallback={<CourseList courses={courses} filter={{ type: null, category: null, q: "" }} />}>
        <CourseList courses={courses} />
      </Suspense>
    </div>
  );
}
