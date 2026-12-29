-- The clock of the bell. Run it once, after schema.sql and after the function "bell" is deployed (docs/supabase.md).
-- Put the address of your project into the first line. The secret makes itself.
do $$ begin
  if not exists (select 1 from vault.secrets where name = 'bell_url') then perform vault.create_secret('https://YOUR-PROJECT.supabase.co/functions/v1/bell', 'bell_url'); end if;
  if not exists (select 1 from vault.secrets where name = 'bell_secret') then perform vault.create_secret(encode(extensions.gen_random_bytes(24), 'hex'), 'bell_secret'); end if;
end $$;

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

-- Copy this value into the secret BELL_SECRET of the function. Do not send it to anybody.
select decrypted_secret as "BELL_SECRET" from vault.decrypted_secrets where name = 'bell_secret';
