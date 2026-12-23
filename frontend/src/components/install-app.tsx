"use client";

import { Download } from "lucide-react";
import { useEffect, useState } from "react";

type InstallEvent = Event & { prompt: () => Promise<unknown>; userChoice: Promise<{ outcome: string }> };
let saved: InstallEvent | null = null; // the browser offers this once, so it is kept while moving between pages

/** Registers the offline page and offers to install the app where the browser allows it. */
export function InstallApp({ className = "btn btn-hero-quiet", help = false }: { className?: string; help?: boolean }) {
  const [offer, setOffer] = useState<InstallEvent | null>(saved);
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    if (process.env.NODE_ENV === "production") navigator.serviceWorker?.register("/sw.js").catch(() => {});
    const ready = (e: Event) => { e.preventDefault(); saved = e as InstallEvent; setOffer(saved); };
    const done = () => { saved = null; setOffer(null); setInstalled(true); };
    window.addEventListener("beforeinstallprompt", ready);
    window.addEventListener("appinstalled", done);
    return () => { window.removeEventListener("beforeinstallprompt", ready); window.removeEventListener("appinstalled", done); };
  }, []);

  if (installed) return help ? <p className="font-semibold">Installed. Look for the notebook icon.</p> : null;
  if (offer) return <button className={className} onClick={async () => { await offer.prompt(); saved = null; setOffer(null); }}><Download size={18} aria-hidden /> Install the app</button>;
  if (!help) return null;
  return (
    <dl className="grid gap-x-4 gap-y-1 sm:grid-cols-[9rem_1fr]">
      <dt className="font-semibold">Android</dt><dd className="text-muted">Chrome menu, then Install app or Add to Home screen</dd>
      <dt className="font-semibold">iPhone</dt><dd className="text-muted">Safari Share button, then Add to Home Screen</dd>
      <dt className="font-semibold">Computer</dt><dd className="text-muted">The install icon at the right end of the Chrome or Edge address bar</dd>
    </dl>
  );
}
