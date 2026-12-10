-- StudyOS – initial schema
-- Run once in the Supabase SQL editor (or `supabase db push`).
-- Every user-owned table: user_id defaults to auth.uid(), Row Level Security limits all access to the owner,
-- and composite foreign keys (id, user_id) make it impossible to link rows of another user.

create extension if not exists pgcrypto;
create extension if not exists vector; -- pgvector, for the RAG search of the AI assistant (phase 5)

-- updated_at trigger ---------------------------------------------------------
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- users (profile row per auth user) ------------------------------------------
create table public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.users (id) values (new.id) on conflict do nothing;
  insert into public.user_settings (user_id) values (new.id) on conflict do nothing;
  return new;
end $$;

-- Shared column set ----------------------------------------------------------
-- (written out per table so the schema stays readable in the dashboard)

create table public.semesters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (length(name) between 1 and 120),
  start_date date not null,
  end_date date not null,
  is_current boolean not null default false,
  archived boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  check (end_date >= start_date)
);

create table public.modules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  semester_id uuid,
  name text not null check (length(name) between 1 and 200),
  code text not null default '',
  lecturer text not null default '',
  ects numeric(4,1) not null default 0 check (ects between 0 and 60),
  description text not null default '',
  color text not null default '#7072ff' check (color ~ '^#[0-9a-fA-F]{6}$'),
  icon text not null default 'book',
  status text not null default 'aktiv' check (status in ('geplant','aktiv','abgeschlossen','archiviert')),
  progress int not null default 0 check (progress between 0 and 100),
  importance int not null default 2 check (importance between 1 and 3),
  exam_date date,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (semester_id, user_id) references public.semesters (id, user_id) on delete set null (semester_id)
);

create table public.lectures (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  module_id uuid not null,
  number int not null default 1,
  title text not null,
  date date,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (module_id, user_id) references public.modules (id, user_id) on delete cascade
);

create table public.folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  parent_id uuid,
  module_id uuid,
  name text not null,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (parent_id, user_id) references public.folders (id, user_id) on delete cascade,
  foreign key (module_id, user_id) references public.modules (id, user_id) on delete set null (module_id)
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  module_id uuid,
  lecture_id uuid,
  folder_id uuid,
  name text not null check (length(name) between 1 and 255),
  mime_type text not null default 'application/octet-stream',
  size bigint not null default 0 check (size >= 0 and size <= 52428800),
  category text not null default 'sonstiges' check (category in ('folien','skript','uebung','abgabe','pruefung','sonstiges')),
  storage_path text not null,
  favorite boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (module_id, user_id) references public.modules (id, user_id) on delete set null (module_id),
  foreign key (lecture_id, user_id) references public.lectures (id, user_id) on delete set null (lecture_id),
  foreign key (folder_id, user_id) references public.folders (id, user_id) on delete set null (folder_id)
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  module_id uuid,
  title text not null check (length(title) between 1 and 300),
  description text not null default '',
  category text not null default 'sonstiges' check (category in ('uebung','hausarbeit','programmieraufgabe','projekt','praesentation','pruefungsvorbereitung','sonstiges')),
  priority text not null default 'mittel' check (priority in ('niedrig','mittel','hoch','dringend')),
  status text not null default 'offen' check (status in ('offen','in_bearbeitung','wartet','erledigt')),
  due_date date,
  estimated_minutes int check (estimated_minutes >= 0),
  notes text not null default '',
  is_submission boolean not null default false,
  recurrence text not null default 'none' check (recurrence in ('none','weekly')),
  archived boolean not null default false,
  completed_at timestamptz,
  reminder_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (module_id, user_id) references public.modules (id, user_id) on delete set null (module_id)
);

create table public.subtasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  task_id uuid not null,
  title text not null,
  done boolean not null default false,
  position int not null default 0,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (task_id, user_id) references public.tasks (id, user_id) on delete cascade
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  module_id uuid,
  title text not null,
  type text not null default 'persoenlich' check (type in ('vorlesung','uebung','tutorium','abgabe','klausur','lernsession','persoenlich')),
  start_at timestamptz not null,
  end_at timestamptz not null,
  location text not null default '',
  lecturer text not null default '',
  recurrence text not null default 'none' check (recurrence in ('none','weekly')),
  recurrence_until date,
  notes text not null default '',
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  check (end_at > start_at),
  foreign key (module_id, user_id) references public.modules (id, user_id) on delete set null (module_id)
);

create table public.exams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  module_id uuid,
  title text not null,
  date timestamptz not null,
  exam_type text not null default 'klausur' check (exam_type in ('klausur','muendlich','projekt','hausarbeit')),
  room text not null default '',
  topics text not null default '',
  progress int not null default 0 check (progress between 0 and 100),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (module_id, user_id) references public.modules (id, user_id) on delete set null (module_id)
);

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  module_id uuid,
  title text not null default '',
  content text not null default '',
  tags text[] not null default '{}',
  pinned boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (module_id, user_id) references public.modules (id, user_id) on delete set null (module_id)
);

-- Knowledge base (phase 3) ---------------------------------------------------
create table public.knowledge_pages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  module_id uuid,
  parent_id uuid,
  title text not null,
  content text not null default '',
  kind text not null default 'seite' check (kind in ('seite','zusammenfassung','definition','code','formel','pruefung','thema')),
  status text not null default 'nicht_gelernt' check (status in ('nicht_gelernt','grundkenntnisse','in_bearbeitung','gut_verstanden','pruefungssicher')),
  position int not null default 0,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (module_id, user_id) references public.modules (id, user_id) on delete set null (module_id),
  foreign key (parent_id, user_id) references public.knowledge_pages (id, user_id) on delete set null (parent_id)
);

