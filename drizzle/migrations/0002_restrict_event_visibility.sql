DROP POLICY IF EXISTS "Events are public" ON public.events;
CREATE POLICY "Visitors see upcoming events" ON public.events FOR SELECT TO anon
  USING (starts_at >= now() - interval '1 day');
CREATE POLICY "Users see upcoming, own or all if admin" ON public.events FOR SELECT TO authenticated
  USING (starts_at >= now() - interval '1 day'
    OR organiser_id = (SELECT auth.uid())
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role)));
CREATE INDEX IF NOT EXISTS events_starts_at_idx ON public.events (starts_at);
CREATE INDEX IF NOT EXISTS events_organiser_id_idx ON public.events (organiser_id);