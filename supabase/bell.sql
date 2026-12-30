-- The clock of the bell. Run it after schema.sql (docs/supabase.md). Put the address of your project into the first line.
-- Nobody has to carry a secret around: the word between the clock and the function is made here, the keys that sign the
-- notifications are made by the function, and both are kept in the vault of the database. It can be run again.
do $$ begin
  if not exists (select 1 from vault.secrets where name = 'bell_url') then perform vault.create_secret('https://YOUR-PROJECT.supabase.co/functions/v1/bell', 'bell_url'); end if;
  if not exists (select 1 from vault.secrets where name = 'bell_secret') then perform vault.create_secret(encode(extensions.gen_random_bytes(24), 'hex'), 'bell_secret'); end if;
end $$;

-- For the function only: the word, and the keys. The first keys it brings along are kept, later ones are ignored.
create or replace function public.bell_keys(fresh text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if fresh is not null then
    perform pg_advisory_xact_lock(hashtextextended('bell', 9));
    if not exists (select 1 from vault.secrets s where s.name = 'bell_push') then perform vault.create_secret(fresh, 'bell_push'); end if;
  end if;
  return jsonb_build_object(
    'secret', (select s.decrypted_secret from vault.decrypted_secrets s where s.name = 'bell_secret'),
    'push', (select s.decrypted_secret::jsonb from vault.decrypted_secrets s where s.name = 'bell_push'));
end $$;
revoke execute on function public.bell_keys(text) from public, anon, authenticated;
grant execute on function public.bell_keys(text) to service_role; -- never to a browser

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Every minute, but the function is only called when a bell is due.
select cron.schedule('bell', '* * * * *', $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'bell_url'),
    headers := jsonb_build_object('content-type', 'application/json', 'x-bell-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'bell_secret')),
    body := '{}'::jsonb)
  where exists (select 1 from public.bells b where b.sent_at is null and b.at <= now());
$$);

-- Once a night the old bells, wrong codes and codes of last week are thrown away.
select cron.schedule('sweep', '17 3 * * *', $$
  delete from public.bells where at < now() - interval '2 days';
  delete from public.tries where at < now() - interval '1 day';
  update public.groups set code = null, code_until = null where code_until < now();
$$);

notify pgrst, 'reload schema';
select 'The clock is ticking' as status;
