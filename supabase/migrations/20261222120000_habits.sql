-- Habits module: exactly three habit slots, each counted per day or per week.
-- Ported from the "Três hábitos" widget. Days are calendar days in Europe/Berlin.

create table public.habit_slots (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  slot smallint not null check (slot between 0 and 2),
  name text not null check (name in ('Creatine', 'Read', 'Exercise', 'Water', 'Eat', 'Meditate')),
  goal smallint not null check (goal between 1 and 20),
  period text not null check (period in ('day', 'week')),
  updated_at timestamptz not null default now(),
  primary key (user_id, slot),
  -- Names are unique per user, so the three slots never show the same habit.
  -- Deferred, so two slots can swap names inside one transaction.
  constraint habit_slots_unique_name unique (user_id, name) deferrable initially deferred
);

-- Taps per habit and day. Keyed by habit name, not slot, so swapping a habit
-- away and back keeps its counts.
create table public.habit_counts (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  name text not null,
  count smallint not null check (count between 0 and 99),
  primary key (user_id, day, name)
);

-- The last 20 taps, newest last, so a tap can be undone.
create table public.habit_undo (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  name text not null,
  created_at timestamptz not null default now()
);
create index habit_undo_user_id_idx on public.habit_undo (user_id, id desc);

alter table public.habit_slots enable row level security;
alter table public.habit_counts enable row level security;
alter table public.habit_undo enable row level security;

create policy "own habit slots" on public.habit_slots
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own habit counts" on public.habit_counts
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own habit undo" on public.habit_undo
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Today's date in Berlin, the app's time zone for day and week boundaries.
create function public.habit_today() returns date
  language sql stable set search_path = ''
  as $$ select (now() at time zone 'Europe/Berlin')::date $$;

-- Adds 1 to a slot's habit for today (max 99), remembers the tap for undo
-- (last 20 only) and prunes counts older than 130 days.
create function public.habit_tap(p_slot smallint) returns void
  language plpgsql security invoker set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_today date := public.habit_today();
  v_name text;
begin
  if v_user is null then raise exception 'not authenticated'; end if;

  select name into v_name from public.habit_slots where user_id = v_user and slot = p_slot;
  if v_name is null then raise exception 'unknown habit slot'; end if;

  insert into public.habit_counts (user_id, day, name, count)
  values (v_user, v_today, v_name, 1)
  on conflict (user_id, day, name)
  do update set count = least(99, public.habit_counts.count + 1);

  insert into public.habit_undo (user_id, day, name) values (v_user, v_today, v_name);
  delete from public.habit_undo
  where user_id = v_user
    and id not in (select id from public.habit_undo where user_id = v_user order by id desc limit 20);

  delete from public.habit_counts where user_id = v_user and day < v_today - 130;
end;
$$;

-- Reverts the most recent remembered tap.
create function public.habit_undo_last() returns void
  language plpgsql security invoker set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_last public.habit_undo;
begin
  if v_user is null then raise exception 'not authenticated'; end if;

  delete from public.habit_undo
  where id = (select id from public.habit_undo where user_id = v_user order by id desc limit 1)
  returning * into v_last;
  if v_last.id is null then return; end if;

  update public.habit_counts set count = count - 1
  where user_id = v_user and day = v_last.day and name = v_last.name and count > 0;
end;
$$;

revoke execute on function public.habit_tap(smallint) from public, anon;
revoke execute on function public.habit_undo_last() from public, anon;
grant execute on function public.habit_tap(smallint) to authenticated;
grant execute on function public.habit_undo_last() to authenticated;
