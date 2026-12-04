import { Link } from "@tanstack/react-router";
import { CalendarDays, MapPin, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SeatMeter } from "./SeatMeter";
import { FALLBACK_IMAGE, categoryLabel, formatDate, type EventWithSeats } from "@/lib/events";

export function EventCard({ event, priority }: { event: EventWithSeats; priority?: boolean }) {
  const soldOut = event.available === 0;
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border bg-card shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-elegant">
      <div className="relative aspect-[16/10] overflow-hidden bg-muted">
        <img
          src={event.image_url || FALLBACK_IMAGE}
          alt={event.title}
          loading={priority ? "eager" : "lazy"}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <Badge className="absolute left-3 top-3 bg-card/90 text-foreground backdrop-blur hover:bg-card">
          {categoryLabel(event.category)}
        </Badge>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <h3 className="line-clamp-1 text-lg font-semibold">{event.title}</h3>
        <div className="space-y-1.5 text-sm text-muted-foreground">
          <p className="flex items-center gap-2"><CalendarDays className="size-4 shrink-0 text-primary" />{formatDate(event.starts_at)}</p>
          <p className="flex min-w-0 items-center gap-2"><MapPin className="size-4 shrink-0 text-primary" /><span className="truncate">{event.location}</span></p>
          <p className="flex items-center gap-2"><Users className="size-4 shrink-0 text-primary" />
            <span className={soldOut ? "font-medium text-destructive" : "font-medium text-foreground"}>
              {soldOut ? "Sold out" : `${event.available} of ${event.capacity} seats left`}
            </span>
          </p>
        </div>
        <SeatMeter capacity={event.capacity} confirmed={event.confirmed} held={event.held} />
        <Button asChild className="mt-auto bg-gradient-primary shadow-elegant transition hover:opacity-90" disabled={soldOut}>
          <Link to="/events/$eventId" params={{ eventId: event.id }}>{soldOut ? "View details" : "Book Now"}</Link>
        </Button>
      </div>
    </article>
  );
}
