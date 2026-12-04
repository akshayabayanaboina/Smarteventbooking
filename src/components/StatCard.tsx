import type { LucideIcon } from "lucide-react";

export function StatCard({ label, value, icon: Icon }: { label: string; value: number | string; icon: LucideIcon }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border bg-card p-5 shadow-card transition hover:-translate-y-0.5 hover:shadow-elegant">
      <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-gradient-primary text-primary-foreground">
        <Icon className="size-6" />
      </span>
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="font-display text-2xl font-bold">{value}</p>
      </div>
    </div>
  );
}
