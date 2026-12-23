import Link from "next/link";
import { DeskCover } from "@/components/desk-cover";
import { InkCanvas } from "@/components/ink-canvas";
import { AuthForm } from "@/components/auth-form";
import { app } from "@/lib/config";


export default async function LoginPage({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const { mode } = await searchParams;
  return (
    <main className="hero grid min-h-dvh place-items-center px-5 py-10">
      <DeskCover />
      <InkCanvas />
      <div className="rise relative grid w-full max-w-md gap-6">
      <Link href="/" className="font-display text-center text-4xl font-medium">{app.name}</Link>
      <AuthForm startWithSignup={mode === "signup"} />
      </div>
    </main>
  );
}
