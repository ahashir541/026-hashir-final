-- A routine for a period such as the winter vacation: day and night timings, targets, and daily progress.
create table public.plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  start_date date not null,
  end_date date not null,
  blocks jsonb not null default '[]' check (jsonb_typeof(blocks) = 'array'),
  goals jsonb not null default '[]' check (jsonb_typeof(goals) = 'array'),
  created_at timestamptz not null default now(),
  check (end_date >= start_date and end_date - start_date <= 366)
);
create index plans_user_idx on public.plans (user_id, start_date);
-- One row for each item and day, so two devices never overwrite each other.
create table public.plan_progress (
  plan_id uuid not null references public.plans (id) on delete cascade,
  item uuid not null,
  day date not null,
  amount numeric(8, 2) not null check (amount >= 0),
  primary key (plan_id, item, day)
);
alter table public.plans enable row level security;
alter table public.plan_progress enable row level security;
revoke all on public.plans, public.plan_progress from anon, authenticated;
grant all on public.plans, public.plan_progress to service_role;
