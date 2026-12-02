-- Mahlzeit v20 (1.12.2026): Bescheid, bevor ein Medikament leer ist.
--
-- Tobi: „Blutdruck, welcher arzt, medikamente und benachrichtung, wann die
-- pillen wieder abgeholt werden müssen also fast leer sind.“
--
-- Die App rechnet aus Vorrat und Tagesmenge, ab wann ein neues Rezept fällig
-- ist (eine Woche, bevor das erste Medikament leer ist), und legt hier nur
-- dieses Datum ab – mit dem Abo beim Push-Dienst, unter derselben zufälligen
-- Kennung wie die Erinnerung am Abend (erinnerung.sql). Welche Medikamente es
-- sind, steht hier nicht. Die Edge Function mahlzeit-erinnerung (lauf.js,
-- rezeptFaellig) schickt die Mitteilung: werktags zwischen 9 und 12 Uhr,
-- höchstens alle drei Tage, längstens 30 Tage nach dem Datum.
--
-- Einspielen: Supabase → SQL Editor → am Stück. Wiederholbar.

create table if not exists mahlzeit_rezept (
  kennung text primary key check (kennung ~ '^[a-z0-9]{20,40}$'),
  abo jsonb not null,
  tz text not null default 'Europe/Berlin' check (length(tz) <= 64),
  ab date,                  -- von diesem Tag an ist ein Rezept fällig (null: gerade keins in Sicht)
  gesendet date,            -- an diesem Tag wurde zuletzt erinnert
  angelegt timestamptz not null default now(),
  at timestamptz not null default now()
);
alter table mahlzeit_rezept enable row level security;
revoke all on table mahlzeit_rezept from anon, authenticated;
comment on table mahlzeit_rezept is 'Mahlzeit v20: Abo und ein Datum für die Mitteilung „Medikament geht zur Neige“. Nur die Edge Function mahlzeit-erinnerung liest (Betreiber-Schlüssel); die App schreibt über mahlzeit_rezept_melden.';

-- An: Abo und Datum ablegen oder auffrischen. Aus: die Zeile ist weg.
-- Zurück kommt {"an": true|false}.
create or replace function mahlzeit_rezept_melden(
  p_kennung text, p_an boolean, p_abo jsonb default null, p_tz text default 'Europe/Berlin', p_ab date default null)
returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_tz text := left(coalesce(nullif(p_tz, ''), 'Europe/Berlin'), 64);
begin
  begin
    perform now() at time zone v_tz;
  exception when others then
    v_tz := 'Europe/Berlin';
  end;
  if p_kennung is null or p_kennung !~ '^[a-z0-9]{20,40}$' then raise exception 'kennung'; end if;
  if not coalesce(p_an, false) then
    delete from mahlzeit_rezept where kennung = p_kennung;
    return jsonb_build_object('an', false);
  end if;
  if p_abo is null or jsonb_typeof(p_abo) <> 'object' or coalesce(p_abo->>'endpoint', '') !~ '^https://[^ ]{10,}$' or length(p_abo->>'endpoint') > 1000
     or coalesce(p_abo->'keys'->>'p256dh', '') !~ '^[A-Za-z0-9_-]{80,100}$' or coalesce(p_abo->'keys'->>'auth', '') !~ '^[A-Za-z0-9_-]{16,32}$' then
    raise exception 'abo';
  end if;
  if p_ab is not null and (p_ab < current_date - 400 or p_ab > current_date + 4000) then raise exception 'ab'; end if;
  if not exists (select 1 from mahlzeit_rezept where kennung = p_kennung)
     and (select count(*) from mahlzeit_rezept) >= 200 then
    raise exception 'voll';
  end if;
  insert into mahlzeit_rezept (kennung, abo, tz, ab)
  values (p_kennung, jsonb_build_object('endpoint', p_abo->>'endpoint', 'keys', jsonb_build_object('p256dh', p_abo->'keys'->>'p256dh', 'auth', p_abo->'keys'->>'auth')),
          v_tz, p_ab)
  on conflict (kennung) do update set abo = excluded.abo, tz = excluded.tz, ab = excluded.ab, at = now();
  return jsonb_build_object('an', true);
