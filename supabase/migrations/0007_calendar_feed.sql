-- Calendar subscription (Apple Kalender, Google Kalender, Outlook): every user can create a secret feed link.
-- The calendar app fetches /api/calendar/<token>.ics without logging in, so the server reads the data through
-- calendar_feed(token), a security definer function that only returns rows of the user who owns the token.

create table if not exists public.calendar_feeds (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  token text not null unique check (token ~ '^[0-9a-f]{48,128}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists touch on public.calendar_feeds;
create trigger touch before update on public.calendar_feeds for each row execute function public.touch_updated_at();
alter table public.calendar_feeds enable row level security;
drop policy if exists own on public.calendar_feeds;
create policy own on public.calendar_feeds for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.calendar_feeds to authenticated;

-- Open tasks with a due date, exams and calendar entries of type Abgabe/Klausur from 60 days ago onwards.
create or replace function public.calendar_feed(p_token text) returns json
language plpgsql stable security definer set search_path = public as $$
declare
  uid uuid;
  since date := current_date - 60;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{48,128}$' then return null; end if;
  select user_id into uid from public.calendar_feeds where token = p_token;
  if uid is null then return null; end if;
  return json_build_object(
    'tasks', coalesce((
      select json_agg(json_build_object(
        'id', t.id, 'title', t.title, 'description', t.description, 'due_date', t.due_date,
        'priority', t.priority, 'is_submission', t.is_submission, 'updated_at', t.updated_at,
        'module', m.name, 'module_code', m.code))
      from public.tasks t left join public.modules m on m.id = t.module_id
      where t.user_id = uid and t.due_date is not null and t.due_date >= since
        and t.status <> 'erledigt' and not t.archived), '[]'::json),
    'exams', coalesce((
      select json_agg(json_build_object(
        'id', e.id, 'title', e.title, 'date', e.date, 'exam_type', e.exam_type, 'room', e.room,
        'topics', e.topics, 'updated_at', e.updated_at, 'module', m.name, 'module_code', m.code))
      from public.exams e left join public.modules m on m.id = e.module_id
      where e.user_id = uid and e.date >= since), '[]'::json),
    'events', coalesce((
      select json_agg(json_build_object(
        'id', ev.id, 'title', ev.title, 'type', ev.type, 'start_at', ev.start_at, 'end_at', ev.end_at,
        'location', ev.location, 'notes', ev.notes, 'updated_at', ev.updated_at, 'module', m.name, 'module_code', m.code))
      from public.events ev left join public.modules m on m.id = ev.module_id
      where ev.user_id = uid and ev.type in ('abgabe', 'klausur') and ev.end_at >= since), '[]'::json)
  );
end $$;

revoke all on function public.calendar_feed(text) from public;
grant execute on function public.calendar_feed(text) to anon, authenticated;
