import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { EventCard } from "@/components/EventCard";
import { CATEGORIES, eventsQuery } from "@/lib/events";
import { cn } from "@/lib/utils";

type S = { q?: string; category?: string };

export const Route = createFileRoute("/events/")({
  validateSearch: (s: Record<string, unknown>): S => {
    const out: S = {};
    if (typeof s["q"] === "string" && s["q"]) out.q = s["q"];
    if (typeof s["category"] === "string" && s["category"]) out.category = s["category"];
    return out;
  },
  head: () => ({
    meta: [
      { title: "All events — Smart Event Booking System" },
      { name: "description", content: "Browse concerts, workshops, seminars and bus journeys with live seat availability." },
      { property: "og:title", content: "All events — Smart Event Booking System" },
      { property: "og:description", content: "Browse events with live seat availability." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(eventsQuery()),
  component: EventsPage,
});

function EventsPage() {
  const { q = "", category } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery({ ...eventsQuery(), refetchInterval: 10000 });
  const term = q.toLowerCase();
  const list = data
    .filter((e) => new Date(e.starts_at) > new Date())
    .filter((e) => !category || e.category === category)
    .filter((e) => !term || e.title.toLowerCase().includes(term) || e.location.toLowerCase().includes(term) || e.description.toLowerCase().includes(term));

  const chip = (active: boolean) =>
    cn("rounded-full border px-4 py-2 text-sm font-medium transition", active ? "border-transparent bg-gradient-primary text-primary-foreground shadow-elegant" : "bg-card hover:bg-accent");

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold sm:text-4xl">Browse events</h1>
      <p className="mt-1 text-muted-foreground">Seat counts update live.</p>
      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center">
        <div className="relative lg:w-96">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            defaultValue={q}
            aria-label="Search events"
            placeholder="Search by name, location…"
            className="h-11 bg-card pl-9"
            onChange={(e) => {
              const v = e.target.value;
              navigate({ search: ({ q: _q, ...rest }) => (v ? { ...rest, q: v } : rest), replace: true });
            }}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={chip(!category)} onClick={() => navigate({ search: ({ category: _c, ...rest }) => rest })}>All</button>
          {CATEGORIES.map((c) => (
            <button type="button" key={c.value} className={chip(category === c.value)} onClick={() => navigate({ search: (p) => ({ ...p, category: c.value }) })}>{c.label}</button>
          ))}
        </div>
      </div>
      {list.length === 0 ? (
        <p className="mt-10 rounded-2xl border border-dashed p-10 text-center text-muted-foreground">No events match your search.</p>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((e, i) => <EventCard key={e.id} event={e} priority={i < 3} />)}
        </div>
      )}
    </div>
  );
}