create table public.knowledge_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  source_id uuid not null,
  target_id uuid not null,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source_id, target_id),
  foreign key (source_id, user_id) references public.knowledge_pages (id, user_id) on delete cascade,
  foreign key (target_id, user_id) references public.knowledge_pages (id, user_id) on delete cascade
);

-- Learning system (phase 4) --------------------------------------------------
create table public.flashcards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  module_id uuid,
  page_id uuid,
  front text not null,
  back text not null,
  topic text not null default '',
  tags text[] not null default '{}',
  -- FSRS state
  due timestamptz not null default now(),
  stability double precision not null default 0,
  difficulty double precision not null default 0,
  reps int not null default 0,
  lapses int not null default 0,
  state int not null default 0,
  last_review timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (module_id, user_id) references public.modules (id, user_id) on delete set null (module_id),
  foreign key (page_id, user_id) references public.knowledge_pages (id, user_id) on delete set null (page_id)
);

create table public.flashcard_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  flashcard_id uuid not null,
  rating int not null check (rating between 1 and 4),
  reviewed_at timestamptz not null default now(),
  elapsed_days double precision not null default 0,
  scheduled_days double precision not null default 0,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (flashcard_id, user_id) references public.flashcards (id, user_id) on delete cascade
);

create table public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  module_id uuid,
  task_id uuid,
  started_at timestamptz not null default now(),
  duration_minutes int not null check (duration_minutes between 0 and 1440),
  kind text not null default 'frei' check (kind in ('pomodoro','frei')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (module_id, user_id) references public.modules (id, user_id) on delete set null (module_id),
  foreign key (task_id, user_id) references public.tasks (id, user_id) on delete set null (task_id)
);

create table public.learning_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  module_id uuid,
  semester_id uuid,
  title text not null,
  target_date date,
  progress int not null default 0 check (progress between 0 and 100),
  achieved_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (module_id, user_id) references public.modules (id, user_id) on delete set null (module_id),
  foreign key (semester_id, user_id) references public.semesters (id, user_id) on delete set null (semester_id)
);

-- Development (phase 5) ------------------------------------------------------
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  module_id uuid,
  name text not null,
  description text not null default '',
  status text not null default 'geplant' check (status in ('geplant','aktiv','pausiert','abgeschlossen')),
  priority text not null default 'mittel' check (priority in ('niedrig','mittel','hoch','dringend')),
  deadline date,
  team text[] not null default '{}',
  github_url text check (github_url is null or github_url ~ '^https://github\.com/'),
  documentation text not null default '',
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (module_id, user_id) references public.modules (id, user_id) on delete set null (module_id)
);

create table public.milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id uuid not null,
  title text not null,
  due_date date,
  done boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (project_id, user_id) references public.projects (id, user_id) on delete cascade
);

create table public.code_snippets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  module_id uuid,
  title text not null,
  language text not null default 'text',
  code text not null default '',
  description text not null default '',
  tags text[] not null default '{}',
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (module_id, user_id) references public.modules (id, user_id) on delete set null (module_id)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null,
  title text not null,
  body text not null default '',
  href text not null default '/',
  read_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  theme text not null default 'dark' check (theme in ('dark','light')),
  pomodoro_work int not null default 25,
  pomodoro_short_break int not null default 5,
  pomodoro_long_break int not null default 15,
  daily_study_goal_minutes int not null default 120,
  email_notifications boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- RAG: text chunks of documents/notes with embeddings (phase 5) --------------
create table public.document_chunks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  document_id uuid,
  note_id uuid,
  chunk_index int not null,
  content text not null,
  embedding vector(1536),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (document_id, user_id) references public.documents (id, user_id) on delete cascade,
  foreign key (note_id, user_id) references public.notes (id, user_id) on delete cascade,
  check ((document_id is null) <> (note_id is null))
);
create index on public.document_chunks using hnsw (embedding vector_cosine_ops);

-- Indexes on the hot foreign keys
create index on public.modules (user_id, status);
create index on public.tasks (user_id, status, due_date);
create index on public.events (user_id, start_at);
create index on public.documents (user_id, module_id);
create index on public.notes (user_id, updated_at desc);
create index on public.flashcards (user_id, due);
create index on public.study_sessions (user_id, started_at);

-- Triggers + RLS for every table ---------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'users','semesters','modules','lectures','folders','documents','tasks','subtasks','events','exams','notes',
    'knowledge_pages','knowledge_links','flashcards','flashcard_reviews','study_sessions','learning_goals',
    'projects','milestones','code_snippets','notifications','user_settings','document_chunks'
  ] loop
    execute format('create trigger touch before update on public.%I for each row execute function public.touch_updated_at()', t);
    execute format('alter table public.%I enable row level security', t);
    if t = 'users' then
      execute 'create policy own on public.users for all to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()))';
    else
      execute format('create policy own on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    end if;
  end loop;
end $$;

create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Vector search limited to the calling user (RLS applies; security invoker)
create or replace function public.match_chunks(query_embedding vector(1536), match_count int default 8)
returns table (id uuid, document_id uuid, note_id uuid, content text, similarity double precision)
language sql stable security invoker as $$
  select c.id, c.document_id, c.note_id, c.content, 1 - (c.embedding <=> query_embedding) as similarity
  from public.document_chunks c
  where c.embedding is not null
  order by c.embedding <=> query_embedding
  limit least(match_count, 50);
$$;

-- Storage: private bucket, every user only sees files under "<user_id>/…" ------
insert into storage.buckets (id, name, public, file_size_limit)
values ('documents', 'documents', false, 52428800)
on conflict (id) do nothing;

create policy "documents: own read" on storage.objects for select to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "documents: own insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "documents: own update" on storage.objects for update to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "documents: own delete" on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = (select auth.uid())::text);
