"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="panel grid justify-items-start gap-3 p-6" role="alert">
      <h1 className="text-xl font-bold">This page could not load</h1>
      <p className="text-muted">Check your connection, then try again.</p>
      <button className="btn" onClick={reset}>Try again</button>
    </div>
  );
}
