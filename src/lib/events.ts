import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type EventWithSeats = {
  id: string;
  organiser_id: string | null;
  title: string;
  description: string;
  category: string;
  image_url: string | null;
  location: string;
  starts_at: string;
  capacity: number;
  max_per_booking: number;
  featured: boolean;
  confirmed: number;
  held: number;
  available: number;
};

export const CATEGORIES = [
  { value: "concert", label: "Concerts" },
  { value: "workshop", label: "Workshops" },
  { value: "seminar", label: "Seminars" },
  { value: "bus", label: "Bus journeys" },
] as const;

export function categoryLabel(value: string) {
  return CATEGORIES.find((c) => c.value === value)?.label ?? value;
}

export const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&q=80";

/** Available = capacity − active holds − confirmed bookings (never below 0). */
export function availableSeats(capacity: number, held: number, confirmed: number) {
  return Math.max(capacity - held - confirmed, 0);
}

export const eventsQuery = () =>
  queryOptions({
    queryKey: ["events"],
    queryFn: async (): Promise<EventWithSeats[]> => {
      const { data, error } = await supabase.rpc("list_events_with_seats");
      if (error) throw new Error(error.message);
      return (data ?? []) as EventWithSeats[];
    },
  });

export const eventQuery = (id: string) =>
  queryOptions({
    queryKey: ["events", id],
    queryFn: async (): Promise<EventWithSeats | null> => {
      const { data, error } = await supabase.from("events").select("*").eq("id", id).maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) return null;
      const { data: counts, error: cErr } = await supabase.rpc("event_seat_counts", { _event_id: id });
      if (cErr) throw new Error(cErr.message);
      const c = counts?.[0];
      return {
        ...data,
        confirmed: c?.confirmed ?? 0,
        held: c?.held ?? 0,
        available: c?.available ?? data.capacity,
      };
    },
  });

export function formatDate(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function friendlyError(e: unknown) {
  if (e instanceof Error) return e.message;
  if (e && typeof e === "object" && "message" in e) return String((e as { message: unknown }).message);
  return "Something went wrong. Please try again.";
}
