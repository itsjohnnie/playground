-- Summer 2027 trip picker: Supabase schema.
-- Run once in the Supabase SQL editor (any project; it keeps to its own schema).
--
-- Privacy model
--   * Every table lives in the private schema `trip27`, which the API does not
--     expose, and has row level security on with no policies. The public anon
--     key cannot read or write any of it directly.
--   * The page talks to two functions only: public.trip27_board(key) and
--     public.trip27_vote(key, option, vote). Each household has its own secret
--     key (it travels in the link you send them). The functions look the key
--     up and return only what that household may see.
--   * Prices and host notes are returned only when the key belongs to the host.
--   * No trip content lives in the page's code: names, rooms and prices are
--     loaded from here (see seed.sql, which is kept out of the public repo).

create extension if not exists pgcrypto with schema extensions;
create schema if not exists trip27;
revoke all on schema trip27 from public, anon, authenticated;

create table if not exists trip27.households (
  id        text primary key,               -- 'j', 't', 'g', 'b'
  sort      int  not null default 0,
  a         text not null,                  -- first adult
  b         text not null,                  -- second adult
  kids      text[] not null default '{}',
  home      text,                           -- home city
  is_host   bool not null default false,
  key       uuid not null unique default gen_random_uuid()  -- secret link key
);

create table if not exists trip27.options (
  id        text primary key,               -- 'capjuluca'
  sort      int  not null default 0,
  name      text not null,
  bay       text not null,
  island    text not null,
  region    text not null,
  lat       double precision not null,
  lon       double precision not null,
  line      text not null,                  -- one-line description, everyone sees it
  catch     text,                           -- the honest catch, everyone sees it
  caption   text,                           -- photo caption / alt text
  onsite    jsonb not null default '{}'     -- {"restaurant":"yes","chef":"no","nanny":"ask","spa":"yes"}
);

-- Added for the bigger catalogue: what kind of place, tags to filter by, and photos.
alter table trip27.options add column if not exists kind    text not null default 'beach'
  check (kind in ('beach', 'lake', 'countryside', 'mountains', 'coast'));
alter table trip27.options add column if not exists country text;
alter table trip27.options add column if not exists tags    text[] not null default '{}';  -- white_sand, calm_water, kids_club, nanny, villa, pool, all_inclusive, rental (a house rented whole, Airbnb-style, not a hotel)
alter table trip27.options add column if not exists photos  jsonb not null default '[]';  -- [{"src": url, "th": url, "by": credit}]
-- Practical info shown to everyone: about, site, phone, email, address, airport, season, links [{label, url}].
alter table trip27.options add column if not exists info    jsonb not null default '{}';
-- The same text in Spanish, for whoever picks Español: bay, island, country, line, catch, caption,
-- about, season, airport, and link labels in the same order as info.links.
alter table trip27.options add column if not exists es      jsonb not null default '{}';

create table if not exists trip27.units (
  option_id    text references trip27.options(id) on delete cascade,
  household_id text references trip27.households(id) on delete cascade,
  unit         text not null,               -- 'Junior suite with a crib'
  primary key (option_id, household_id)
);

-- Host only. Thousands of US dollars for all eleven, ten nights.
create table if not exists trip27.prices (
  option_id   text primary key references trip27.options(id) on delete cascade,
  with_lo     int not null,                 -- with flights
  with_hi     int,
  without_lo  int not null,                 -- without flights
  without_hi  int,
  with_est    bool not null default false,  -- '~' in front of the with-flights figure
  without_est bool not null default false,
  host_note   text,
  pick        text
);
alter table trip27.units  add column if not exists unit_es      text;
alter table trip27.prices add column if not exists host_note_es text;

create table if not exists trip27.votes (
  household_id text references trip27.households(id) on delete cascade,
  option_id    text references trip27.options(id) on delete cascade,
  vote         text not null check (vote in ('yes', 'no', 'love')),  -- love: a favourite
  updated_at   timestamptz not null default now(),
  primary key (household_id, option_id)
);

