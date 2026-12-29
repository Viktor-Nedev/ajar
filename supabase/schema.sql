-- Ajar: accounts, homes, families, classes and the game of the day.
-- Paste the whole file into the SQL editor of a new Supabase project and press Run. It can be run again.
--
-- Two rules hold everywhere:
--   1. A row can be read by its owner and, where it says so, by the people of the same family or class. Nobody else.
--   2. Strangers never see free text. In public a person is three numbers (a nickname made of ready words) and a drawn face.

create extension if not exists pgcrypto with schema extensions;

-- ------------------------------------------------------------------ tables

create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null default '' check (char_length(name) <= 24),            -- only for the own family
  nick smallint[] not null default '{0,0,1}' check (cardinality(nick) = 3 and array_position(nick, null) is null and 0 <= all (nick) and 99 >= all (nick)),
  avatar smallint[] not null default '{}' check (cardinality(avatar) <= 16 and array_position(avatar, null) is null and 0 <= all (avatar) and 99 >= all (avatar)),
  pins text[] not null default '{}' check (pins <@ array['window', 'bell', 'cot', 'book', 'pigeon', 'cup', 'home', 'day']),
  created_at timestamptz not null default now()
);

-- Rooms, answers and the diary. A row exists only while its owner wants to carry the home to another device.
create table if not exists public.homes (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  data jsonb not null check (char_length(data::text) < 60000),
  updated_at timestamptz not null default now()
);

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('home', 'class')),
  name text not null check (char_length(name) between 1 and 30),
  owner uuid not null references auth.users on delete cascade,
  code text unique,
  code_until timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.members (
  group_id uuid not null references public.groups on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index if not exists members_user on public.members (user_id);

-- "I did it": somebody opened a window.
create table if not exists public.airings (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  group_id uuid references public.groups on delete set null,
  room text not null check (room in ('study', 'child', 'bedroom', 'kitchen', 'living', 'class')),
  what text not null check (what in ('burst', 'ajar', 'open', 'shut')),
  co2 int check (co2 between 300 and 10000),
  at timestamptz not null default now()
);
create unique index if not exists airings_once on public.airings (user_id, at, room); -- a second try after a lost answer changes nothing
create index if not exists airings_user on public.airings (user_id, at desc);
create index if not exists airings_group on public.airings (group_id, at desc);

-- Where a phone can be rung, and when. No reason is kept, only the hour and the room.
create table if not exists public.pushes (
  endpoint text primary key check (char_length(endpoint) < 900 and endpoint ~ '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)*(push\.services\.mozilla|push\.apple|notify\.windows)\.com)/'), -- only the push services of the browsers
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  p256dh text not null check (char_length(p256dh) < 200),
  auth text not null check (char_length(auth) < 100),
  seen_at timestamptz not null default now()
);
create index if not exists pushes_user on public.pushes (user_id);

create table if not exists public.bells (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  at timestamptz not null,
  room text not null check (room in ('study', 'child', 'bedroom', 'kitchen', 'living', 'class')),
  what text not null check (what in ('burst', 'ajar', 'open', 'shut', 'last', 'ring', 'test')),
  by_name text check (char_length(by_name) <= 24),                             -- who rang, inside a family
  by_user uuid references auth.users on delete cascade,
  sent_at timestamptz
);
create index if not exists bells_due on public.bells (at) where sent_at is null;
create index if not exists bells_user on public.bells (user_id);

create table if not exists public.scores (
  day date not null,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  points smallint not null check (points between 0 and 130),
  at timestamptz not null default now(),
  primary key (day, user_id)
);
create index if not exists scores_day on public.scores (day, points desc, at);

-- Wrong codes are counted, so that nobody can guess their way into a family.
create table if not exists public.tries (
  user_id uuid not null references auth.users on delete cascade,
  at timestamptz not null default now()
);
create index if not exists tries_user on public.tries (user_id, at desc);

-- ------------------------------------------------------------------ who may read what

-- Asked inside the rules below. It runs with the rights of its owner, or the rule on `members` would ask itself.
create or replace function public.in_group(g uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members m where m.group_id = g and m.user_id = (select auth.uid()));
$$;

create or replace function public.airings_today() returns bigint
language sql stable security definer set search_path = '' as $$
  select count(*) from public.airings a where a.user_id = (select auth.uid()) and a.at > now() - interval '1 day';
$$;

alter table public.profiles enable row level security;
alter table public.homes    enable row level security;
alter table public.groups   enable row level security;
alter table public.members  enable row level security;
alter table public.airings  enable row level security;
alter table public.pushes   enable row level security;
alter table public.bells    enable row level security;
alter table public.scores   enable row level security;
alter table public.tries    enable row level security;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for all to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists "own home" on public.homes;
create policy "own home" on public.homes for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "groups of mine" on public.groups;
create policy "groups of mine" on public.groups for select to authenticated using (public.in_group(id));

drop policy if exists "people of my groups" on public.members;
create policy "people of my groups" on public.members for select to authenticated using (public.in_group(group_id));

drop policy if exists "read airings" on public.airings;
create policy "read airings" on public.airings for select to authenticated
  using (user_id = (select auth.uid()) or (group_id is not null and public.in_group(group_id)));
drop policy if exists "write airings" on public.airings;
create policy "write airings" on public.airings for insert to authenticated
  with check (user_id = (select auth.uid()) and (group_id is null or public.in_group(group_id))
    and at between now() - interval '2 days' and now() + interval '5 minutes' and public.airings_today() < 60);
drop policy if exists "take back airings" on public.airings;
create policy "take back airings" on public.airings for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists "own phones" on public.pushes;
create policy "own phones" on public.pushes for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "own bells" on public.bells;
create policy "own bells" on public.bells for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "own scores" on public.scores;
create policy "own scores" on public.scores for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "one try a day" on public.scores;
create policy "one try a day" on public.scores for insert to authenticated
  with check (user_id = (select auth.uid()) and day between (now() at time zone 'utc')::date - 1 and (now() at time zone 'utc')::date + 1);

-- What the browser may even try. Everything else goes through the functions.
revoke all on public.profiles, public.homes, public.groups, public.members, public.airings, public.pushes, public.bells, public.scores, public.tries from anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.homes, public.pushes to authenticated;
grant select (id, kind, name, owner, created_at) on public.groups to authenticated; -- the code is only for the owner, see code_of
grant select on public.members, public.bells to authenticated;
grant select, insert, delete on public.airings to authenticated;
grant select, insert on public.scores to authenticated;

-- ------------------------------------------------------------------ families and classes

-- Eight letters and digits without the ones that look alike.
create or replace function public.fresh_code() returns text
language sql volatile set search_path = '' as $$
  select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + get_byte(b, i) % 31, 1), '')
  from (select extensions.gen_random_bytes(8) as b) x, generate_series(0, 7) i;
