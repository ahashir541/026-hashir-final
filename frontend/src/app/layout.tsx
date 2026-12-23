import type { Metadata } from "next";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import { InlineScript } from "@/components/inline-script";
import { app, themes } from "@/lib/config";
import "./globals.css";

const heading = Bricolage_Grotesque({ variable: "--font-heading", subsets: ["latin"] });
const body = Instrument_Sans({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = { title: app.name, description: app.description };

const setTheme = `try{var t=localStorage.getItem("theme");if(${JSON.stringify(themes.map(([id]) => id))}.includes(t))document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme={themes[0][0]} suppressHydrationWarning className={`${heading.variable} ${body.variable} antialiased`}>
      <head><InlineScript html={setTheme} /></head>
      <body className="min-h-dvh font-sans">{children}</body>
    </html>
  );
}
