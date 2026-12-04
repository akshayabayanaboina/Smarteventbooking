import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { MailCheck, Ticket, CalendarPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthShell } from "@/components/AuthShell";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Create account — Smart Event Booking System" },
      { name: "description", content: "Sign up to book seats or organise your own events." },
      { property: "og:title", content: "Create account — Smart Event Booking System" },
      { property: "og:description", content: "Sign up to book seats or organise your own events." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Register,
});

function Register() {
  const [type, setType] = useState<"user" | "organiser">("user");
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email"));
    const password = String(f.get("password"));
    if (password.length < 8) { toast.error("Password must be at least 8 characters."); return; }
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: window.location.origin,
        data: { full_name: String(f.get("name")).trim(), account_type: type },
      },
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    if (!data.session) setSentTo(email);
  }

  if (sentTo)
    return (
      <AuthShell title="Check your email" subtitle={`We sent a confirmation link to ${sentTo}.`}>
        <div className="flex items-center gap-3 rounded-xl bg-accent p-4 text-sm text-accent-foreground">
          <MailCheck className="size-5 shrink-0" /> Click the link in the email to activate your account, then log in.
        </div>
        <Button asChild variant="outline" className="mt-6 w-full"><Link to="/login">Go to log in</Link></Button>
      </AuthShell>
    );

  const opt = (active: boolean) =>
    cn("flex flex-col items-start gap-1 rounded-xl border p-3 text-left text-sm transition", active ? "border-primary bg-accent ring-2 ring-primary/30" : "hover:bg-muted");

  return (
    <AuthShell title="Create your account" subtitle="Book seats in seconds or start organising events.">
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Account type">
          <button type="button" role="radio" aria-checked={type === "user"} className={opt(type === "user")} onClick={() => setType("user")}>
            <Ticket className="size-5 text-primary" /><span className="font-semibold">Attendee</span><span className="text-xs text-muted-foreground">Book tickets</span>
          </button>
          <button type="button" role="radio" aria-checked={type === "organiser"} className={opt(type === "organiser")} onClick={() => setType("organiser")}>
            <CalendarPlus className="size-5 text-primary" /><span className="font-semibold">Organiser</span><span className="text-xs text-muted-foreground">Create events</span>
          </button>
        </div>
        <div className="space-y-1.5"><Label htmlFor="name">Full name</Label><Input id="name" name="name" required maxLength={100} autoComplete="name" /></div>
        <div className="space-y-1.5"><Label htmlFor="email">Email</Label><Input id="email" name="email" type="email" required autoComplete="email" /></div>
        <div className="space-y-1.5"><Label htmlFor="password">Password</Label><Input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" /></div>
        <Button type="submit" className="w-full bg-gradient-primary" size="lg" disabled={busy}>{busy ? "Creating account…" : "Create account"}</Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account? <Link to="/login" className="font-medium text-primary hover:underline">Log in</Link>
      </p>
    </AuthShell>
  );
}
