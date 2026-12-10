-- Task status "wartet" removed: existing tasks become "in_bearbeitung".
update public.tasks set status = 'in_bearbeitung' where status = 'wartet';
alter table public.tasks drop constraint if exists tasks_status_check;
alter table public.tasks add constraint tasks_status_check check (status in ('offen','in_bearbeitung','erledigt'));

-- Lectures can carry web links (e.g. slides in Moodle/ILIAS) next to uploaded files: [{ "title", "url" }].
alter table public.lectures add column if not exists links jsonb not null default '[]'::jsonb;
