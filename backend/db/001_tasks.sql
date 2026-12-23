-- Only the Express API may use this table: row level security is on and there are no public policies.
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade, -- empty = shared guest list
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '' check (char_length(description) <= 1000),
  priority text not null default 'Medium' check (priority in ('Low', 'Medium', 'High')),
  due_date date not null,
  status text not null default 'Pending' check (status in ('Pending', 'Done')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index tasks_user_due_idx on public.tasks (user_id, due_date);
alter table public.tasks enable row level security;
revoke all on public.tasks from anon, authenticated;
grant all on public.tasks to service_role;
