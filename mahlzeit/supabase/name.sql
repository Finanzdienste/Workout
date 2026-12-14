-- Mahlzeit v43 (14.12.2026): der Name fürs Ernährungsprotokoll kommt vom Server.
--
-- Tobi, nachdem das Protokoll als PDF da war (v41): „Er heißt Uwe …“ (der Nachname nur in der Datenbank).
-- Uwe soll so wenig wie möglich tippen – also steht der Name schon im Feld,
-- wenn er das Protokoll zum ersten Mal öffnet. Der volle Name steht NUR in der
-- Datenbank (Spalte voller_name in mahlzeit_name), nie in diesem öffentlichen
-- Repo – so wie die Zeile für Uwe selbst (geraet.sql).
--
--   mahlzeit_name.voller_name  wie die Person im Protokoll heißt (leer = keiner)
--   mahlzeit_name_holen(p_geraet)
--                              ruft die App (js/lebenszeichen.js nameHolen),
--                              einmal, solange im Feld noch nichts steht. Gibt
--                              nur den Namen des eigenen Geräts zurück, sonst null.
--
-- Den Namen setzen (im SQL Editor, nicht hier eintragen):
--   update mahlzeit_name set voller_name = '<Vor- und Nachname>' where name = '<Name>';
--
-- Einspielen: Supabase → SQL Editor → am Stück. Wiederholbar.

alter table mahlzeit_name add column if not exists voller_name text;
comment on column mahlzeit_name.voller_name is 'Mahlzeit v43: Name fürs Ernährungsprotokoll, holt die App einmal über mahlzeit_name_holen. Nur hier, nie im Repo.';

create or replace function mahlzeit_name_holen(p_geraet text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select nullif(btrim(voller_name), '')
  from mahlzeit_name
  where geraet = p_geraet and p_geraet ~ '^[a-z0-9]{8,40}$';
$$;
revoke all on function mahlzeit_name_holen(text) from public, anon, authenticated;
grant execute on function mahlzeit_name_holen(text) to anon;
