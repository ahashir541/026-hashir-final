import Link from "next/link";
import { InkCanvas } from "@/components/ink-canvas";
import { AuthForm } from "@/components/auth-form";
import { app } from "@/lib/config";


export default async function LoginPage({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const { mode } = await searchParams;
  return (
    <main className="hero grid min-h-dvh place-items-center px-5 py-10">
      <InkCanvas />
      <div className="rise relative grid w-full max-w-md gap-6">
      <Link href="/" className="font-display text-4xl font-extrabold">{app.name}</Link>
      <AuthForm startWithSignup={mode === "signup"} />
      </div>
    </main>
  );
}
