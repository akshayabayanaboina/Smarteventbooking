import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Search, ShieldCheck, Timer, Zap, ArrowRight, Music, GraduationCap, Mic, Bus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EventCard } from "@/components/EventCard";
import { eventsQuery } from "@/lib/events";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Smart Event Booking System — Book seats in seconds" },
      { name: "description", content: "Discover concerts, workshops, seminars and bus journeys and reserve your seats with live availability." },
      { property: "og:title", content: "Smart Event Booking System" },
      { property: "og:description", content: "Discover events and reserve seats with live availability." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(eventsQuery()),
  component: Home,
});

const cats = [
  { value: "concert", label: "Concerts", icon: Music },
  { value: "workshop", label: "Workshops", icon: GraduationCap },
  { value: "seminar", label: "Seminars", icon: Mic },
  { value: "bus", label: "Bus journeys", icon: Bus },
];

function Home() {
  const { data } = useSuspenseQuery(eventsQuery());
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const upcoming = data.filter((e) => new Date(e.starts_at) > new Date());
  const featured = (upcoming.filter((e) => e.featured).length ? upcoming.filter((e) => e.featured) : upcoming).slice(0, 6);

  return (
    <>
      <section className="relative overflow-hidden bg-gradient-hero text-hero-foreground">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 md:py-28">
          <div className="max-w-3xl animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-hero-foreground/20 bg-hero-foreground/10 px-3 py-1 text-xs font-medium">
              <Zap className="size-3.5" /> Live seat availability
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight sm:text-5xl md:text-6xl">
              Your seat is waiting. <br />Book it before it's gone.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-hero-foreground/75">
              Concerts, workshops, seminars and bus journeys — hold your seats for 2 minutes and confirm with one tap.
            </p>
            <form
              className="mt-8 flex max-w-xl flex-col gap-2 rounded-2xl bg-card p-2 shadow-elegant sm:flex-row"
              onSubmit={(e) => {
                e.preventDefault();
                navigate({ to: "/events", search: q ? { q } : {} });
              }}
            >
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search events or locations" aria-label="Search events" className="h-11 border-0 pl-9 text-foreground shadow-none focus-visible:ring-0" />
              </div>
              <Button type="submit" size="lg" className="h-11 bg-gradient-primary">Search</Button>
            </form>
            <div className="mt-6 flex flex-wrap gap-2">
              {cats.map((c) => (
                <Link key={c.value} to="/events" search={{ category: c.value }} className="inline-flex items-center gap-2 rounded-full border border-hero-foreground/20 bg-hero-foreground/5 px-4 py-2 text-sm transition hover:bg-hero-foreground/15">
                  <c.icon className="size-4" />{c.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold">Featured upcoming events</h2>
            <p className="mt-1 text-muted-foreground">Hand-picked experiences with limited seats.</p>
          </div>
          <Button variant="ghost" asChild><Link to="/events">All events <ArrowRight /></Link></Button>
        </div>
        {featured.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">No upcoming events yet.</p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((e, i) => <EventCard key={e.id} event={e} priority={i < 3} />)}
          </div>
        )}
      </section>

      <section className="mx-auto grid max-w-7xl gap-6 px-4 pb-20 sm:px-6 md:grid-cols-3">
        {[
          { icon: Timer, t: "2-minute seat hold", d: "Seats are reserved for you while you confirm — with a visible countdown." },
          { icon: ShieldCheck, t: "Never oversold", d: "Every booking is checked and locked on the server, even with thousands of fans at once." },
          { icon: Zap, t: "Instant confirmation", d: "Get a unique booking reference the moment you confirm." },
        ].map((f) => (
          <div key={f.t} className="rounded-2xl border bg-card p-6 shadow-card">
            <span className="grid size-11 place-items-center rounded-xl bg-accent text-accent-foreground"><f.icon className="size-5" /></span>
            <h3 className="mt-4 text-lg font-semibold">{f.t}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{f.d}</p>
          </div>
        ))}
      </section>
    </>
  );
}
