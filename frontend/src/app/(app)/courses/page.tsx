import type { Metadata } from "next";
import { CoursesPage } from "@/components/courses-page";

export const metadata: Metadata = { title: "Courses | Student Task Tracker" };

export default function Page() {
  return <CoursesPage />;
}
