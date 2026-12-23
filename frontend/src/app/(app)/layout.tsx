import { Header } from "@/components/header";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-6xl px-4 pb-32 pt-6 sm:px-5 lg:pb-16 lg:pt-8">{children}</main>
    </>
  );
}
