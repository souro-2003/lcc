import { Suspense } from "react";
import { cached } from "@/lib/api";
import type { Course } from "@/lib/types";
import CourseList from "@/components/CourseList";

export const revalidate = 60;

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
