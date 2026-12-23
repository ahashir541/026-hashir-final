-- Extra fields: a checklist, minutes of focused work, and when the task was finished.
alter table public.tasks
  add column steps jsonb not null default '[]' check (jsonb_typeof(steps) = 'array'),
  add column focus_minutes integer not null default 0 check (focus_minutes between 0 and 100000),
  add column completed_at timestamptz;

update public.tasks set completed_at = updated_at where status = 'Done';

-- The database records the finishing time itself, so it is right whichever way the status changes.
create function public.set_completed_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'Pending' then
    new.completed_at = null;
  elsif tg_op = 'INSERT' or old.status <> 'Done' then
    new.completed_at = now();
  end if;
  return new;
end $$;
revoke all on function public.set_completed_at() from public, anon, authenticated;
create trigger tasks_completed_at before insert or update of status on public.tasks
  for each row execute function public.set_completed_at();
