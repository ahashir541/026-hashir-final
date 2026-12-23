import type { Metadata } from "next";
import { ConnectPage } from "@/components/connect-page";

export const metadata: Metadata = { title: "My university | Student Task Tracker" };

export default function Page() {
  return <ConnectPage />;
}
