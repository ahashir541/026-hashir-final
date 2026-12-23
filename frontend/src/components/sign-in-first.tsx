import Link from "next/link";

export function SignInFirst({ title, text }: { title: string; text: string }) {
  return (
    <section className="panel grid justify-items-start gap-4 p-8">
      <h1 className="text-4xl font-medium">{title}</h1>
      <p className="max-w-prose text-lg text-muted">{text}</p>
      <div className="flex flex-wrap gap-2"><Link href="/login?mode=signup" className="btn">Create an account</Link><Link href="/login" className="btn btn-quiet">Sign in</Link></div>
    </section>
  );
}
