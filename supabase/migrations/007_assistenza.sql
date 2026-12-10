-- =====================================================================
-- DE CIA · Coincidenze
-- 007 · Passeggeri con assistenza e lingua del messaggio
--
-- Aggiunge 2 colonne alla tabella app_richieste:
--      assistenza  true se il passeggero ha disabilità o difficoltà motorie
--                  (il capotreno lo vede con un'icona viola e un conteggio a parte)
--      lingua      'it', 'en', 'fr', 'de' o 'es': la lingua in cui il passeggero ha scritto
--                  (il capotreno può toccare "Traduci")
--
-- Va eseguito DOPO 005_app.sql e 006_sms_prove.sql.
-- Si può eseguire anche più volte: non cancella niente.
-- Se non lo esegui, l'app funziona lo stesso, ma la lingua non viene salvata.
-- =====================================================================

alter table public.app_richieste add column if not exists assistenza boolean not null default false;
alter table public.app_richieste add column if not exists lingua text;
