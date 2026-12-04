# Smart Event Booking System

A full-stack event ticketing app: browse limited-capacity events, hold seats for
2 minutes with a live countdown, confirm a booking idempotently, and manage
events from an organiser dashboard. Built with TanStack Start (React 19 +
Vite), Tailwind CSS v4, and a PostgreSQL backend with row-level security.

## What is in here

| Path | What it holds |
| --- | --- |
| `src/routes/` | Pages: Home, Events, Event Details, Login, Register, Checkout, My Bookings |
| `src/routes/_authenticated/` | Pages protected by sign-in (checkout, my bookings) |
| `src/components/` | Navbar, event card, seat meter, countdown, stat card, auth shell |
| `src/hooks/use-auth.tsx` | Session, display name, and organiser/admin role for the UI |
| `src/lib/events.ts` | Event queries, seat maths, date and error formatting |
| `src/styles.css` | Theme tokens (purple / blue / white) and the bright booking theme |
| `src/integrations/supabase/` | Generated backend clients — do not hand-edit |
| `drizzle/migrations/` | The SQL that creates every table, policy and booking function |
| `supabase/config.toml` | Backend project config |

## Requirements

- Node.js 20+ (or Bun) and npm
- A PostgreSQL database with an auth layer that issues JWTs and supports
  row-level security — Lovable Cloud / Supabase is what this app is wired for
- `psql` (or any SQL client) to apply the migrations

## 1. Install

```sh
npm install
```

## 2. Create the backend

Create a database project with an auth layer, then copy its URL and publishable
key. Enable **email/password sign-in** for the auth layer.

## 3. Apply the migrations

Run the SQL files in `drizzle/migrations/` in filename order:

```sh
psql "$DATABASE_URL" -f drizzle/migrations/0000_event_booking_core.sql
psql "$DATABASE_URL" -f drizzle/migrations/0001_event_images_policies.sql
psql "$DATABASE_URL" -f drizzle/migrations/0002_restrict_event_visibility.sql
```

Migration `0000` creates the tables, roles, security policies, triggers and
booking functions, and inserts six sample events. Migration `0001` adds the
private `event-images` storage bucket policies. Migration `0002` limits which
events a visitor or a signed-in user can see.

## 4. Configure the app

```sh
cp .env.example .env
```

Fill in the URL and publishable key from step 2. The `VITE_*` names are read by
the browser; the plain names are read by the server.

## 5. Run

```sh
npm run dev
```

Open http://localhost:8080.

```sh
npm run build     # production build
npm run lint      # ESLint
npm test          # the app's test suite
```

## How booking works

1. **Register** as an attendee or an organiser. Organisers get the `organiser`
   role automatically from the sign-up form.
2. **Browse** events and pick a seat count, then **Book Now**. This calls the
   `create_hold` function, which locks the event row, releases your own stale
   holds, checks that enough seats are free, and creates a hold that expires
   2 minutes later.
3. **Confirm** on the checkout page before the countdown ends. This calls
   `confirm_hold` with a unique idempotency key, so retrying the same click
   returns the original booking instead of selling the seat twice. You get a
   booking reference such as `SEB-1A2B3C4D`.
4. **Cancel** a hold or a confirmed booking from the checkout page or
   My Bookings. Only the owner can cancel their own hold; a booking can also be
   cancelled by the event's organiser or an admin.

Available seats are always `capacity - active holds - confirmed bookings`,
computed in the database inside the same transaction that writes the hold, so
two people booking at once cannot oversell. Expired holds are released the next
time anyone touches that event.

## Roles

- `user` — everyone who registers; can hold and book seats.
- `organiser` — chosen at sign-up; can create and manage their own events.
- `admin` — no in-app way to grant it. Promote someone with SQL:

```sql
insert into public.user_roles (user_id, role)
values ('<the user id>', 'admin');
```

## Notes

- New accounts must confirm their email address before they can sign in.
- Event images are uploaded to a private bucket and shown through signed URLs;
  the sample events use public image links instead.
- The generated files under `src/integrations/supabase/` and `.env` are written
  by the platform. Edit `.env` by hand only when running this source outside it.