end $$;
revoke all on function mahlzeit_rezept_melden(text, boolean, jsonb, text, date) from public;
grant execute on function mahlzeit_rezept_melden(text, boolean, jsonb, text, date) to anon, authenticated;

-- Der Anstoß alle 15 Minuten (erinnerung.sql) weckt die Edge Function jetzt
-- auch, wenn für ein Medikament jemand dran sein könnte. Dieselben Regeln wie
-- lauf.js (rezeptFaellig) – dort fällt die Entscheidung.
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
    select 1 from mahlzeit_rezept
    where ab is not null
      and (now() at time zone tz)::date between ab and ab + 30
      and extract(isodow from now() at time zone tz) < 6
      and (extract(hour from now() at time zone tz) * 60 + extract(minute from now() at time zone tz)) between 540 and 720
      and (gesendet is null or (now() at time zone tz)::date - gesendet >= 3)
  ) then
    perform net.http_post(
      url := 'https://vjyohppohmvhhxgwouti.supabase.co/functions/v1/mahlzeit-erinnerung',
      body := '{}'::jsonb,
      headers := '{"Content-Type": "application/json"}'::jsonb,
      timeout_milliseconds := 8000);
  end if;
end $$;
revoke all on function mahlzeit_erinnerung_anstossen() from public, anon, authenticated;

-- ------------------------------------------------------------------------------
-- Mahlzeit v28 (2.12.2026): Einnahme zur Uhrzeit.
--
-- Tobi, mit einem Bild aus Uwes Medikamenten-App: „In ner anderen app kriegt
-- er hier die Benachrichtigungen so. Das soll in unsere app übertragen werden.“
-- Dazu legt die App den Plan des Tages ab – je Uhrzeit nur, wie viele
-- Medikamente und ob Blutdruck (plan: [{"uhr":"19:00","n":3,"druck":true}]) –
-- und welche Uhrzeiten heute ganz abgehakt sind (erledigt_tag, erledigt).
-- lauf.js (einnahmeFaellig) schickt zur Uhrzeit eine Mitteilung und eine
-- Stunde später eine zweite, wenn noch nicht abgehakt; einnahme_gesendet
-- merkt sich das je Uhrzeit. Der Anstoß läuft dafür alle 5 statt 15 Minuten.

alter table mahlzeit_rezept add column if not exists plan jsonb not null default '[]'::jsonb;
alter table mahlzeit_rezept add column if not exists erledigt_tag date;
alter table mahlzeit_rezept add column if not exists erledigt jsonb not null default '[]'::jsonb;
alter table mahlzeit_rezept add column if not exists einnahme_gesendet jsonb not null default '{}'::jsonb;

drop function if exists mahlzeit_rezept_melden(text, boolean, jsonb, text, date);
create or replace function mahlzeit_rezept_melden(
  p_kennung text, p_an boolean, p_abo jsonb default null, p_tz text default 'Europe/Berlin', p_ab date default null,
  p_plan jsonb default null, p_erledigt_tag date default null, p_erledigt jsonb default null)
returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_tz text := left(coalesce(nullif(p_tz, ''), 'Europe/Berlin'), 64);
  v_plan jsonb := '[]'::jsonb;
  v_erledigt jsonb := '[]'::jsonb;
