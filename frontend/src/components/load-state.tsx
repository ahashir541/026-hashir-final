import { RefreshCw } from "lucide-react";

export const Loading = () => <p role="status" className="py-20 text-center text-xl font-semibold text-muted">Loading…</p>;

export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="panel mx-auto grid max-w-lg justify-items-start gap-4 p-8">
      <h1 className="text-3xl font-extrabold">Your tasks did not load</h1>
      <p className="text-muted">{message}</p>
      <button className="btn" onClick={onRetry}><RefreshCw size={18} aria-hidden /> Try again</button>
    </div>
  );
}
