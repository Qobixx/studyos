-- StudyOS phase 4: learning system (flashcard types, focus notes, daily planner).
-- Run after 0001_init.sql.

-- Flashcards: question type for the quiz mode, MC options and the full FSRS card state.
alter table public.flashcards
  add column kind text not null default 'basic' check (kind in ('basic','mc','wahr_falsch','luecke','code')),
  add column options text[] not null default '{}',
  add column scheduled_days double precision not null default 0,
  add column learning_steps int not null default 0;

create index on public.flashcard_reviews (user_id, reviewed_at);

-- Notes written during a focus session.
alter table public.study_sessions add column notes text not null default '';

-- Daily planner: time blocks on a day (tasks, study blocks, breaks).
create table public.plan_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  start_minute int not null check (start_minute between 0 and 1439),
  duration_minutes int not null default 45 check (duration_minutes between 5 and 720),
  kind text not null default 'lernen' check (kind in ('aufgabe','lernen','pause')),
  title text not null,
  task_id uuid,
  module_id uuid,
  page_id uuid,
  done boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (task_id, user_id) references public.tasks (id, user_id) on delete cascade,
  foreign key (module_id, user_id) references public.modules (id, user_id) on delete set null (module_id),
  foreign key (page_id, user_id) references public.knowledge_pages (id, user_id) on delete set null (page_id)
);
create index on public.plan_items (user_id, date);

create trigger touch before update on public.plan_items for each row execute function public.touch_updated_at();
alter table public.plan_items enable row level security;
create policy own on public.plan_items for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
