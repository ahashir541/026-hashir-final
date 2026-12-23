-- Any student, any university: a profile, courses, papers, and work imported from outside.
create table public.student_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  university text not null default '' check (char_length(university) <= 120),
  program text not null default '' check (char_length(program) <= 120),
  semester text not null default '' check (char_length(semester) <= 40),
  calendar_secret text,  -- encrypted calendar link
  google_secret text,    -- encrypted Google refresh token
  synced_at timestamptz
);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  code text not null default '' check (char_length(code) <= 30),
  teacher text not null default '' check (char_length(teacher) <= 80),
  color text not null default 'sky' check (color in ('sky', 'coral', 'lime', 'violet', 'amber', 'pink')),
  external_id text,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  unique (user_id, external_id)
);

alter table public.tasks
  add column kind text not null default 'Assignment' check (kind in ('Assignment', 'Quiz', 'Paper', 'Project', 'Other')),
  add column course_id uuid,
  add column readiness integer check (readiness between 0 and 100),
  add column readiness_at timestamptz,
  add column source text check (source in ('classroom', 'calendar')),
  add column external_id text,
  add column link text not null default '',
  add column dismissed boolean not null default false, -- imported work the student removed must not come back
  add constraint tasks_course_needs_owner check (course_id is null or user_id is not null),
  -- A task can only use a course of the same student.
  add constraint tasks_course_fkey foreign key (course_id, user_id) references public.courses (id, user_id) on delete set null (course_id),
  add constraint tasks_external_key unique (user_id, external_id);

alter table public.student_profiles enable row level security;
alter table public.courses enable row level security;
revoke all on public.student_profiles, public.courses from anon, authenticated;
grant all on public.student_profiles, public.courses to service_role;
