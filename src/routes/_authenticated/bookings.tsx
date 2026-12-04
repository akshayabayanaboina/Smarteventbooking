import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { formatDate, friendlyError } from "@/lib/events";

export const Route = createFileRoute("/_authenticated/bookings")({
  head: () => ({ meta: [{ title: "My bookings — Smart Event Booking System" }] }),
  component: Bookings,
});

function Bookings() {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["my-bookings"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from("bookings")
        .select("id, reference, seats, status, created_at, events(title, starts_at, location)")
        .eq("user_id", u.user?.id ?? "")
        .order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return data;
    },
  });

  async function cancel(id: string) {
    const { error } = await supabase.rpc("cancel_booking", { _booking_id: id });
    qc.invalidateQueries();
    if (error) toast.error(friendlyError(error)); else toast.success("Booking cancelled");
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-3xl font-bold">My bookings</h1>
      {q.isLoading ? (
        <p className="mt-8 text-muted-foreground">Loading…</p>
      ) : !q.data?.length ? (
        <div className="mt-8 rounded-2xl border bg-card p-8 text-center">
          <p className="text-muted-foreground">You have no bookings yet.</p>
          <Button asChild className="mt-4 bg-gradient-primary"><Link to="/events">Browse events</Link></Button>
        </div>
      ) : (
        <ul className="mt-8 space-y-3">
          {q.data.map((b) => (
            <li key={b.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-2xl border bg-card p-5">
              <div className="min-w-0">
                <p className="truncate font-semibold">{b.events?.title ?? "Event"}</p>
                <p className="text-sm text-muted-foreground">
                  {b.events ? `${formatDate(b.events.starts_at)} · ${b.events.location}` : ""}
                </p>
                <p className="mt-1 text-sm">
                  <span className="font-mono font-semibold">{b.reference}</span> · {b.seats} seat(s) ·{" "}
                  <span className={b.status === "confirmed" ? "text-success" : "text-muted-foreground"}>{b.status}</span>
                </p>
              </div>
              {b.status === "confirmed" && (
                <Button variant="outline" size="sm" className="shrink-0" onClick={() => cancel(b.id)}>Cancel</Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
