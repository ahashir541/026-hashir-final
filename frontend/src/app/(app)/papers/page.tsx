import type { Metadata } from "next";
import { PapersPage } from "@/components/papers-page";

export const metadata: Metadata = { title: "Papers | Student Task Tracker" };

export default function Page() {
  return <PapersPage />;
}
