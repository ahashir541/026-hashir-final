import { statuses } from "@/lib/config";

type Props = { ref: React.Ref<HTMLInputElement>; search: string; onSearch: (v: string) => void; status: string; onStatus: (v: string) => void };

export function TaskFilters({ ref, search, onSearch, status, onStatus }: Props) {
  return (
    <div className="flex flex-wrap gap-3">
      <input ref={ref} className="field min-w-48 flex-1" type="search" placeholder="Search tasks" aria-label="Search tasks" value={search} onChange={(e) => onSearch(e.target.value)} />
      <div className="flex rounded-lg border border-line bg-surface p-1" role="group" aria-label="Filter by status">
        {["", ...statuses].map((s) => (
          <button key={s} aria-pressed={status === s} onClick={() => onStatus(s)} className={`min-h-11 rounded-md px-4 font-semibold transition-colors ${status === s ? "bg-brand text-brand-ink" : "text-muted hover:bg-brand-soft hover:text-ink"}`}>{s || "All"}</button>
        ))}
      </div>
    </div>
  );
}