$$;

create or replace function public.make_group(kind text, name text) returns public.groups
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); g public.groups;
begin
  if me is null then raise exception 'sign in first'; end if;
  if (select count(*) from public.groups x where x.owner = me) >= 5 then raise exception 'five groups are the most'; end if;
  insert into public.groups (kind, name, owner, code, code_until)
    values (make_group.kind, trim(make_group.name), me, public.fresh_code(), now() + interval '7 days') returning * into g;
  insert into public.members (group_id, user_id) values (g.id, me);
  return g;
end $$;

create or replace function public.new_code(g uuid) returns public.groups
language plpgsql security definer set search_path = '' as $$
declare x public.groups;
begin
  update public.groups set code = public.fresh_code(), code_until = now() + interval '7 days'
    where id = g and owner = auth.uid() returning * into x;
  if x.id is null then raise exception 'only the owner can do this'; end if;
  return x;
end $$;

create or replace function public.code_of(g uuid) returns table (code text, code_until timestamptz)
language sql stable security definer set search_path = '' as $$
  select x.code, x.code_until from public.groups x where x.id = g and x.owner = (select auth.uid()) and x.code_until > now();
$$;

-- Returns nothing for a wrong or an old code. It must not fail loudly, or the count of tries would be rolled back.
create or replace function public.join_group(code text) returns setof public.groups
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); g public.groups; clean text := upper(regexp_replace(coalesce(join_group.code, ''), '[^A-Za-z0-9]', '', 'g'));
begin
  if me is null then raise exception 'sign in first'; end if;
  perform pg_advisory_xact_lock(hashtextextended(me::text, 7));
  if (select count(*) from public.tries t where t.user_id = me and t.at > now() - interval '1 hour') >= 10 then raise exception 'too many tries'; end if;
  select * into g from public.groups x where x.code = clean and x.code_until > now();
  if g.id is null then insert into public.tries (user_id) values (me); return; end if;
  if (select count(*) from public.members m where m.group_id = g.id) >= 40 then raise exception 'the group is full'; end if;
  if (select count(*) from public.members m where m.user_id = me) >= 10 then raise exception 'ten groups are the most'; end if;
  insert into public.members (group_id, user_id) values (g.id, me) on conflict do nothing;
  if g.owner <> me then g.code := null; g.code_until := null; end if;
  return next g;
