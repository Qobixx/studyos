-- Understanding is rated per file now; lectures and modules only sum up their files.
alter table public.documents add column if not exists understanding text
  check (understanding in ('nicht_verstanden','teilweise','verstanden'));

-- Carry the existing lecture ratings over to their files. lectures.understanding stays as it was but is no longer used.
update public.documents d set understanding = l.understanding
  from public.lectures l
  where d.lecture_id = l.id and d.user_id = l.user_id and d.understanding is null and l.understanding is not null;
