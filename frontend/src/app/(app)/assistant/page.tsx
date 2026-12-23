import type { Metadata } from "next";
import { Chat } from "@/components/chat";

export const metadata: Metadata = { title: "Assistant | Student Task Tracker" };

export default function Page() {
  return <Chat />;
}
