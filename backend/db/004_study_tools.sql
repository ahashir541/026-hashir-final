-- Class times, attendance and marks for courses; marks and repeating for tasks.
alter table public.courses
  add column meetings jsonb not null default '[]' check (jsonb_typeof(meetings) = 'array'),
  add column target integer check (target between 0 and 100),
  add column attended integer not null default 0 check (attended between 0 and 1000),
  add column missed integer not null default 0 check (missed between 0 and 1000);
alter table public.tasks
  add column score numeric(5, 2) check (score between 0 and 100),
  add column weight numeric(5, 2) check (weight between 0 and 100),
  add column repeats text not null default 'Never' check (repeats in ('Never', 'Daily', 'Weekly', 'Monthly'));
