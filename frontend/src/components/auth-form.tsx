"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, messageOf, saveSession } from "@/lib/api";

export function AuthForm({ startWithSignup }: { startWithSignup: boolean }) {
  const router = useRouter();
  const [signup, setSignup] = useState(startWithSignup);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      saveSession(await (signup ? api.signup(form) : api.login(form)));
      router.push(signup ? "/connect" : "/tasks");
    } catch (e) {
      setError(messageOf(e));
      setBusy(false);
    }
  }

  return (
    <form method="post" onSubmit={submit} className="panel grid gap-4 p-6">
      <h1 className="text-2xl font-medium">{signup ? "Create your account" : "Sign in"}</h1>
      {signup && <label className="grid gap-1 font-medium">Full name<input name="name" className="field" autoComplete="name" required minLength={2} maxLength={80} /></label>}
      <label className="grid gap-1 font-medium">Email<input name="email" type="email" className="field" autoComplete="email" required /></label>
      <label className="grid gap-1 font-medium">Password{signup && " (8 characters or more)"}<input name="password" type="password" className="field" autoComplete={signup ? "new-password" : "current-password"} required minLength={signup ? 8 : 1} maxLength={72} /></label>
      {error && <p role="alert" className="text-danger">{error}</p>}
      <button className="btn" disabled={busy}>{busy ? "Please wait…" : signup ? "Create account" : "Sign in"}</button>
      <div className="flex flex-wrap justify-between gap-x-4">
        <button type="button" className="min-h-11 text-brand underline underline-offset-4" onClick={() => { setSignup(!signup); setError(""); }}>{signup ? "I already have an account" : "I need an account"}</button>
        <Link href="/tasks" className="flex min-h-11 items-center text-brand underline underline-offset-4">Continue as guest</Link>
      </div>
    </form>
  );
}
