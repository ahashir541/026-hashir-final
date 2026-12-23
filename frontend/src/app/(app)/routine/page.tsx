import type { Metadata } from "next";
import { RoutinePage } from "@/components/routine-page";

export const metadata: Metadata = { title: "Routine | Student Task Tracker" };

export default function Page() {
  return <RoutinePage />;
}
