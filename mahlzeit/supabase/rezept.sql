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
