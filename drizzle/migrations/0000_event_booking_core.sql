
create type public.app_role as enum ('admin', 'organiser', 'user');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text,
  created_at timestamptz not null default now()
);
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "Own roles readable" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Own profile readable" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Own profile editable" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Signup: profile + role (only 'user' or 'organiser' may be self-selected; never admin)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare _role public.app_role := 'user';
begin
  if coalesce(new.raw_user_meta_data->>'account_type', '') = 'organiser' then _role := 'organiser'; end if;
  insert into public.profiles (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), new.email);
  insert into public.user_roles (user_id, role) values (new.id, 'user') on conflict do nothing;
  if _role = 'organiser' then
    insert into public.user_roles (user_id, role) values (new.id, 'organiser') on conflict do nothing;
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create table public.events (
  id uuid primary key default gen_random_uuid(),
  organiser_id uuid references public.profiles(id) on delete set null,
  title text not null,
  description text not null default '',
  category text not null default 'concert',
  image_url text,
  location text not null,
  starts_at timestamptz not null,
  capacity integer not null check (capacity > 0 and capacity <= 100000),
  max_per_booking integer not null default 10 check (max_per_booking between 1 and 100),
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index events_organiser_idx on public.events (organiser_id);
create index events_starts_idx on public.events (starts_at);
grant select on public.events to anon, authenticated;
grant insert, update, delete on public.events to authenticated;
grant all on public.events to service_role;
alter table public.events enable row level security;
create policy "Events are public" on public.events for select to anon, authenticated using (true);
create policy "Organisers create own events" on public.events for insert to authenticated
  with check (organiser_id = (select auth.uid()) and (select public.has_role((select auth.uid()), 'organiser')));
create policy "Owners or admins update events" on public.events for update to authenticated
  using (organiser_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')))
  with check (organiser_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Owners or admins delete events" on public.events for delete to authenticated
  using (organiser_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create table public.holds (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null,
  seats integer not null check (seats > 0),
  status text not null default 'active' check (status in ('active','confirmed','cancelled','expired')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index holds_event_status_idx on public.holds (event_id, status, expires_at);
create index holds_user_idx on public.holds (user_id, created_at desc);
grant select on public.holds to authenticated;
grant all on public.holds to service_role;
alter table public.holds enable row level security;

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null,
  hold_id uuid unique references public.holds(id) on delete set null,
  seats integer not null check (seats > 0),
  status text not null default 'confirmed' check (status in ('confirmed','cancelled')),
  created_at timestamptz not null default now(),
  cancelled_at timestamptz
);
create index bookings_event_status_idx on public.bookings (event_id, status);
create index bookings_user_idx on public.bookings (user_id, created_at desc);
grant select on public.bookings to authenticated;
grant all on public.bookings to service_role;
alter table public.bookings enable row level security;

create table public.idempotency_keys (
  key text not null,
  user_id uuid not null,
  hold_id uuid not null,
  booking_id uuid not null references public.bookings(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, key)
);
create index idempotency_booking_idx on public.idempotency_keys (booking_id);
grant select on public.idempotency_keys to authenticated;
grant all on public.idempotency_keys to service_role;
alter table public.idempotency_keys enable row level security;
create policy "Own keys readable" on public.idempotency_keys for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Holds readable by owner, organiser or admin" on public.holds for select to authenticated
  using (user_id = (select auth.uid())
    or event_id in (select id from public.events where organiser_id = (select auth.uid()))
    or (select public.has_role((select auth.uid()), 'admin')));
create policy "Bookings readable by owner, organiser or admin" on public.bookings for select to authenticated
  using (user_id = (select auth.uid())
    or event_id in (select id from public.events where organiser_id = (select auth.uid()))
    or (select public.has_role((select auth.uid()), 'admin')));

-- Seat counts (bypass RLS for aggregate numbers only)
create or replace function public.event_seat_counts(_event_id uuid)
returns table (capacity integer, confirmed integer, held integer, available integer)
language sql stable security definer set search_path = public as $$
  select e.capacity,
    coalesce((select sum(b.seats) from public.bookings b where b.event_id = e.id and b.status = 'confirmed'), 0)::int,
    coalesce((select sum(h.seats) from public.holds h where h.event_id = e.id and h.status = 'active' and h.expires_at > now()), 0)::int,
    greatest(e.capacity
      - coalesce((select sum(b.seats) from public.bookings b where b.event_id = e.id and b.status = 'confirmed'), 0)
      - coalesce((select sum(h.seats) from public.holds h where h.event_id = e.id and h.status = 'active' and h.expires_at > now()), 0), 0)::int
  from public.events e where e.id = _event_id
$$;
grant execute on function public.event_seat_counts(uuid) to anon, authenticated, service_role;

create or replace function public.list_events_with_seats()
returns table (id uuid, organiser_id uuid, title text, description text, category text, image_url text,
  location text, starts_at timestamptz, capacity integer, max_per_booking integer, featured boolean,
  confirmed integer, held integer, available integer)
language sql stable security definer set search_path = public as $$
  select e.id, e.organiser_id, e.title, e.description, e.category, e.image_url, e.location, e.starts_at,
    e.capacity, e.max_per_booking, e.featured, c.confirmed, c.held, c.available
  from public.events e cross join lateral public.event_seat_counts(e.id) c
  order by e.starts_at
$$;
grant execute on function public.list_events_with_seats() to anon, authenticated, service_role;

-- Capacity can never drop below seats already taken
create or replace function public.guard_event_capacity()
returns trigger language plpgsql security definer set search_path = public as $$
declare _taken int;
begin
  new.updated_at := now();
  if tg_op = 'UPDATE' then
    new.organiser_id := old.organiser_id;
    select c.confirmed + c.held into _taken from public.event_seat_counts(old.id) c;
    if new.capacity < _taken then
      raise exception 'Capacity cannot be lower than % seats already booked or held', _taken;
    end if;
  end if;
  return new;
end $$;
create trigger events_capacity_guard before update on public.events
  for each row execute function public.guard_event_capacity();

-- Hold seats for 2 minutes (event row lock serialises concurrent requests)
create or replace function public.create_hold(_event_id uuid, _seats integer)
returns public.holds language plpgsql security definer set search_path = public as $$
declare _uid uuid := auth.uid(); _ev public.events; _avail int; _hold public.holds;
begin
  if _uid is null then raise exception 'Please sign in to book seats'; end if;
  select * into _ev from public.events where id = _event_id for update;
  if not found then raise exception 'Event not found'; end if;
  if _ev.starts_at < now() then raise exception 'This event has already started'; end if;
  if _seats is null or _seats < 1 or _seats > _ev.max_per_booking then
    raise exception 'You can book between 1 and % seats', _ev.max_per_booking;
  end if;
  update public.holds set status = 'expired'
    where event_id = _event_id and status = 'active' and expires_at <= now();
  update public.holds set status = 'cancelled'
    where event_id = _event_id and user_id = _uid and status = 'active';
  select c.available into _avail from public.event_seat_counts(_event_id) c;
  if _seats > _avail then raise exception 'Only % seats are available', _avail; end if;
  insert into public.holds (event_id, user_id, seats, expires_at)
    values (_event_id, _uid, _seats, now() + interval '2 minutes') returning * into _hold;
  return _hold;
end $$;

create or replace function public.confirm_hold(_hold_id uuid, _idempotency_key text)
returns public.bookings language plpgsql security definer set search_path = public as $$
declare _uid uuid := auth.uid(); _hold public.holds; _b public.bookings; _existing uuid; _ref text;
begin
  if _uid is null then raise exception 'Please sign in'; end if;
  if _idempotency_key is null or length(_idempotency_key) < 8 or length(_idempotency_key) > 200 then
    raise exception 'Invalid idempotency key';
  end if;
  select booking_id into _existing from public.idempotency_keys where user_id = _uid and key = _idempotency_key;
  if found then
    select * into _b from public.bookings where id = _existing;
    return _b;
  end if;
  select * into _hold from public.holds where id = _hold_id for update;
  if not found or _hold.user_id <> _uid then raise exception 'Hold not found'; end if;
  perform 1 from public.events where id = _hold.event_id for update;
  if _hold.status = 'confirmed' then
    select * into _b from public.bookings where hold_id = _hold.id;
    insert into public.idempotency_keys (key, user_id, hold_id, booking_id)
      values (_idempotency_key, _uid, _hold.id, _b.id) on conflict do nothing;
    return _b;
  end if;
  if _hold.status <> 'active' then raise exception 'This hold is no longer active'; end if;
  if _hold.expires_at <= now() then
    update public.holds set status = 'expired' where id = _hold.id;
    raise exception 'Your hold expired. Please select seats again.';
  end if;
  _ref := 'SEB-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  insert into public.bookings (reference, event_id, user_id, hold_id, seats)
    values (_ref, _hold.event_id, _uid, _hold.id, _hold.seats) returning * into _b;
  update public.holds set status = 'confirmed' where id = _hold.id;
  insert into public.idempotency_keys (key, user_id, hold_id, booking_id)
    values (_idempotency_key, _uid, _hold.id, _b.id);
  return _b;
end $$;

create or replace function public.cancel_hold(_hold_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare _uid uuid := auth.uid(); _hold public.holds;
begin
  select * into _hold from public.holds where id = _hold_id for update;
  if not found or _hold.user_id is distinct from _uid then raise exception 'Hold not found'; end if;
  if _hold.status <> 'active' then raise exception 'This hold is no longer active'; end if;
  update public.holds set status = case when expires_at <= now() then 'expired' else 'cancelled' end where id = _hold_id;
end $$;

create or replace function public.cancel_booking(_booking_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare _uid uuid := auth.uid(); _b public.bookings;
begin
  select * into _b from public.bookings where id = _booking_id for update;
  if not found or (_b.user_id is distinct from _uid and not public.has_role(_uid, 'admin')
    and not exists (select 1 from public.events where id = _b.event_id and organiser_id = _uid)) then
    raise exception 'Booking not found';
  end if;
  if _b.status = 'cancelled' then return; end if;
  update public.bookings set status = 'cancelled', cancelled_at = now() where id = _booking_id;
end $$;

revoke execute on function public.create_hold(uuid, integer), public.confirm_hold(uuid, text),
  public.cancel_hold(uuid), public.cancel_booking(uuid) from public, anon;
grant execute on function public.create_hold(uuid, integer), public.confirm_hold(uuid, text),
  public.cancel_hold(uuid), public.cancel_booking(uuid) to authenticated, service_role;
revoke execute on function public.handle_new_user(), public.guard_event_capacity() from public, anon, authenticated;

insert into public.events (title, description, category, image_url, location, starts_at, capacity, max_per_booking, featured) values
('Neon Nights Live', 'An electrifying evening of synth-pop and live visuals under the open sky.', 'concert', 'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=1200&q=80', 'Phoenix Arena, Bengaluru', now() + interval '12 days', 100, 8, true),
('Product Design Masterclass', 'A hands-on workshop on modern product design, prototyping and user research.', 'workshop', 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=1200&q=80', 'Innovation Hub, Hyderabad', now() + interval '6 days', 40, 4, true),
('Future of AI Summit', 'Industry leaders discuss what is next for applied AI in business and society.', 'seminar', 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&q=80', 'Convention Centre, Mumbai', now() + interval '20 days', 250, 10, true),
('Overnight Express: Chennai → Bengaluru', 'Comfortable AC sleeper coach with reclining seats and charging points.', 'bus', 'https://images.unsplash.com/photo-1570125909232-eb263c188f7e?w=1200&q=80', 'Koyambedu Bus Terminus, Chennai', now() + interval '3 days', 36, 6, false),
('Indie Rock Festival', 'Five indie bands, one unforgettable night.', 'concert', 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1200&q=80', 'Riverside Grounds, Pune', now() + interval '30 days', 150, 10, false),
('Public Speaking Seminar', 'Build confidence and deliver talks that land.', 'seminar', 'https://images.unsplash.com/photo-1544531586-fde5298cdd40?w=1200&q=80', 'City Library Hall, Delhi', now() + interval '9 days', 60, 5, false);
