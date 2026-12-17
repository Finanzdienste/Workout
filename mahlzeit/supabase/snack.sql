-- Mahlzeit v44: Snack am Nachmittag. Tobi, 17.12.2026: „Jo“ – auf den
-- Vorschlag, Uwe nachmittags an einen Snack zu erinnern („Snack
-- eingeplant?“). Dieselbe Zeile wie die Erinnerung am Abend
-- (erinnerung.sql), dazu:
--   snack           Uhrzeit der Mitteilung (13:00–17:59), null = aus
--   nachm           wie viele Einträge heute nachmittags (Tag in „tag“)
--   snack_gesendet  an diesem Tag kam die Snack-Mitteilung schon
-- Die App schickt die Uhrzeit (oder 'aus') und die Zahl mit; eine ältere App
-- schickt beides nicht, dann bleibt, was steht. Die Entscheidung fällt in
-- lauf.js (snackFaellig), der Anstoß unten weckt nur nicht umsonst.

alter table mahlzeit_erinnerung add column if not exists snack text check (snack ~ '^(1[3-7]):[0-5][0-9]$');
alter table mahlzeit_erinnerung add column if not exists nachm integer not null default 0;
alter table mahlzeit_erinnerung add column if not exists snack_gesendet date;

drop function if exists mahlzeit_erinnerung_melden(text, boolean, jsonb, text, text, date, integer, integer);
create or replace function mahlzeit_erinnerung_melden(
  p_kennung text, p_an boolean, p_abo jsonb default null, p_uhr text default '20:00', p_tz text default 'Europe/Berlin',
  p_tag date default null, p_abends integer default 0, p_gesamt integer default 0,
  p_nachm integer default null, p_snack text default null)
returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_tz text := left(coalesce(nullif(p_tz, ''), 'Europe/Berlin'), 64);
begin
  -- Eine Zeitzone, die es nicht gibt, ließe sonst den Anstoß für alle scheitern.
  begin
    perform now() at time zone v_tz;
  exception when others then
    v_tz := 'Europe/Berlin';
  end;
  if p_kennung is null or p_kennung !~ '^[a-z0-9]{20,40}$' then raise exception 'kennung'; end if;
  if not coalesce(p_an, false) then
    delete from mahlzeit_erinnerung where kennung = p_kennung;
    return jsonb_build_object('an', false);
  end if;
  if p_abo is null or jsonb_typeof(p_abo) <> 'object' or coalesce(p_abo->>'endpoint', '') !~ '^https://[^ ]{10,}$' or length(p_abo->>'endpoint') > 1000
     or coalesce(p_abo->'keys'->>'p256dh', '') !~ '^[A-Za-z0-9_-]{80,100}$' or coalesce(p_abo->'keys'->>'auth', '') !~ '^[A-Za-z0-9_-]{16,32}$' then
    raise exception 'abo';
  end if;
  if p_uhr is null or p_uhr !~ '^(1[5-9]|2[0-3]):[0-5][0-9]$' then raise exception 'uhr'; end if;
  if p_snack is not null and p_snack <> 'aus' and p_snack !~ '^(1[3-7]):[0-5][0-9]$' then raise exception 'snack'; end if;
  if not exists (select 1 from mahlzeit_erinnerung where kennung = p_kennung)
     and (select count(*) from mahlzeit_erinnerung) >= 200 then
    raise exception 'voll';
  end if;
  insert into mahlzeit_erinnerung (kennung, abo, uhr, tz, tag, abends, gesamt, nachm, snack)
  values (p_kennung, jsonb_build_object('endpoint', p_abo->>'endpoint', 'keys', jsonb_build_object('p256dh', p_abo->'keys'->>'p256dh', 'auth', p_abo->'keys'->>'auth')),
          p_uhr, v_tz, p_tag, greatest(0, least(coalesce(p_abends, 0), 500)), greatest(0, least(coalesce(p_gesamt, 0), 500)),
          greatest(0, least(coalesce(p_nachm, 0), 500)), nullif(p_snack, 'aus'))
  on conflict (kennung) do update set abo = excluded.abo, uhr = excluded.uhr, tz = excluded.tz, tag = excluded.tag,
    abends = excluded.abends, gesamt = excluded.gesamt,
    nachm = case when p_nachm is null then mahlzeit_erinnerung.nachm else excluded.nachm end,
    snack = case when p_snack is null then mahlzeit_erinnerung.snack else excluded.snack end,
    at = now();
  return jsonb_build_object('an', true);
