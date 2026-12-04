import type { ReactNode } from "react";
import { Ticket } from "lucide-react";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-[calc(100vh-4rem)] place-items-center bg-gradient-hero px-4 py-12">
      <div className="w-full max-w-md animate-fade-up rounded-3xl bg-card p-8 shadow-elegant">
        <span className="grid size-12 place-items-center rounded-2xl bg-gradient-primary text-primary-foreground"><Ticket /></span>
        <h1 className="mt-5 text-2xl font-bold">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}
