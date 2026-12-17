-- Calendar subscription, part 2: the feed also contains the timetable and all other calendar entries
-- (weekly series with their end date, lecturer). Run after 0007_calendar_feed.sql.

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
        'location', ev.location, 'lecturer', ev.lecturer, 'notes', ev.notes, 'recurrence', ev.recurrence,
        'recurrence_until', ev.recurrence_until, 'updated_at', ev.updated_at, 'module', m.name, 'module_code', m.code))
      from public.events ev left join public.modules m on m.id = ev.module_id
      where ev.user_id = uid and (
        (ev.recurrence = 'none' and ev.end_at >= since)
        or (ev.recurrence = 'weekly' and (ev.recurrence_until is null or ev.recurrence_until >= since)))), '[]'::json)
  );
end $$;

revoke all on function public.calendar_feed(text) from public;
grant execute on function public.calendar_feed(text) to anon, authenticated;