end $$;
revoke all on function mahlzeit_erinnerung_melden(text, boolean, jsonb, text, text, date, integer, integer, integer, text) from public;
grant execute on function mahlzeit_erinnerung_melden(text, boolean, jsonb, text, text, date, integer, integer, integer, text) to anon, authenticated;

-- Der Anstoß alle 5 Minuten (rezept.sql) – dazu der Snack: Uhrzeit erreicht
-- und höchstens 90 Minuten her, heute noch nicht geschickt, nachmittags
-- nichts eingetragen, die App in den letzten sieben Tagen da.
create or replace function mahlzeit_erinnerung_anstossen()
returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if exists (
    select 1 from mahlzeit_erinnerung
    where (extract(hour from now() at time zone tz) * 60 + extract(minute from now() at time zone tz))
            between (left(uhr, 2)::int * 60 + right(uhr, 2)::int) and (left(uhr, 2)::int * 60 + right(uhr, 2)::int + 120)
      and gesendet is distinct from (now() at time zone tz)::date
      and not (tag is not distinct from (now() at time zone tz)::date and abends > 0)
      and at > now() - interval '7 days'
  ) or exists (
    -- v44: Snack am Nachmittag
    select 1 from mahlzeit_erinnerung
    where snack is not null
      and (extract(hour from now() at time zone tz) * 60 + extract(minute from now() at time zone tz))
            between (left(snack, 2)::int * 60 + right(snack, 2)::int) and (left(snack, 2)::int * 60 + right(snack, 2)::int + 90)
      and snack_gesendet is distinct from (now() at time zone tz)::date
      and not (tag is not distinct from (now() at time zone tz)::date and nachm > 0)
      and at > now() - interval '7 days'
  ) or exists (
    select 1 from mahlzeit_rezept
    where ab is not null
      and (now() at time zone tz)::date between ab and ab + 30
      and extract(isodow from now() at time zone tz) < 6
      and (extract(hour from now() at time zone tz) * 60 + extract(minute from now() at time zone tz)) between 540 and 720
      and (gesendet is null or (now() at time zone tz)::date - gesendet >= 3)
  ) or exists (
    select 1 from mahlzeit_rezept r, jsonb_array_elements(r.plan) p
    where r.at > now() - interval '30 days'
      and (extract(hour from now() at time zone r.tz) * 60 + extract(minute from now() at time zone r.tz))
            between (left(p->>'uhr', 2)::int * 60 + right(p->>'uhr', 2)::int) and (left(p->>'uhr', 2)::int * 60 + right(p->>'uhr', 2)::int + 120)
      and not (r.erledigt_tag is not distinct from (now() at time zone r.tz)::date and r.erledigt ? (p->>'uhr'))
      and not (coalesce(r.einnahme_gesendet->(p->>'uhr')->>'tag', '') = ((now() at time zone r.tz)::date)::text
               and coalesce((r.einnahme_gesendet->(p->>'uhr')->>'n')::int, 0) >= 2)
  ) then
    perform net.http_post(
      url := 'https://vjyohppohmvhhxgwouti.supabase.co/functions/v1/mahlzeit-erinnerung',
      body := '{}'::jsonb,
      headers := '{"Content-Type": "application/json"}'::jsonb,
      timeout_milliseconds := 8000);
  end if;
end $$;
revoke all on function mahlzeit_erinnerung_anstossen() from public, anon, authenticated;
