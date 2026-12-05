-- =====================================================================
-- DE CIA · Coincidenze
-- 006 · Richieste via SMS e prova del ritardo
--
-- 1. Aggiunge 3 colonne alla tabella app_richieste:
--      fonte        'app' (bottone dell'app) oppure 'sms' (messaggio senza internet)
--      treno        il numero del treno su cui è il viaggiatore (es. 16955)
--      coincidenza  il numero del treno da prendere (es. 3963)
-- 2. Crea la tabella app_prove_ritardo: la prova del ritardo salvata da sola
--    (data, treno, orario previsto, orario reale), da mostrare per un rimborso.
--
-- RLS attiva e nessuna regola pubblica: solo la funzione del sito
-- (con la chiave segreta, su Vercel) può leggere e scrivere.
--
-- Va eseguito DOPO 005_app.sql. Si può eseguire anche più volte: non cancella niente.
-- =====================================================================

alter table public.app_richieste add column if not exists fonte text not null default 'app';
alter table public.app_richieste add column if not exists treno text;
alter table public.app_richieste add column if not exists coincidenza text;

alter table public.app_richieste drop constraint if exists app_richieste_fonte_check;
alter table public.app_richieste add constraint app_richieste_fonte_check check (fonte in ('app', 'sms'));
alter table public.app_richieste drop constraint if exists app_richieste_treni_check;
alter table public.app_richieste add constraint app_richieste_treni_check
  check (char_length(coalesce(treno, '')) <= 10 and char_length(coalesce(coincidenza, '')) <= 10);

create table if not exists public.app_prove_ritardo (
  id                     bigint generated always as identity primary key,
  viaggiatore_id         text not null check (char_length(viaggiatore_id) between 8 and 64),
  data                   date not null,
  treno                  text not null,
  stazione               text not null,
  orario_previsto        text not null,
  orario_reale           text not null,
  ritardo_min            integer not null check (ritardo_min between 0 and 600),
  coincidenza_persa      boolean not null default false,
  destinazione           text,
  arrivo_previsto        text,
  arrivo_reale           text,
  creata_il              timestamptz not null default now(),
  aggiornata_il          timestamptz not null default now(),
  unique (viaggiatore_id, data, treno)
);

comment on table public.app_prove_ritardo is
  'Prototipo app: prova del ritardo salvata in automatico per ogni viaggiatore (per un eventuale rimborso).';

create index if not exists app_prove_viaggiatore_idx on public.app_prove_ritardo (viaggiatore_id, data desc);

alter table public.app_prove_ritardo enable row level security;

grant select, insert, update, delete on public.app_prove_ritardo to service_role;
grant usage, select on all sequences in schema public to service_role;
