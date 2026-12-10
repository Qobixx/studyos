-- StudyOS phase 5: projects link to tasks, notes, files and snippets; milestones get an order.
-- Run after 0002_learning.sql.

alter table public.tasks add column project_id uuid;
alter table public.tasks add foreign key (project_id, user_id) references public.projects (id, user_id) on delete set null (project_id);
create index on public.tasks (user_id, project_id);

alter table public.notes add column project_id uuid;
alter table public.notes add foreign key (project_id, user_id) references public.projects (id, user_id) on delete set null (project_id);

alter table public.documents add column project_id uuid;
alter table public.documents add foreign key (project_id, user_id) references public.projects (id, user_id) on delete set null (project_id);

alter table public.code_snippets add column project_id uuid;
alter table public.code_snippets add foreign key (project_id, user_id) references public.projects (id, user_id) on delete set null (project_id);

alter table public.milestones add column position int not null default 0;

-- Final grade of a finished module (German scale 1.0–5.0), used for the semester overview.
alter table public.modules add column grade numeric(2,1) check (grade is null or grade between 1.0 and 5.0);
