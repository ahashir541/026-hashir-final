import type { Metadata } from "next";
import { Suspense } from "react";
import { FocusPage } from "@/components/focus-page";
import { Loading } from "@/components/load-state";

export const metadata: Metadata = { title: "Focus | Student Task Tracker" };

export default function Page() {
  return <Suspense fallback={<Loading />}><FocusPage /></Suspense>;
}
