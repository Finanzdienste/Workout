-- Mahlzeit v35: die Wette mit Tobi.
--
-- Tobi, 12./13.12.2026: „Kann man nicht iwie machen Uwe überweist mir 200€
-- und für jeden Tag an dem er gewisse Ziele erreicht hat überweis Ich ihm 10€
-- zurück oder so?“ – „Kannst ihm den Vorschlag ja als Pop up einspielen und
-- er klickt ja oder nein“.
--
-- Die App schickt Uwes Antwort und, wenn die Wette läuft, die geschafften Tage
-- und was zurückgeht (mahlzeit/js/wette.js fuerTobi) – keine Einträge, keine
-- Werte. Eine Zeile je Gerät, immer der neueste Stand. Lesen kann nur Tobi,
-- über mahlzeit_lesen(pass) (Repo Finanzdienste/Apps,
-- tools/apps-uebersicht.sql).
--
-- Einspielen: Supabase → SQL Editor → am Stück. Wiederholbar.

create table if not exists mahlzeit_wette (
  geraet text primary key check (geraet ~ '^[a-z0-9]{8,24}$'),
  antwort text not null check (antwort in ('ja', 'nein')),
  am date not null,
  start date,
  ende date,
  ok_tage date[] not null default '{}',
  zurueck integer not null default 0 check (zurueck >= 0 and zurueck <= 200),
  at timestamptz not null default now()
);
alter table mahlzeit_wette enable row level security;
revoke all on table mahlzeit_wette from anon, authenticated;

create or replace function mahlzeit_wette_melden(p_geraet text, p_wette jsonb)
returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  tage date[];
begin
  if p_geraet !~ '^[a-z0-9]{8,24}$' then raise exception 'geraet'; end if;
  if jsonb_typeof(p_wette) <> 'object' or (p_wette->>'antwort') not in ('ja', 'nein') then raise exception 'wette'; end if;
  if jsonb_typeof(coalesce(p_wette->'ok_tage', '[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(p_wette->'ok_tage', '[]'::jsonb)) > 28 then raise exception 'tage'; end if;
  select coalesce(array_agg(t::date order by t), '{}') into tage
    from jsonb_array_elements_text(coalesce(p_wette->'ok_tage', '[]'::jsonb)) t;
  insert into mahlzeit_wette (geraet, antwort, am, start, ende, ok_tage, zurueck)
  values (p_geraet, p_wette->>'antwort', (p_wette->>'am')::date, (p_wette->>'start')::date, (p_wette->>'ende')::date,
          tage, least(200, greatest(0, coalesce((p_wette->>'zurueck')::integer, 0))))
  on conflict (geraet) do update set antwort = excluded.antwort, am = excluded.am, start = excluded.start, ende = excluded.ende,
    ok_tage = excluded.ok_tage, zurueck = excluded.zurueck, at = now();
  return 1;
end;
$$;
revoke all on function mahlzeit_wette_melden(text, jsonb) from public;
grant execute on function mahlzeit_wette_melden(text, jsonb) to anon, authenticated;
