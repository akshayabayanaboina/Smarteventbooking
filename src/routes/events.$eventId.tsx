import { createFileRoute, Link, notFound, useNavigate, type ErrorComponentProps } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { CalendarDays, MapPin, Minus, Plus, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SeatMeter } from "@/components/SeatMeter";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { FALLBACK_IMAGE, categoryLabel, eventQuery, formatDate, friendlyError } from "@/lib/events";

export const Route = createFileRoute("/events/$eventId")({
  loader: async ({ context, params }) => {
    const ev = await context.queryClient.ensureQueryData(eventQuery(params.eventId));
    if (!ev) throw notFound();
    return { title: ev.title, description: ev.description, image: ev.image_url };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.title} — Smart Event Booking System` },
          { name: "description", content: loaderData.description.slice(0, 155) },
          { property: "og:title", content: loaderData.title },
          { property: "og:description", content: loaderData.description.slice(0, 155) },
          { property: "og:type", content: "website" },
          { name: "twitter:card", content: "summary_large_image" },
          ...(loaderData.image?.startsWith("https://images.unsplash.com")
            ? [{ property: "og:image", content: loaderData.image }, { name: "twitter:image", content: loaderData.image }]
            : []),
        ]
      : [{ title: "Event — Smart Event Booking System" }, { name: "robots", content: "noindex" }],
  }),
  component: EventDetails,
  notFoundComponent: () => (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-2xl font-bold">Event not found</h1>
      <Button asChild className="mt-6"><Link to="/events">Browse events</Link></Button>
    </div>
  ),
  errorComponent: ({ error }: ErrorComponentProps) => (
   
    <div className="mx-auto max-w-xl px-4 py-24 text-center text-muted-foreground">{error instanceof Error ? error.message : "Could not load event"}</div>
  ),
});

function EventDetails() {
  const { eventId } = Route.useParams();
  const { data } = useSuspenseQuery({ ...eventQuery(eventId), refetchInterval: 5000 });
  const ev = data!;
  const { session } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [seats, setSeats] = useState(1);
  const [busy, setBusy] = useState(false);
  const max = Math.max(0, Math.min(ev.max_per_booking, ev.available));
  const started = new Date(ev.starts_at) <= new Date();
  const count = Math.min(seats, Math.max(max, 1));

  async function hold() {
    setBusy(true);
    const { data: h, error } = await supabase.rpc("create_hold", { _event_id: ev.id, _seats: count });
    setBusy(false);
    qc.invalidateQueries({ queryKey: ["events"] });
    if (error || !h) { toast.error(friendlyError(error)); return; }
    navigate({ to: "/checkout/$holdId", params: { holdId: h.id } });
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="animate-fade-up">
          <div className="overflow-hidden rounded-3xl bg-muted shadow-card">
            <img src={ev.image_url || FALLBACK_IMAGE} alt={ev.title} className="aspect-[16/9] w-full object-cover" />
          </div>
          <Badge variant="secondary" className="mt-6">{categoryLabel(ev.category)}</Badge>
          <h1 className="mt-3 text-3xl font-bold sm:text-4xl">{ev.title}</h1>
          <div className="mt-4 flex flex-col gap-2 text-muted-foreground sm:flex-row sm:gap-6">
            <span className="flex items-center gap-2"><CalendarDays className="size-4 text-primary" />{formatDate(ev.starts_at)}</span>
            <span className="flex items-center gap-2"><MapPin className="size-4 text-primary" />{ev.location}</span>
          </div>
          <p className="mt-6 whitespace-pre-line leading-relaxed">{ev.description}</p>
        </div>

        <aside className="booking-theme h-fit overflow-hidden rounded-3xl border border-booking-border bg-gradient-booking p-6 text-booking-foreground shadow-booking lg:sticky lg:top-24">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <Ticket className="size-5 text-booking-accent" />
            Live seat availability
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <Stat label="Total capacity" value={ev.capacity} />
            <Stat label="Confirmed" value={ev.confirmed} />
            <Stat label="Active holds" value={ev.held} />
            <Stat label="Available" value={ev.available} highlight />
          </div>
          <div className="mt-4"><SeatMeter capacity={ev.capacity} confirmed={ev.confirmed} held={ev.held} /></div>

          {started ? (
            <p className="mt-6 rounded-xl bg-muted p-4 text-center text-sm text-muted-foreground">This event has already started.</p>
          ) : max === 0 ? (
            <p className="mt-6 rounded-xl bg-destructive/10 p-4 text-center text-sm font-medium text-destructive">Sold out — check back, held seats are released after 2 minutes.</p>
          ) : (
            <>
              <p className="mt-6 text-sm font-medium">Number of seats</p>
              <div className="mt-2 flex items-center justify-between rounded-xl border border-booking-border bg-booking-surface/70 p-2">
                <Button variant="ghost" size="icon" aria-label="Fewer seats" disabled={count <= 1} onClick={() => setSeats(count - 1)}><Minus /></Button>
                <span className="font-display text-2xl font-bold tabular-nums" aria-live="polite">{count}</span>
                <Button variant="ghost" size="icon" aria-label="More seats" disabled={count >= max} onClick={() => setSeats(count + 1)}><Plus /></Button>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">Up to {max} seats per booking.</p>
              {session ? (
                <Button size="lg" className="mt-5 w-full bg-gradient-primary shadow-elegant" disabled={busy} onClick={hold}>
                  <Ticket />{busy ? "Holding seats…" : "Book Now"}
                </Button>
              ) : (
                <Button size="lg" className="mt-5 w-full bg-gradient-primary" asChild>
                  <Link to="/login" search={{ redirect: `/events/${ev.id}` }}>Sign in to book</Link>
                </Button>
              )}
              <p className="mt-3 text-center text-xs text-muted-foreground">Seats are held for 2 minutes while you confirm.</p>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

function Stat({ label, value, highlight }: { label: string; value: number; highlight?: boolean }) {
  return (
    <div className={highlight ? "rounded-xl bg-gradient-primary p-3 text-primary-foreground" : "rounded-xl bg-muted p-3"}>
      <p className={highlight ? "text-xs opacity-80" : "text-xs text-muted-foreground"}>{label}</p>
      <p className="font-display text-xl font-bold tabular-nums">{value}</p>
    </div>
  );
}