begin
  begin
    perform now() at time zone v_tz;
  exception when others then
    v_tz := 'Europe/Berlin';
  end;
  if p_kennung is null or p_kennung !~ '^[a-z0-9]{20,40}$' then raise exception 'kennung'; end if;
  if not coalesce(p_an, false) then
    delete from mahlzeit_rezept where kennung = p_kennung;
    return jsonb_build_object('an', false);
  end if;
  if p_abo is null or jsonb_typeof(p_abo) <> 'object' or coalesce(p_abo->>'endpoint', '') !~ '^https://[^ ]{10,}$' or length(p_abo->>'endpoint') > 1000
     or coalesce(p_abo->'keys'->>'p256dh', '') !~ '^[A-Za-z0-9_-]{80,100}$' or coalesce(p_abo->'keys'->>'auth', '') !~ '^[A-Za-z0-9_-]{16,32}$' then
    raise exception 'abo';
  end if;
  if p_ab is not null and (p_ab < current_date - 400 or p_ab > current_date + 4000) then raise exception 'ab'; end if;
  -- Der Plan: höchstens 12 Uhrzeiten, je { uhr, n, druck } – nichts sonst wird übernommen.
  if p_plan is not null then
    if jsonb_typeof(p_plan) <> 'array' or jsonb_array_length(p_plan) > 12 then raise exception 'plan'; end if;
    select coalesce(jsonb_agg(jsonb_build_object('uhr', e->>'uhr', 'n', least(greatest(coalesce((e->>'n')::int, 0), 0), 20), 'druck', coalesce((e->>'druck')::boolean, false))), '[]'::jsonb)
      into v_plan
      from jsonb_array_elements(p_plan) e
     where coalesce(e->>'uhr', '') ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$';
  end if;
  if p_erledigt is not null then
    if jsonb_typeof(p_erledigt) <> 'array' or jsonb_array_length(p_erledigt) > 12 then raise exception 'erledigt'; end if;
    select coalesce(jsonb_agg(e), '[]'::jsonb) into v_erledigt
      from jsonb_array_elements_text(p_erledigt) e where e ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$';
  end if;
  if p_erledigt_tag is not null and (p_erledigt_tag < current_date - 2 or p_erledigt_tag > current_date + 2) then raise exception 'tag'; end if;
  if not exists (select 1 from mahlzeit_rezept where kennung = p_kennung)
     and (select count(*) from mahlzeit_rezept) >= 200 then
    raise exception 'voll';
  end if;
  insert into mahlzeit_rezept (kennung, abo, tz, ab, plan, erledigt_tag, erledigt)
  values (p_kennung, jsonb_build_object('endpoint', p_abo->>'endpoint', 'keys', jsonb_build_object('p256dh', p_abo->'keys'->>'p256dh', 'auth', p_abo->'keys'->>'auth')),
          v_tz, p_ab, v_plan, p_erledigt_tag, v_erledigt)
  on conflict (kennung) do update set abo = excluded.abo, tz = excluded.tz, ab = excluded.ab,
    plan = case when p_plan is null then mahlzeit_rezept.plan else excluded.plan end,
    erledigt_tag = case when p_erledigt_tag is null then mahlzeit_rezept.erledigt_tag else excluded.erledigt_tag end,
    erledigt = case when p_erledigt is null then mahlzeit_rezept.erledigt else excluded.erledigt end,
    at = now();
  return jsonb_build_object('an', true);
end $$;
revoke all on function mahlzeit_rezept_melden(text, boolean, jsonb, text, date, jsonb, date, jsonb) from public;
grant execute on function mahlzeit_rezept_melden(text, boolean, jsonb, text, date, jsonb, date, jsonb) to anon, authenticated;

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
    select 1 from mahlzeit_rezept
    where ab is not null
      and (now() at time zone tz)::date between ab and ab + 30
      and extract(isodow from now() at time zone tz) < 6
      and (extract(hour from now() at time zone tz) * 60 + extract(minute from now() at time zone tz)) between 540 and 720
      and (gesendet is null or (now() at time zone tz)::date - gesendet >= 3)
  ) or exists (
    -- v28: eine Uhrzeit aus dem Plan ist dran (bis zwei Stunden danach) und heute nicht ganz abgehakt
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

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'mahlzeit-erinnerung';
    perform cron.schedule('mahlzeit-erinnerung', '*/5 * * * *', 'select public.mahlzeit_erinnerung_anstossen()');
  end if;
end $$;
