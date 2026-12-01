-- Mahlzeit v13/v21: Uwes Werte gehen an Tobi.
--
-- v13 (25.11.2026), Tobi: „Mach Variante 2“ – die Werte selbst, nicht nur, ob
-- Uwe die App nutzt. Uwe ist einverstanden („Uwe meinte ich kann all seine
-- gesundheitsdaten haben“, 21.11.). Die Tabelle wurde damals über den
-- Supabase-Connector angelegt; hier steht sie, wie sie seit v21 ist.
--
-- v21 (1.12.2026), Tobi: „Ja, Blutdruck auch in Meine Apps“ – neue Art
-- „druck“: wert ist der obere Wert, dia der untere, puls nach Wunsch.
--
-- Die App schickt die Werte der letzten 60 Tage (js/lebenszeichen.js
-- werteMelden, nur die Arten aus TOBI_ARTEN); die Funktion ersetzt sie je
-- Gerät ab p_von – so kommen auch Löschungen an. Eine Art, die die Tabelle
-- nicht kennt, wird ausgelassen, statt die ganze Sendung scheitern zu lassen.
-- Lesen kann nur Tobi, über mahlzeit_lesen(pass) (Repo Finanzdienste/Apps,
-- tools/apps-uebersicht.sql). Medikamente und Ärzte stehen hier nicht.
--
-- Einspielen: Supabase → SQL Editor → am Stück. Wiederholbar.

create table if not exists mahlzeit_werte (
  geraet text not null check (geraet ~ '^[a-z0-9]{8,24}$'),
  id text not null check (length(id) >= 1 and length(id) <= 40),
  art text not null,
  tag date not null,
  uhr text check (uhr is null or uhr ~ '^\d{2}:\d{2}$'),
  wert numeric not null check (wert >= 0 and wert <= 200000),
  wann text check (wann is null or length(wann) <= 20),      -- Blutzucker: nuechtern, vor, nach, sonst
  quelle text check (quelle is null or length(quelle) <= 20), -- „uhr“, wenn von der Uhr
  at timestamptz not null default now(),
  primary key (geraet, id)
);
alter table mahlzeit_werte enable row level security;
revoke all on table mahlzeit_werte from anon, authenticated;

alter table mahlzeit_werte add column if not exists dia numeric check (dia is null or (dia >= 0 and dia <= 400));
alter table mahlzeit_werte add column if not exists puls numeric check (puls is null or (puls >= 0 and puls <= 400));
alter table mahlzeit_werte drop constraint if exists mahlzeit_werte_art_check;
alter table mahlzeit_werte add constraint mahlzeit_werte_art_check
  check (art = any (array['gewicht', 'zucker', 'hba1c', 'schlaf', 'schritte', 'druck']));

create or replace function mahlzeit_werte_melden(p_geraet text, p_von date, p_werte jsonb)
returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  n integer;
begin
  if p_geraet !~ '^[a-z0-9]{8,24}$' then raise exception 'geraet'; end if;
  if jsonb_typeof(p_werte) <> 'array' or jsonb_array_length(p_werte) > 600 then raise exception 'werte'; end if;
  if p_von is null or p_von < current_date - 400 then raise exception 'von'; end if;
  delete from mahlzeit_werte where geraet = p_geraet and tag >= p_von;
  insert into mahlzeit_werte (geraet, id, art, tag, uhr, wert, wann, quelle, dia, puls)
  select p_geraet, left(w->>'id', 40), w->>'art', (w->>'tag')::date, nullif(w->>'uhr', ''), (w->>'wert')::numeric,
         nullif(left(w->>'wann', 20), ''), nullif(left(w->>'quelle', 20), ''),
         case when w->>'art' = 'druck' then (w->>'dia')::numeric end,
         case when w->>'art' = 'druck' then nullif(w->>'puls', '')::numeric end
  from jsonb_array_elements(p_werte) w
  where (w->>'tag')::date >= p_von
    and w->>'art' in ('gewicht', 'zucker', 'hba1c', 'schlaf', 'schritte', 'druck')
    and (w->>'art' <> 'druck' or (w->>'dia') is not null)
  on conflict (geraet, id) do update set art = excluded.art, tag = excluded.tag, uhr = excluded.uhr,
    wert = excluded.wert, wann = excluded.wann, quelle = excluded.quelle, dia = excluded.dia, puls = excluded.puls, at = now();
  get diagnostics n = row_count;
  return n;
end;
$$;
revoke all on function mahlzeit_werte_melden(text, date, jsonb) from public;
grant execute on function mahlzeit_werte_melden(text, date, jsonb) to anon, authenticated;
