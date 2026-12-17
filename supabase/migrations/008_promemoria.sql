-- =====================================================================
-- DE CIA · Coincidenze
-- 008 · Avvisi del viaggio sul banner del telefono
--
-- Quando un viaggiatore aggiunge un viaggio e attiva gli avvisi, l'app
-- programma tre promemoria: 10 minuti prima della partenza, 5 minuti
-- prima del cambio (con il binario) e 5 minuti prima dell'arrivo.
--
--   app_promemoria   gli avvisi programmati, uno per riga
--
-- Ogni minuto Supabase chiama la funzione del sito, che manda sul
-- telefono gli avvisi arrivati all'ora giusta (pg_cron + pg_net,
-- incluse nel piano gratuito di Supabase).
--
-- RLS attiva e nessuna regola pubblica: solo la funzione del sito
-- (con la chiave segreta, su Vercel) può leggere e scrivere.
--
-- Si può eseguire anche più volte: non cancella niente.
-- Se il sito cambia indirizzo, cambiare l'indirizzo qui sotto e rieseguire.
-- =====================================================================

create table if not exists public.app_promemoria (
  id              bigint generated always as identity primary key,
  endpoint        text not null,
  viaggiatore_id  text,
  viaggio         text not null,
  chiave          text not null,
  invia_alle      timestamptz not null,
  titolo          text not null check (char_length(titolo) <= 80),
  testo           text not null check (char_length(testo) <= 240),
  link            text not null default '/app/',
  inviato         boolean not null default false,
  creato_il       timestamptz not null default now(),
  unique (endpoint, viaggio, chiave)
);

comment on table public.app_promemoria is
  'Prototipo app: avvisi programmati del viaggio (partenza, cambio, arrivo) da mandare come notifica.';

create index if not exists app_promemoria_da_inviare_idx
  on public.app_promemoria (invia_alle) where not inviato;

alter table public.app_promemoria enable row level security;

grant select, insert, update, delete on public.app_promemoria to service_role;
grant usage, select on all sequences in schema public to service_role;

-- Il "timer" che ogni minuto chiede al sito di mandare gli avvisi
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule(jobid) from cron.job where jobname = 'coincidenze-avvisi';

select cron.schedule(
  'coincidenze-avvisi',
  '* * * * *',
  $$
  select net.http_post(
    url := 'https://decia-theta.vercel.app/api/app?azione=invia-promemoria',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := '{}'::jsonb
  );
  $$
);