end $$;

-- `who` leaves, or the owner sends them away. A group without its owner is closed.
create or replace function public.leave_group(g uuid, who uuid default auth.uid()) returns void
language plpgsql security definer set search_path = '' as $$
declare boss uuid;
begin
  select owner into boss from public.groups where id = g;
  if auth.uid() is null or (who <> auth.uid() and boss is distinct from auth.uid()) then raise exception 'not allowed'; end if;
  if who = boss then delete from public.groups where id = g; return; end if;
  update public.airings set group_id = null where group_id = g and user_id = who; -- what they did goes with them
  delete from public.members where group_id = g and user_id = who;
end $$;

-- The people of one group. In a class everybody is only a nickname, also for the teacher.
create or replace function public.people(g uuid) returns table (id uuid, name text, nick smallint[], avatar smallint[], owner boolean)
language sql stable security definer set search_path = '' as $$
  select p.id, case when x.kind = 'home' or p.id = (select auth.uid()) then p.name else '' end, p.nick, p.avatar, x.owner = p.id
  from public.members m join public.groups x on x.id = m.group_id join public.profiles p on p.id = m.user_id
  where m.group_id = g and public.in_group(g) order by m.joined_at;
$$;

-- ------------------------------------------------------------------ the bell

-- The next days, worked out in the browser: [{"at": "...", "room": "bedroom", "what": "burst"}, ...]. Replaces what was there.
create or replace function public.set_bells(list jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); n int;
begin
  if me is null then raise exception 'sign in first'; end if;
  if jsonb_typeof(list) <> 'array' or jsonb_array_length(list) > 80 then raise exception 'too many bells'; end if;
  delete from public.bells b where b.user_id = me and b.sent_at is null and b.what not in ('ring', 'test');
  insert into public.bells (user_id, at, room, what)
    select me, x.at, x.room, x.what from jsonb_to_recordset(list) as x(at timestamptz, room text, what text)
    where x.what in ('burst', 'ajar', 'open', 'shut', 'last') and x.at between now() - interval '1 minute' and now() + interval '6 days';
  get diagnostics n = row_count;
  return n;
end $$;

