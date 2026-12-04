import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Countdown, useSecondsLeft } from "@/components/Countdown";
import { supabase } from "@/integrations/supabase/client";
import { friendlyError } from "@/lib/events";

export const Route = createFileRoute("/_authenticated/checkout/$holdId")({
  head: () => ({ meta: [{ title: "Confirm booking — Smart Event Booking System" }] }),
  component: Checkout,
});

function Checkout() {
  const { holdId } = Route.useParams();
  const qc = useQueryClient();
  const key = useRef(crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const [booking, setBooking] = useState<{ reference: string; seats: number } | null>(null);
  const hold = useQuery({
    queryKey: ["hold", holdId],
    queryFn: async () => {
      const { data, error } = await supabase.from("holds").select("*, events(title)").eq("id", holdId).single();
      if (error) throw new Error(error.message);
      return data;
    },
  });
  const left = useSecondsLeft(hold.data?.expires_at ?? new Date().toISOString());

  async function confirm() {
    setBusy(true);
    const { data, error } = await supabase.rpc("confirm_hold", { _hold_id: holdId, _idempotency_key: key.current });
    setBusy(false);
    qc.invalidateQueries();
    if (error || !data) { toast.error(friendlyError(error)); return; }
    setBooking({ reference: data.reference, seats: data.seats });
  }
  async function cancel() {
    const { error } = await supabase.rpc("cancel_hold", { _hold_id: holdId });
    qc.invalidateQueries();
    if (error) toast.error(friendlyError(error)); else toast.success("Hold cancelled");
  }

  if (hold.isLoading) return <p className="p-16 text-center text-muted-foreground">Loading…</p>;
  if (!hold.data) return <p className="p-16 text-center text-muted-foreground">Hold not found.</p>;
  const h = hold.data;

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <div className="booking-theme rounded-3xl border border-booking-border bg-gradient-booking p-8 text-center text-booking-foreground shadow-booking">
        {booking ? (
          <>
            <CheckCircle2 className="mx-auto size-14 text-success" />
            <h1 className="mt-4 text-2xl font-bold">Booking confirmed!</h1>
            <p className="mt-2 text-muted-foreground">{booking.seats} seat(s) for {h.events?.title}</p>
            <p className="mt-6 text-sm text-muted-foreground">Booking reference</p>
            <p className="font-mono text-3xl font-bold text-booking-accent">{booking.reference}</p>
          </>
        ) : h.status === "active" && left > 0 ? (
          <>
            <h1 className="text-2xl font-bold">Confirm your seats</h1>
            <p className="mt-2 text-muted-foreground">{h.seats} seat(s) held for {h.events?.title}</p>
            <div className="mt-6"><Countdown expiresAt={h.expires_at} large /></div>
            <Button size="lg" className="mt-6 w-full bg-gradient-primary" disabled={busy} onClick={confirm}>{busy ? "Confirming…" : "Confirm booking"}</Button>
            <Button variant="ghost" className="mt-2 w-full" onClick={cancel}>Cancel hold</Button>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-bold">This hold is no longer active</h1>
            <p className="mt-2 text-muted-foreground">The seats have been released.</p>
          </>
        )}
        <Button asChild variant="outline" className="mt-6 w-full"><Link to="/events">Back to events</Link></Button>
      </div>
    </div>
  );
}
