import type { Metadata } from "next";
import { TaskPage } from "@/components/task-page";

export const metadata: Metadata = { title: "Tasks | Student Task Tracker" };

export default function Page() {
  return <TaskPage />;
}
