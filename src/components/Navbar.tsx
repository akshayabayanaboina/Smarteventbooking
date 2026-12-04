import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Menu, Ticket, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

export function Navbar() {
  const { session, name } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/login", replace: true });
  }

  const linkCls = "rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-accent hover:text-accent-foreground";
  const active = { className: "rounded-lg px-3 py-2 text-sm font-medium bg-accent text-accent-foreground" };
  const links = (
    <>
      <Link to="/events" className={linkCls} activeProps={active}>Events</Link>
      {session && <Link to="/bookings" className={linkCls} activeProps={active}>My Bookings</Link>}
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2">
          <span className="grid size-9 place-items-center rounded-xl bg-gradient-primary text-primary-foreground shadow-elegant">
            <Ticket className="size-5" />
          </span>
          <span className="font-display text-lg font-bold">Smart<span className="text-gradient">Events</span></span>
        </Link>
        <nav className="hidden items-center gap-1 md:flex">{links}</nav>
        <div className="hidden items-center gap-2 md:flex">
          {session ? (
            <>
              <span className="max-w-40 truncate text-sm text-muted-foreground">{name}</span>
              <Button variant="outline" size="sm" onClick={signOut}><LogOut />Log out</Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild><Link to="/login">Log in</Link></Button>
              <Button size="sm" className="bg-gradient-primary" asChild><Link to="/register">Sign up</Link></Button>
            </>
          )}
        </div>
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu"><Menu /></Button>
          </SheetTrigger>
          <SheetContent side="right" className="flex flex-col gap-2 pt-12">
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <nav className="flex flex-col gap-1">{links}</nav>
            <div className="mt-4 flex flex-col gap-2">
              {session ? (
                <Button variant="outline" onClick={signOut}><LogOut />Log out</Button>
              ) : (
                <>
                  <Button variant="outline" asChild><Link to="/login">Log in</Link></Button>
                  <Button className="bg-gradient-primary" asChild><Link to="/register">Sign up</Link></Button>
                </>
              )}
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
