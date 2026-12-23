import type { Metadata, Viewport } from "next";
import { Figtree, Newsreader } from "next/font/google";
import { InlineScript } from "@/components/inline-script";
import { app, themes } from "@/lib/config";
import { applyLook } from "@/lib/look";
import "./globals.css";

const heading = Newsreader({ variable: "--font-heading", subsets: ["latin"] });
const body = Figtree({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = { title: app.name, description: app.description, appleWebApp: { capable: true, title: "Tasks" } };
export const viewport: Viewport = { themeColor: "#fbf8f4", viewportFit: "cover" };

const setTheme = `try{var t=localStorage.getItem("theme");if(${JSON.stringify(themes.map(([id]) => id))}.includes(t))document.documentElement.dataset.theme=t}catch(e){};`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme={themes[0][0]} suppressHydrationWarning className={`${heading.variable} ${body.variable} antialiased`}>
      <head><InlineScript html={setTheme + applyLook} /></head>
      <body className="min-h-dvh font-sans">{children}</body>
    </html>
  );
}