alter table trip27.households enable row level security;
alter table trip27.options    enable row level security;
alter table trip27.units      enable row level security;
alter table trip27.prices     enable row level security;
-- Older databases: widen the answer check to allow favourites.
alter table trip27.votes drop constraint if exists votes_vote_check;
alter table trip27.votes add constraint votes_vote_check check (vote in ('yes', 'no', 'love'));
alter table trip27.votes      enable row level security;

-- Everything one household may see, as one JSON document.
create or replace function public.trip27_board(p_key uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = trip27, pg_temp
as $$
declare
  me trip27.households;
begin
  select * into me from trip27.households where key = p_key;
  if not found then
    raise exception 'unknown key' using errcode = '28000';
  end if;

  return jsonb_build_object(
    'me', jsonb_build_object('id', me.id, 'a', me.a, 'b', me.b, 'host', me.is_host),
    'households', (
      select jsonb_agg(jsonb_build_object(
               'id', h.id, 'a', h.a, 'b', h.b, 'kids', to_jsonb(h.kids), 'home', h.home, 'host', h.is_host)
             || case when me.is_host then jsonb_build_object('key', h.key) else '{}'::jsonb end
             order by h.sort)
      from trip27.households h),
    'options', (
      select jsonb_agg(jsonb_build_object(
               'id', o.id, 'name', o.name, 'bay', o.bay, 'island', o.island, 'region', o.region,
               'lat', o.lat, 'lon', o.lon, 'line', o.line, 'catch', o.catch, 'caption', o.caption,
               'onsite', o.onsite, 'kind', o.kind, 'country', o.country, 'tags', to_jsonb(o.tags), 'photos', o.photos, 'info', o.info, 'es', o.es,
               'units', coalesce((select jsonb_object_agg(u.household_id, u.unit) from trip27.units u where u.option_id = o.id), '{}'::jsonb),
               'unitsEs', coalesce((select jsonb_object_agg(u.household_id, coalesce(u.unit_es, u.unit)) from trip27.units u where u.option_id = o.id), '{}'::jsonb))
             || case when me.is_host then coalesce((
                  select jsonb_build_object('price', jsonb_build_object(
                           'w', case when p.with_hi is null then jsonb_build_array(p.with_lo) else jsonb_build_array(p.with_lo, p.with_hi) end,
                           'wo', case when p.without_hi is null then jsonb_build_array(p.without_lo) else jsonb_build_array(p.without_lo, p.without_hi) end,
                           'wEst', p.with_est, 'woEst', p.without_est, 'note', p.host_note, 'noteEs', p.host_note_es, 'pick', p.pick))
                  from trip27.prices p where p.option_id = o.id), '{}'::jsonb)
                else '{}'::jsonb end
             order by o.sort)
      from trip27.options o),
    'votes', coalesce((
      select jsonb_object_agg(h.id, coalesce((select jsonb_object_agg(v.option_id, v.vote) from trip27.votes v where v.household_id = h.id), '{}'::jsonb))
      from trip27.households h), '{}'::jsonb)
  );
end;
$$;

-- Record (or clear, with p_vote = null) one household's answer for one option.
create or replace function public.trip27_vote(p_key uuid, p_option text, p_vote text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = trip27, pg_temp
as $$
declare
  hid text;
begin
  select id into hid from trip27.households where key = p_key;
  if hid is null then
    raise exception 'unknown key' using errcode = '28000';
  end if;
  if not exists (select 1 from trip27.options where id = p_option) then
    raise exception 'unknown option' using errcode = '22023';
  end if;

  if p_vote is null then
    delete from trip27.votes where household_id = hid and option_id = p_option;
  elsif p_vote in ('yes', 'no', 'love') then
    insert into trip27.votes (household_id, option_id, vote)
    values (hid, p_option, p_vote)
    on conflict (household_id, option_id) do update set vote = excluded.vote, updated_at = now();
  else
    raise exception 'vote must be yes, no, love or null' using errcode = '22023';
  end if;

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.trip27_board(uuid) from public, anon, authenticated;
revoke all on function public.trip27_vote(uuid, text, text) from public, anon, authenticated;
grant execute on function public.trip27_board(uuid) to anon, authenticated;
grant execute on function public.trip27_vote(uuid, text, text) to anon, authenticated;
