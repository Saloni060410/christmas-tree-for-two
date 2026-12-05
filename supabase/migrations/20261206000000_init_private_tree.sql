-- Christmas tree for two: schema, signup guard, reveal lock and row level security.
--
-- Privacy model
--   * Only two allow-listed emails can ever create an account.
--   * Both people can see every ornament (slot, type, colour, whether it carries a wish).
--   * The text of a wish or letter lives in a separate table. Its author can always read it.
--     The other person can read it only once now() >= settings.reveal_at. The check runs
--     in Postgres, so a changed browser clock or a modified client cannot bypass it.

create type public.member_role as enum ('S', 'G');

-- One row. reveal_at defaults to 25 Dec 2026, 00:00 India time. Change it with SQL if needed.
create table public.settings (
  id int primary key default 1 check (id = 1),
  reveal_at timestamptz not null default timestamptz '2026-12-25 00:00:00+05:30'
);
insert into public.settings (id) values (1);

-- Emails allowed to sign up. No API access (RLS on, no policies). Fill in from the SQL editor.
create table public.allowed_emails (
  email text primary key check (email = lower(email)),
  role public.member_role not null unique
);

create table public.members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role public.member_role not null unique
);

create table public.ornaments (
  id uuid primary key default gen_random_uuid(),
  slot smallint not null unique check (slot between 0 and 49),
  owner_id uuid not null references auth.users (id) on delete cascade,
  placed_by public.member_role not null,
  kind text not null check (kind ~ '^[a-z0-9-]{1,32}$'),
  color text check (color is null or color ~ '^#[0-9a-fA-F]{6}$'),
  has_wish boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index ornaments_one_letter_per_owner on public.ornaments (owner_id) where kind = 'letter';
create index ornaments_owner_idx on public.ornaments (owner_id);

create table public.ornament_notes (
  ornament_id uuid primary key references public.ornaments (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  updated_at timestamptz not null default now()
);
create index ornament_notes_owner_idx on public.ornament_notes (owner_id);

-- Helpers -------------------------------------------------------------------------------------

create function public.is_member() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.members where user_id = (select auth.uid())) $$;

create function public.is_revealed() returns boolean
language sql stable security definer set search_path = ''
as $$ select now() >= (select reveal_at from public.settings where id = 1) $$;

-- Server clock, reveal time and the caller's role, so the UI never trusts the browser clock.
create function public.get_state() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'now', now(),
    'reveal_at', (select reveal_at from public.settings where id = 1),
    'role', (select role from public.members where user_id = (select auth.uid()))
  )
$$;

-- Signup guard --------------------------------------------------------------------------------

create function public.guard_signup() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.allowed_emails where email = lower(new.email)) then
    raise exception 'This tree is private.' using errcode = '42501';
  end if;
  return new;
end $$;

create trigger guard_signup before insert on auth.users
  for each row execute function public.guard_signup();

create function public.register_member() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.members (user_id, role)
  select new.id, a.role from public.allowed_emails a where a.email = lower(new.email)
  on conflict do nothing;
  return new;
end $$;

create trigger register_member after insert on auth.users
  for each row execute function public.register_member();

-- Ornament triggers ---------------------------------------------------------------------------

create function public.ornaments_before_write() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.owner_id := auth.uid();
    select role into new.placed_by from public.members where user_id = auth.uid();
    if new.placed_by is null then
      raise exception 'Not a member of this tree.' using errcode = '42501';
    end if;
    new.has_wish := false;
  elsif (old.kind = 'letter') <> (new.kind = 'letter') then
    raise exception 'A letter ornament cannot change type.';
  end if;
  return new;
end $$;

create trigger ornaments_before_write before insert or update on public.ornaments
  for each row execute function public.ornaments_before_write();

create function public.notes_before_write() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    select o.owner_id into new.owner_id from public.ornaments o where o.id = new.ornament_id;
    if new.owner_id is distinct from auth.uid() then
      raise exception 'Not your ornament.' using errcode = '42501';
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;

create trigger notes_before_write before insert or update on public.ornament_notes
  for each row execute function public.notes_before_write();

-- Keeps ornaments.has_wish in step with the note table so the glow cannot lie.
create function public.notes_sync_wish() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    update public.ornaments set has_wish = false where id = old.ornament_id;
  else
    update public.ornaments set has_wish = true where id = new.ornament_id;
  end if;
  return null;
end $$;

create trigger notes_sync_wish after insert or delete on public.ornament_notes
  for each row execute function public.notes_sync_wish();

-- Row level security --------------------------------------------------------------------------

alter table public.settings enable row level security;
alter table public.allowed_emails enable row level security;
alter table public.members enable row level security;
alter table public.ornaments enable row level security;
alter table public.ornament_notes enable row level security;

create policy members_read on public.members
  for select to authenticated using (public.is_member());

create policy ornaments_read on public.ornaments
  for select to authenticated using (public.is_member());
create policy ornaments_insert on public.ornaments
  for insert to authenticated
  with check (public.is_member() and owner_id = (select auth.uid()));
create policy ornaments_update on public.ornaments
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
-- After the reveal, ornaments that carry a wish are frozen so nobody can erase one.
create policy ornaments_delete on public.ornaments
  for delete to authenticated
  using (owner_id = (select auth.uid()) and (not has_wish or not public.is_revealed()));

create policy notes_read on public.ornament_notes
  for select to authenticated
  using (public.is_member() and (owner_id = (select auth.uid()) or public.is_revealed()));
create policy notes_insert on public.ornament_notes
  for insert to authenticated
  with check (owner_id = (select auth.uid()) and not public.is_revealed());
create policy notes_update on public.ornament_notes
  for update to authenticated
  using (owner_id = (select auth.uid()) and not public.is_revealed())
  with check (owner_id = (select auth.uid()) and not public.is_revealed());
create policy notes_delete on public.ornament_notes
  for delete to authenticated
  using (owner_id = (select auth.uid()) and not public.is_revealed());

-- Privileges: nothing for anon, narrow column grants for members -------------------------------

revoke all on public.settings, public.allowed_emails, public.members,
              public.ornaments, public.ornament_notes from anon, authenticated;

grant select on public.members, public.ornaments, public.ornament_notes to authenticated;
grant insert (slot, kind, color) on public.ornaments to authenticated;
grant update (slot, kind, color) on public.ornaments to authenticated;
grant delete on public.ornaments to authenticated;
grant insert (ornament_id, body) on public.ornament_notes to authenticated;
grant update (body) on public.ornament_notes to authenticated;
grant delete on public.ornament_notes to authenticated;

revoke execute on function
  public.is_member(), public.is_revealed(), public.get_state(),
  public.guard_signup(), public.register_member(),
  public.ornaments_before_write(), public.notes_before_write(), public.notes_sync_wish()
from public, anon, authenticated;
grant execute on function public.is_member(), public.is_revealed(), public.get_state() to authenticated;

-- Live updates when the other person places an ornament (respects RLS).
alter publication supabase_realtime add table public.ornaments;