-- Ring at somebody of the own family. Once in ten minutes, and never in a class.
create or replace function public.ring(who uuid, g uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if not public.in_group(g) or who = me
    or not exists (select 1 from public.members m join public.groups x on x.id = m.group_id where m.group_id = g and m.user_id = who and x.kind = 'home') then raise exception 'not allowed'; end if;
  perform pg_advisory_xact_lock(hashtextextended(me::text, 8));
  if exists (select 1 from public.bells b where b.user_id = who and b.by_user = me and b.at > now() - interval '10 minutes') then return false; end if;
  insert into public.bells (user_id, at, room, what, by_name, by_user)
    values (who, now(), 'living', 'ring', (select p.name from public.profiles p where p.id = me), me);
  return true;
end $$;

-- "Let me hear it": rings at the own phones within a minute. Not more than three times in ten minutes.
create or replace function public.ring_me() returns boolean
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'sign in first'; end if;
  if (select count(*) from public.bells b where b.user_id = me and b.what = 'test' and b.at > now() - interval '10 minutes') >= 3 then return false; end if;
  insert into public.bells (user_id, at, room, what) values (me, now(), 'living', 'test');
  return true;
end $$;

-- For the function that rings (supabase/functions/bell). Every bell is handed out once, and a late one is not rung at all.
create or replace function public.take_bells() returns table (id bigint, room text, what text, by_name text, phones jsonb)
language sql volatile security definer set search_path = '' as $$
  with due as (
    update public.bells b set sent_at = now()
    where b.id in (select x.id from public.bells x where x.sent_at is null and x.at <= now() order by x.at limit 100 for update skip locked)
    returning b.id, b.user_id, b.room, b.what, b.by_name, b.at)
  select d.id, d.room, d.what, d.by_name, (select jsonb_agg(jsonb_build_object('endpoint', p.endpoint, 'p256dh', p.p256dh, 'auth', p.auth)) from public.pushes p where p.user_id = d.user_id)
  from due d where d.at > now() - interval '40 minutes';
$$;
create or replace function public.drop_phone(gone text) returns void
language sql volatile security definer set search_path = '' as $$ delete from public.pushes where endpoint = gone; $$;

-- ------------------------------------------------------------------ the game of the day

-- Nicknames, faces and points. Nobody learns who is behind them.
create or replace function public.top_scores(d date) returns table (place bigint, nick smallint[], avatar smallint[], points smallint, me boolean, players bigint)
language sql stable security definer set search_path = '' as $$
  with ranked as (
    select s.user_id, s.points, rank() over (order by s.points desc) as place, row_number() over (order by s.points desc, s.at) as line, count(*) over () as players
    from public.scores s where s.day = d)
  select r.place, coalesce(p.nick, '{0,0,1}'), coalesce(p.avatar, '{}'), r.points, r.user_id is not distinct from (select auth.uid()), r.players
  from ranked r left join public.profiles p on p.id = r.user_id
  where r.line <= 20 or r.user_id = (select auth.uid()) order by r.line;
$$;

-- ------------------------------------------------------------------ leaving, and staying awake

create or replace function public.delete_me() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;

create or replace function public.ping() returns int language sql stable set search_path = '' as $$ select 1; $$;

revoke execute on function public.in_group(uuid), public.airings_today(), public.fresh_code(), public.make_group(text, text), public.new_code(uuid), public.code_of(uuid), public.join_group(text),
  public.leave_group(uuid, uuid), public.people(uuid), public.set_bells(jsonb), public.ring(uuid, uuid), public.ring_me(), public.top_scores(date), public.delete_me(), public.ping(), public.take_bells(), public.drop_phone(text) from public, anon, authenticated;
grant execute on function public.in_group(uuid), public.airings_today(), public.make_group(text, text), public.new_code(uuid), public.code_of(uuid), public.join_group(text), public.leave_group(uuid, uuid),
  public.people(uuid), public.set_bells(jsonb), public.ring(uuid, uuid), public.ring_me(), public.delete_me() to authenticated;
grant execute on function public.top_scores(date), public.ping() to anon, authenticated;
grant execute on function public.take_bells(), public.drop_phone(text) to service_role; -- never to a browser

-- A family sees an airing, and somebody new at the door, the moment it happens.
do $$ declare x text; begin
  foreach x in array array['airings', 'members'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = x) then
      execute format('alter publication supabase_realtime add table public.%I', x);
    end if;
  end loop;
end $$;

select 'Ajar is ready' as status;
