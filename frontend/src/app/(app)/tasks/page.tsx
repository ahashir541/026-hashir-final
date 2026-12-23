import type { Metadata } from "next";
import { TaskPage } from "@/components/task-page";

export const metadata: Metadata = { title: "Tasks | Student Task Tracker" };

export default async function Page({ searchParams }: { searchParams: Promise<{ course?: string }> }) {
  const { course = "" } = await searchParams;
  return <TaskPage key={course} course={course} />;
}
