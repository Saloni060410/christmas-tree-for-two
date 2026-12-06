-- Shared look of the tree: which string of lights it wears and what stands at its foot.
--
-- One row that both people can read and change. These are plain choices (a short name each), not
-- private content, so there is no reveal lock. The client treats an unknown name as "off", which
-- lets new options be added later without a migration.

create table public.tree_style (
  id int primary key default 1 check (id = 1),
  lights text not null default 'off' check (lights ~ '^[a-z0-9-]{1,24}$'),
  foot text not null default 'off' check (foot ~ '^[a-z0-9-]{1,24}$'),
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);
insert into public.tree_style (id) values (1);

create function public.tree_style_before_update() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  new.id := 1;
  new.updated_by := auth.uid();
  new.updated_at := now();
  return new;
end $$;

create trigger tree_style_before_update before update on public.tree_style
  for each row execute function public.tree_style_before_update();

alter table public.tree_style enable row level security;

create policy tree_style_read on public.tree_style
  for select to authenticated using (public.is_member());
create policy tree_style_update on public.tree_style
  for update to authenticated
  using (public.is_member())
  with check (public.is_member());

-- Nothing for anon. Members read the row and change only the two choices.
revoke all on public.tree_style from anon, authenticated;
grant select on public.tree_style to authenticated;
grant update (lights, foot) on public.tree_style to authenticated;

revoke execute on function public.tree_style_before_update() from public, anon, authenticated;

-- Live updates when the other person changes the lights or the foot decoration.
alter publication supabase_realtime add table public.tree_style;
