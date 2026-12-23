"use client";

import { RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { ApiError, api, messageOf, useSession, type SyncResult } from "@/lib/api";
import { useStudent } from "@/lib/use-student";
import { InstallApp } from "./install-app";
import { LoadError, Loading } from "./load-state";
import { SignInFirst } from "./sign-in-first";

type CodeClient = { requestCode: () => void };
type Google = { accounts: { oauth2: { initCodeClient: (options: object) => CodeClient } } };
const SCOPES = "https://www.googleapis.com/auth/classroom.courses.readonly https://www.googleapis.com/auth/classroom.coursework.me.readonly";

export function ConnectPage() {
  const session = useSession();
  if (session === undefined) return <Loading />;
  if (!session) return <SignInFirst title="Bring in your university" text="With an account, new work from your university calendar and Google Classroom appears in your list by itself." />;
  return <Connect key={session.user.email} />;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
function summary(r: SyncResult) {
  const parts = [r.added ? `${plural(r.added, "new item")} added.` : "Nothing new.", r.updated ? `${plural(r.updated, "item")} updated.` : "", r.undated ? `${plural(r.undated, "item")} left out because the teacher set no due date.` : ""];
  return parts.filter(Boolean).join(" ");
}

function Connect() {
  const { profile, setProfile, problem } = useStudent(false);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [url, setUrl] = useState("");
  const clientId = profile?.googleClientId;

  // Google's own sign-in window. It only loads when the server has Google Classroom set up.
  useEffect(() => {
    if (!clientId || document.getElementById("google-signin")) return;
    const script = document.createElement("script");
    script.id = "google-signin";
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    document.head.append(script);
  }, [clientId]);

  if (!profile) return problem ? <LoadError message={problem} onRetry={() => location.reload()} /> : <Loading />;

  async function run(name: string, work: () => Promise<string>) {
    setBusy(name);
    setError("");
    setNotice("");
    try {
      setNotice(await work());
    } catch (e) {
      setError(e instanceof ApiError && e.errors.url ? e.errors.url : messageOf(e));
    }
    setBusy("");
  }
  const finish = (r: SyncResult) => { setProfile(r.profile); if (r.problems.length) throw new Error(r.problems.join(" ")); return summary(r); };
  function google() {
    const lib = (window as unknown as { google?: Google }).google;
    if (!lib) return setError("Google's sign-in has not loaded. Check your internet or ad blocker and try again.");
    setError("");
    lib.accounts.oauth2.initCodeClient({
      client_id: clientId, scope: SCOPES, ux_mode: "popup",
      callback: ({ code, error: refused }: { code?: string; error?: string }) => { if (code) run("classroom", async () => finish(await api.connect("classroom", { code }))); else if (refused) setError("Google Classroom was not connected."); },
      error_callback: () => setError("The Google window was closed before it finished."),
    }).requestCode();
  }
  const forget = (source: "calendar" | "classroom") => run(source, async () => { setProfile(await api.disconnect(source)); return "Disconnected. Work already in your list stays."; });

  return (
    <div className="page-in grid max-w-3xl gap-8">
      <h1 className="text-5xl font-medium">My university</h1>
      <div role="status">{notice && <p className="rounded-xl bg-brand-soft px-4 py-3 font-semibold">{notice}</p>}</div>
      {(error || problem) && <p role="alert" className="font-semibold text-danger">{error || problem}</p>}

      <form className="panel grid gap-4 p-6" onSubmit={(e) => { e.preventDefault(); const data = new FormData(e.currentTarget), read = (n: string) => String(data.get(n)).trim(); run("profile", async () => { setProfile(await api.saveProfile({ university: read("university"), program: read("program"), semester: read("semester") })); return "Your details are saved."; }); }}>
        <h2 className="text-2xl font-medium">Your details</h2>
        <label className="grid gap-1 font-semibold">University or school<input name="university" className="field" dir="auto" maxLength={120} autoComplete="organization" defaultValue={profile.university} /></label>
        <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
          <label className="grid gap-1 font-semibold">Programme<input name="program" className="field" dir="auto" maxLength={120} placeholder="BS Computer Science" defaultValue={profile.program} /></label>
          <label className="grid gap-1 font-semibold">Semester<input name="semester" className="field" maxLength={40} placeholder="5" defaultValue={profile.semester} /></label>
        </div>
        <button className="btn justify-self-start" disabled={Boolean(busy)}>{busy === "profile" ? "Saving…" : "Save details"}</button>
      </form>

      <section className="panel grid gap-4 p-6" aria-labelledby="calendar-title">
        <h2 id="calendar-title" className="text-2xl font-medium">University calendar</h2>
        {profile.calendar ? <>
          <p>Connected. Assignments, quizzes and papers from your calendar arrive by themselves.</p>
          <button className="btn btn-quiet justify-self-start" disabled={Boolean(busy)} onClick={() => forget("calendar")}>Disconnect calendar</button>
        </> : (
          <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); run("calendar", async () => { const text = finish(await api.connect("calendar", { url })); setUrl(""); return text; }); }}>
            <p>Paste the calendar feed link. It works with any system that has one.</p>
            <dl className="grid gap-x-4 gap-y-1 sm:grid-cols-[9rem_1fr]">
              <dt className="font-semibold">Canvas</dt><dd className="text-muted">Calendar, then Calendar Feed</dd>
              <dt className="font-semibold">Moodle</dt><dd className="text-muted">Calendar, then Export calendar, then Get calendar URL</dd>
              <dt className="font-semibold">Google Calendar</dt><dd className="text-muted">Settings of that calendar, then Secret address in iCal format</dd>
            </dl>
            <label className="grid gap-1 font-semibold">Calendar link<input className="field" type="text" inputMode="url" autoComplete="off" spellCheck={false} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" /></label>
            <button className="btn justify-self-start" disabled={Boolean(busy) || !url.trim()}>{busy === "calendar" ? "Reading the calendar…" : "Connect calendar"}</button>
          </form>
        )}
      </section>

      <section className="panel grid gap-4 p-6" aria-labelledby="classroom-title">
        <h2 id="classroom-title" className="text-2xl font-medium">Google Classroom</h2>
        {profile.classroom ? <>
          <p>Connected. Your classes become courses, and work you turn in is marked Done.</p>
          <button className="btn btn-quiet justify-self-start" disabled={Boolean(busy)} onClick={() => forget("classroom")}>Disconnect Classroom</button>
        </> : clientId ? <>
          <p>Sign in with Google and allow reading your classes. The tracker cannot change anything in Classroom.</p>
          <button className="btn justify-self-start" disabled={Boolean(busy)} onClick={google}>{busy === "classroom" ? "Importing your classes…" : "Connect Google Classroom"}</button>
        </> : <p className="text-muted">Not switched on for this site yet. The calendar link above works today.</p>}
      </section>

      <section className="panel grid gap-4 p-6" aria-labelledby="install-title">
        <h2 id="install-title" className="text-2xl font-medium">Install the app</h2>
        <p>Open the tracker from its own icon on your phone or computer, with the same account and tasks.</p>
        <InstallApp className="btn justify-self-start" help />
      </section>

      {(profile.calendar || profile.classroom) && <div className="flex flex-wrap items-center gap-4">
        <button className="btn" disabled={Boolean(busy)} onClick={() => run("sync", async () => finish(await api.sync()))}><RefreshCw size={18} className={busy === "sync" ? "animate-spin" : ""} aria-hidden /> {busy === "sync" ? "Checking…" : "Check now"}</button>
        {profile.syncedAt && <p className="text-muted">Last checked {new Date(profile.syncedAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</p>}
      </div>}
    </div>
  );
}
