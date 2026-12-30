// DE CIA · Funzione del prototipo dell'app Coincidenze (Vercel)
//
// Una sola funzione per tutta l'app. L'azione si sceglie con ?azione=...
//
//   GET  ?azione=stato&vid=...   stato del viaggio, richieste attive, la mia richiesta
//   POST ?azione=richiesta       il viaggiatore avvisa il capotreno
//   POST ?azione=annulla         il viaggiatore annulla la sua richiesta
//   POST ?azione=rispondi        il capotreno risponde a tutte le richieste di una coincidenza;
//                                chi manda la richiesta dopo riceve subito la stessa risposta
//   POST ?azione=regia           la Regia cambia il ritardo o azzera la prova
//   POST ?azione=push-iscrivi    un telefono attiva le notifiche
//   POST ?azione=push-prova      manda una notifica di prova a questo telefono
//                                (con titolo, testo e attesa: la prova dell'avviso del cambio)
//   POST ?azione=promemoria      programma gli avvisi di un viaggio (partenza, cambio, arrivo)
//   POST ?azione=invia-promemoria manda gli avvisi arrivati all'ora giusta: la chiama
//                                Supabase ogni minuto (migrazione 008_promemoria.sql)
//   POST ?azione=sms-regia       la Regia inserisce a mano una richiesta arrivata per SMS
//   GET  ?azione=statistiche&treno=3988  storico dei ritardi di un treno (ultimi 30 giorni)
//   GET  ?azione=adesso&treno=3988  il treno in questo momento: ritardo, fermate fatte, binari
//   POST ?azione=raccogli-ritardi  legge su ViaggiaTreno i treni di oggi già arrivati (api/_ritardi.js)
//   POST ?azione=prova           salva la prova del ritardo per questo viaggiatore
//   GET  ?azione=prove&vid=...   le prove del ritardo salvate per questo viaggiatore
//
// Variabili d'ambiente su Vercel:
//   SUPABASE_URL, SUPABASE_SECRET_KEY   già presenti (servono anche al modulo contatti)
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY per le notifiche (si generano da /app/chiavi.html)
//   SMS_NUMERO                          il numero di telefono del gruppo che riceve gli SMS
//                                       (facoltativo: senza, il bottone SMS dice che manca)
// Senza le chiavi VAPID l'app funziona lo stesso, solo senza notifiche.

const VIAGGIO = 'bevilacqua-monselice-ferrara';
// Monselice: arrivo 7.21; partenza 7.30, dal 13 dicembre 2026 7.29 (orario ufficiale Trenitalia)
const NUOVO_ORARIO = new Date('2026-12-13T00:00:00+01:00');
const nuovoOrario = () => new Date() >= NUOVO_ORARIO;
const cambioMin = () => (nuovoOrario() ? 8 : 9);
const partenzaCoincidenza = () => (nuovoOrario() ? '7.29' : '7.30');
// Per la prova del ritardo (orario ufficiale Trenitalia)
const TRENO_1 = { numero: '16955', stazione: 'Monselice', arrivo: '7.21' };
const DESTINAZIONE = { nome: 'Ferrara', arrivo: '8.16', arrivo_alternativa: '9.03' };
const ATTIVI = ['inviata', 'vista', 'stiamo_chiedendo', 'nessuna_risposta'];
const RISPOSTE = {
  // stato scelto dal capotreno → da quali stati si può passare
  vista: ['inviata'],
  stiamo_chiedendo: ['inviata', 'vista', 'nessuna_risposta'],
  confermata: ATTIVI,
  rifiutata: ATTIVI,
  non_serve_piu: ATTIVI,
};
const TESTI_PUSH = {
  vista: ['Il capotreno ha letto la tua richiesta', 'Ti aggiorniamo appena sa qualcosa.'],
  stiamo_chiedendo: ['Il capotreno sta chiedendo alla stazione', 'Sta parlando con il capostazione.'],
  confermata: ['La coincidenza attende', 'Il treno aspetta: apri l\'app per il binario.'],
  rifiutata: ['La coincidenza non può attendere', 'Apri l\'app: ci sono i treni successivi.'],
  non_serve_piu: ['Arrivi in tempo', 'Il treno ha recuperato: nessuna attesa necessaria.'],
  nessuna_risposta: ['Ancora nessuna risposta', 'Ti abbiamo preparato le alternative, per sicurezza.'],
};

const ritardi = require('./_ritardi');

let webpush = null;
try {
  webpush = require('web-push');
} catch (e) {
  webpush = null;
}

// ---------- Supabase ----------

function urlSupabase() {
  return (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '').replace(/\/rest\/v1$/, '');
}

async function sb(percorso, { method = 'GET', body, prefer } = {}) {
  const url = urlSupabase();
  const chiave = (process.env.SUPABASE_SECRET_KEY || '').trim();
  if (!url || !chiave) throw new Error('A1 · manca SUPABASE_URL o SUPABASE_SECRET_KEY su Vercel');
  const headers = { apikey: chiave, 'Content-Type': 'application/json' };
  if (chiave.startsWith('eyJ')) headers.Authorization = `Bearer ${chiave}`;
  if (prefer) headers.Prefer = prefer;
  const r = await fetch(`${url}/rest/v1/${percorso}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const testo = await r.text();
  if (!r.ok) {
    if (/42703|PGRST204/.test(testo)) {
      throw new Error('A3 · mancano le colonne nuove: eseguire supabase/migrations/006_sms_prove.sql e 007_assistenza.sql');
    }
    if (/PGRST205|42P01|does not exist|Could not find the table/i.test(testo)) {
      throw new Error('A2 · mancano le tabelle dell\'app: eseguire supabase/migrations/005_app.sql e 006_sms_prove.sql');
    }
    throw new Error(`A9 · Supabase ${r.status}: ${testo.slice(0, 200)}`);
  }
  return testo ? JSON.parse(testo) : null;
}

const enc = encodeURIComponent;
const COINCIDENZA_PRINCIPALE = '3963'; // il treno per Ferrara del viaggio di prova

// Colonne "assistenza" e "lingua" (migrazione 007). Se Stefano non l'ha ancora
// eseguita, l'app funziona lo stesso: l'assistenza finisce nel campo nome.
let senza007 = false;
async function con007(fn) {
  if (!senza007) {
    try { return await fn(true); } catch (e) {
      if (!/^A3/.test(e.message)) throw e;
      senza007 = true;
    }
  }
  return fn(false);
}
const linguaDa = (l) => (['en', 'fr', 'de', 'es'].includes(l) ? l : 'it');
const lista = (arr) => `(${arr.join(',')})`;

// L'ultima risposta del capotreno per ogni coincidenza vale per tutto il giorno. Sta in una riga
// "segnaposto" di app_richieste (nessuna tabella nuova): non è una richiesta e non compare mai.
// Lo stato della riga è "annullata"; la risposta e la stazione sono nel campo nome: "confermata|Monselice".
const SEGNAPOSTO = 'risposta-capotreno';
const RISPOSTE_GRUPPO = ['stiamo_chiedendo', 'confermata', 'rifiutata', 'non_serve_piu'];
const STAZIONI_CT = ['Mantova', 'Legnago', 'Monselice', 'Padova', 'Venezia Mestre'];
// I viaggi dell'app cambiano a Monselice: le richieste dei passeggeri sono tutte di questa stazione
const STAZIONE_RICHIESTE = 'Monselice';

async function leggiViaggio() {
  let [v] = await sb(`app_viaggio?id=eq.${VIAGGIO}&select=*`);
  if (!v) {
    [v] = await sb('app_viaggio', { method: 'POST', body: { id: VIAGGIO }, prefer: 'return=representation' });
  }
  return v;
}

// ---------- Notifiche ----------

function soggettoVapid() {
  if (process.env.VAPID_SUBJECT) return process.env.VAPID_SUBJECT.trim();
  const dominio = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  return dominio ? `https://${dominio}` : 'mailto:noreply@example.com';
}

function pushPronto() {
  return Boolean(webpush && process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

async function mandaPush(filtro, titolo, testo, link) {
  if (!pushPronto()) return 0;
  webpush.setVapidDetails(
    soggettoVapid(),
    process.env.VAPID_PUBLIC_KEY.trim(),
    process.env.VAPID_PRIVATE_KEY.trim()
  );
  const iscritti = await sb(`app_push?${filtro}&select=*`);
  const payload = JSON.stringify({ titolo, testo, link: link || '/app/' });
  let inviate = 0;
  await Promise.all(
    iscritti.map(async (s) => {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          payload,
          { TTL: 600, urgency: 'high' }
        );
        inviate++;
      } catch (e) {
        // Telefono che ha tolto il permesso o disinstallato l'app: lo togliamo
        if (e.statusCode === 404 || e.statusCode === 410) {
          await sb(`app_push?endpoint=eq.${enc(s.endpoint)}`, { method: 'DELETE' }).catch(() => {});
        } else {
          console.error('push', e.statusCode, e.body || e.message);
        }
      }
    })
  );
  return inviate;
}

function pushAiViaggiatori(vids, stato) {
  const unici = [...new Set(vids)].filter(validoVid);
  if (!unici.length || !TESTI_PUSH[stato]) return Promise.resolve(0);
  const [titolo, testo] = TESTI_PUSH[stato];
  return mandaPush(
    `ruolo=eq.viaggiatore&viaggiatore_id=in.${lista(unici.map(enc))}`,
    titolo,
    testo,
    '/app/#viaggio'
  );
}

// ---------- Utilità ----------

function validoVid(v) {
  return typeof v === 'string' && v !== SEGNAPOSTO && /^[A-Za-z0-9-]{8,64}$/.test(v);
}

function intero(v, min, max) {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) return null;
  return n;
}

// Il codice breve che il viaggiatore scrive nell'SMS: le prime 6 cifre del suo identificativo
function codiceDa(vid) {
  return vid.replace(/-/g, '').slice(0, 6).toUpperCase();
}

function numeroTreno(v) {
  const t = typeof v === 'string' || typeof v === 'number' ? String(v).replace(/\s/g, '') : '';
  return /^[0-9]{2,6}$/.test(t) ? t : null;
}

function numeroSms() {
  const n = (process.env.SMS_NUMERO || '').replace(/[^0-9+]/g, '');
  return n.length >= 6 && n.length <= 16 ? n : null;
}

// Data e ora italiane, per la prova del ritardo
const giornoRoma = (d) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' }).format(new Date(d));
const oggiRoma = () => giornoRoma(Date.now());

// L'inizio della giornata italiana, con l'ora solare o legale giusta
function mezzanotteRoma() {
  const oggi = oggiRoma();
  const estate = new Date(`${oggi}T00:00:00+02:00`);
  return (giornoRoma(estate) === oggi ? estate : new Date(`${oggi}T00:00:00+01:00`)).toISOString();
}

function piuMinuti(hmm, min) {
  const [h, m] = hmm.split('.').map(Number);
  const t = h * 60 + m + min;
  return `${Math.floor(t / 60) % 24}.${String(t % 60).padStart(2, '0')}`;
}

function margine(v) {
  return cambioMin() - v.minuti_attraversamento - v.ritardo_min;
}

// Le richieste rimaste senza risposta oltre il limite diventano "nessuna_risposta"
async function controllaTimeout(v) {
  const limite = new Date(Date.now() - v.minuti_timeout * 60000).toISOString();
  const scadute = await sb(
    `app_richieste?viaggio_id=eq.${VIAGGIO}&stato=in.(inviata,vista)&aggiornata_il=lt.${enc(limite)}`,
    {
      method: 'PATCH',
      body: { stato: 'nessuna_risposta', aggiornata_il: new Date().toISOString() },
      prefer: 'return=representation',
    }
  );
  if (scadute && scadute.length) {
    await pushAiViaggiatori(scadute.map((r) => r.viaggiatore_id), 'nessuna_risposta');
  }
}

// Le risposte di oggi: una per coincidenza e stazione, vale l'ultima
async function risposteDiOggi() {
  const righe = await sb(
    `app_richieste?viaggiatore_id=eq.${SEGNAPOSTO}&viaggio_id=eq.${VIAGGIO}&creata_il=gte.${enc(mezzanotteRoma())}&select=nome,coincidenza,creata_il&order=creata_il.desc,id.desc`
  );
  const viste = new Set();
  return righe.map((r) => {
    const [st, stazione] = String(r.nome || '').split('|');
    return { stato: st, stazione, coincidenza: r.coincidenza, il: r.creata_il };
  }).filter((r) => {
    const k = `${r.stazione}|${r.coincidenza}`;
    if (!RISPOSTE_GRUPPO.includes(r.stato) || viste.has(k)) return false;
    viste.add(k);
    return true;
  });
}

// La risposta già data per questa coincidenza, da mandare subito a chi chiede dopo
async function rispostaPronta(coincidenza) {
  const co = coincidenza || COINCIDENZA_PRINCIPALE;
  const r = (await risposteDiOggi()).find((x) => x.coincidenza === co && x.stazione === STAZIONE_RICHIESTE);
  return r ? r.stato : null;
}

// ---------- Azioni ----------

async function stato(req) {
  const vid = req.query.vid;
  let v = await leggiViaggio();
  await controllaTimeout(v);
  // Le richieste di oggi, comprese quelle che hanno già avuto risposta: il capotreno vede quante persone ci sono
  const oggi = await con007((nuove) => sb(
    `app_richieste?viaggio_id=eq.${VIAGGIO}&stato=neq.annullata&creata_il=gte.${enc(mezzanotteRoma())}&select=id,viaggiatore_id,nome,stato,fonte,treno,coincidenza,creata_il,aggiornata_il${nuove ? ',assistenza,lingua' : ''}&order=creata_il.asc`
  ));
  const richieste = [];
  const gia_risposte = [];
  const persone = new Set();
  // Dalla più recente: chi ha scritto due volte per la stessa coincidenza conta una volta sola
  [...oggi].reverse().forEach(({ viaggiatore_id: chi, ...r }) => {
    const k = `${chi}|${r.coincidenza || COINCIDENZA_PRINCIPALE}`;
    if (persone.has(k)) return;
    persone.add(k);
    (ATTIVI.includes(r.stato) ? richieste : gia_risposte).unshift(r);
  });
  let mia = null;
  if (validoVid(vid)) {
    [mia] = await sb(
      `app_richieste?viaggiatore_id=eq.${enc(vid)}&viaggio_id=eq.${VIAGGIO}&stato=neq.annullata&select=id,stato,treno,coincidenza,creata_il,aggiornata_il&order=creata_il.desc&limit=1`
    );
  }
  return {
    ok: true,
    ora: new Date().toISOString(),
    viaggio: {
      ritardo_min: v.ritardo_min,
      minuti_attraversamento: v.minuti_attraversamento,
      minuti_timeout: v.minuti_timeout,
      cambio_min: cambioMin(),
      margine_reale: margine(v),
      aggiornato_il: v.aggiornato_il,
    },
    richieste,
    gia_risposte,
    risposte: await risposteDiOggi(),
    mia: mia || null,
    notifiche: { pronte: pushPronto(), chiave: (process.env.VAPID_PUBLIC_KEY || '').trim() || null },
    sms_numero: numeroSms(),
  };
}

async function avvisaCapotreno(fonte, assistenza, coincidenza) {
  const attive = await sb(`app_richieste?viaggio_id=eq.${VIAGGIO}&stato=in.${lista(ATTIVI)}&creata_il=gte.${enc(mezzanotteRoma())}&select=id,coincidenza`);
  const altra = coincidenza && coincidenza !== COINCIDENZA_PRINCIPALE ? coincidenza : null;
  const quante = attive.filter((r) => (altra ? r.coincidenza === altra : !r.coincidenza || r.coincidenza === COINCIDENZA_PRINCIPALE)).length;
  await mandaPush(
    'ruolo=eq.capotreno',
    assistenza ? 'Nuova richiesta con assistenza' : fonte === 'sms' ? 'Nuova richiesta arrivata per SMS' : 'Nuova richiesta di coincidenza',
    `${altra ? `Coincidenza con il treno ${altra}` : `Monselice, treno per Ferrara ${partenzaCoincidenza()}`}: ${quante} ${quante === 1 ? 'persona' : 'persone'}.`,
    '/app/#bordo'
  );
}

async function nuovaRichiesta(b) {
  if (!validoVid(b.vid)) throw new Error('V1 · identificativo non valido');
  const nome = typeof b.nome === 'string' ? b.nome.trim().slice(0, 60) : '';
  const fonte = b.fonte === 'sms' ? 'sms' : 'app';
  const assistenza = b.assistenza === true;
  const lingua = linguaDa(b.lingua);
  const [esistente] = await sb(
    `app_richieste?viaggiatore_id=eq.${enc(b.vid)}&viaggio_id=eq.${VIAGGIO}&stato=in.${lista(ATTIVI)}&select=*&limit=1`
  );
  if (esistente) {
    const stessoTreno = (esistente.treno || null) === numeroTreno(b.treno) && (esistente.coincidenza || null) === numeroTreno(b.coincidenza);
    if (stessoTreno && giornoRoma(esistente.creata_il) === oggiRoma()) return { ok: true, richiesta: esistente };
    // Richiesta rimasta aperta da un altro viaggio o da un altro giorno: si chiude e se ne apre una nuova
    await sb(`app_richieste?id=eq.${esistente.id}`, { method: 'PATCH', body: { stato: 'annullata', aggiornata_il: new Date().toISOString() } });
  }
  // Se la Regia ha già inserito a mano l'SMS di questo viaggiatore (stesso codice),
  // non creiamo un doppione: la richiesta diventa sua e la segue nell'app.
  const [daSms] = await sb(
    `app_richieste?viaggiatore_id=eq.sms-${codiceDa(b.vid)}&viaggio_id=eq.${VIAGGIO}&stato=in.${lista(ATTIVI)}&select=*&limit=1`
  );
  if (daSms) {
    const [r] = await con007((nuove) => sb(`app_richieste?id=eq.${daSms.id}`, {
      method: 'PATCH',
      body: nuove && assistenza
        ? { viaggiatore_id: b.vid, nome: daSms.nome || nome || null, assistenza: true }
        : { viaggiatore_id: b.vid, nome: daSms.nome || nome || (assistenza ? 'Assistenza' : null) },
      prefer: 'return=representation',
    }));
    return { ok: true, richiesta: r, unita_a_sms: true };
  }
  const base = {
    viaggio_id: VIAGGIO,
    viaggiatore_id: b.vid,
    fonte,
    treno: numeroTreno(b.treno),
    coincidenza: numeroTreno(b.coincidenza),
  };
  const pronta = await rispostaPronta(base.coincidenza);
  if (pronta) base.stato = pronta;
  const [r] = await con007((nuove) => sb('app_richieste', {
    method: 'POST',
    body: nuove
      ? { ...base, nome: nome || null, assistenza, lingua }
      : { ...base, nome: nome || (assistenza ? 'Assistenza' : null) },
    prefer: 'return=representation',
  }));
  // Il capotreno ha già risposto per questa coincidenza: il passeggero riceve subito la stessa risposta
  if (pronta) await pushAiViaggiatori([b.vid], pronta);
  else await avvisaCapotreno(fonte, assistenza, base.coincidenza);
  return { ok: true, richiesta: r, automatica: Boolean(pronta) };
}

// La Regia copia nell'app una richiesta arrivata per SMS al numero del gruppo
async function smsRegia(b) {
  const treno = numeroTreno(b.treno);
  const coincidenza = numeroTreno(b.coincidenza);
  if (!treno || !coincidenza) throw new Error('V5 · scrivi i due numeri di treno (solo cifre)');
  const nome = typeof b.nome === 'string' ? b.nome.trim().slice(0, 60) : '';
  const assistenza = b.assistenza === true;
  const lingua = linguaDa(b.lingua);
  const codice = typeof b.codice === 'string' ? b.codice.trim().toUpperCase() : '';
  let vidSms;
  if (codice) {
    if (!/^[0-9A-F]{6}$/.test(codice)) throw new Error('V5 · il codice ha 6 caratteri (cifre e lettere A-F)');
    // Se la stessa persona ha già mandato la richiesta anche dall'app, non la doppiamo
    const gia = await sb(
      `app_richieste?viaggio_id=eq.${VIAGGIO}&stato=in.${lista(ATTIVI)}&viaggiatore_id=ilike.${codice.toLowerCase()}*&select=id&limit=1`
    );
    if (gia.length) return { ok: true, gia_presente: true };
    vidSms = `sms-${codice}`;
  } else {
    vidSms = `sms-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  }
  const [esistente] = await sb(
    `app_richieste?viaggiatore_id=eq.${enc(vidSms)}&viaggio_id=eq.${VIAGGIO}&stato=in.${lista(ATTIVI)}&select=id&limit=1`
  );
  if (esistente) return { ok: true, gia_presente: true };
  const base = { viaggio_id: VIAGGIO, viaggiatore_id: vidSms, fonte: 'sms', treno, coincidenza };
  const pronta = await rispostaPronta(coincidenza);
  if (pronta) base.stato = pronta;
  await con007((nuove) => sb('app_richieste', {
    method: 'POST',
    body: nuove
      ? { ...base, nome: nome || null, assistenza, lingua }
      : { ...base, nome: nome || (assistenza ? 'Assistenza' : null) },
  }));
  if (!pronta) await avvisaCapotreno('sms', assistenza, coincidenza);
  return { ok: true, automatica: Boolean(pronta) };
}

// ---------- Prova del ritardo ----------
// Il viaggiatore non manda orari: li calcola il server dal ritardo registrato.
async function salvaProva(b) {
  if (!validoVid(b.vid)) throw new Error('V1 · identificativo non valido');
  const v = await leggiViaggio();
  const [mia] = await sb(
    `app_richieste?viaggiatore_id=eq.${enc(b.vid)}&viaggio_id=eq.${VIAGGIO}&stato=neq.annullata&or=(coincidenza.is.null,coincidenza.eq.${COINCIDENZA_PRINCIPALE})&select=stato&order=creata_il.desc&limit=1`
  );
  // Coincidenza persa: il capotreno ha detto di no, oppure nessuno ha risposto
  const persa = Boolean(mia && ['rifiutata', 'nessuna_risposta'].includes(mia.stato));
  if (!v.ritardo_min && !persa) return { ok: true, salvata: false, prove: await leggiProve(b.vid) };
  const data = oggiRoma();
  const [prima] = await sb(
    `app_prove_ritardo?viaggiatore_id=eq.${enc(b.vid)}&data=eq.${data}&treno=eq.${TRENO_1.numero}&select=*`
  );
  // Teniamo il ritardo più alto visto nella giornata
  const ritardo = Math.max(v.ritardo_min, prima ? prima.ritardo_min : 0);
  const coincidenzaPersa = persa || Boolean(prima && prima.coincidenza_persa);
  if (prima && prima.ritardo_min === ritardo && prima.coincidenza_persa === coincidenzaPersa) {
    return { ok: true, salvata: false, prove: await leggiProve(b.vid) };
  }
  await sb('app_prove_ritardo?on_conflict=viaggiatore_id,data,treno', {
    method: 'POST',
    body: {
      viaggiatore_id: b.vid,
      data,
      treno: TRENO_1.numero,
      stazione: TRENO_1.stazione,
      orario_previsto: TRENO_1.arrivo,
      orario_reale: piuMinuti(TRENO_1.arrivo, ritardo),
      ritardo_min: ritardo,
      coincidenza_persa: coincidenzaPersa,
      destinazione: DESTINAZIONE.nome,
      arrivo_previsto: DESTINAZIONE.arrivo,
      arrivo_reale: coincidenzaPersa ? DESTINAZIONE.arrivo_alternativa : null,
      aggiornata_il: new Date().toISOString(),
    },
    prefer: 'resolution=merge-duplicates',
  });
  return { ok: true, salvata: true, prove: await leggiProve(b.vid) };
}

function leggiProve(vid) {
  return sb(
    `app_prove_ritardo?viaggiatore_id=eq.${enc(vid)}&select=data,treno,stazione,orario_previsto,orario_reale,ritardo_min,coincidenza_persa,destinazione,arrivo_previsto,arrivo_reale,creata_il,aggiornata_il&order=data.desc&limit=30`
  );
}

async function prove(req) {
  if (!validoVid(req.query.vid)) throw new Error('V1 · identificativo non valido');
  return { ok: true, prove: await leggiProve(req.query.vid) };
}

async function annulla(b) {
  if (!validoVid(b.vid)) throw new Error('V1 · identificativo non valido');
  await sb(`app_richieste?viaggiatore_id=eq.${enc(b.vid)}&viaggio_id=eq.${VIAGGIO}`, {
    method: 'PATCH',
    body: { stato: 'annullata', aggiornata_il: new Date().toISOString() },
  });
  return { ok: true };
}

async function rispondi(b) {
  const da = RISPOSTE[b.stato];
  if (!da) throw new Error('V2 · risposta non valida');
  // Il capotreno può rispondere per una sola coincidenza (es. solo chi va a Ferrara)
  const co = numeroTreno(b.coincidenza);
  const filtro = !co ? '' : co === COINCIDENZA_PRINCIPALE
    ? `&or=(coincidenza.is.null,coincidenza.eq.${co})`
    : `&coincidenza=eq.${co}`;
  const gruppo = co && RISPOSTE_GRUPPO.includes(b.stato);
  if (gruppo) {
    const stazione = STAZIONI_CT.includes(b.stazione) ? b.stazione : STAZIONE_RICHIESTE;
    await sb('app_richieste', {
      method: 'POST',
      body: { viaggio_id: VIAGGIO, viaggiatore_id: SEGNAPOSTO, nome: `${b.stato}|${stazione}`, coincidenza: co, stato: 'annullata' },
    });
    if (stazione !== STAZIONE_RICHIESTE) return { ok: true, cambiate: 0 };
  }
  // La risposta è una sola per tutto il gruppo: se il capotreno la cambia, cambia anche per chi ne aveva già una
  const stati = gruppo ? [...new Set([...ATTIVI, ...RISPOSTE_GRUPPO])].filter((x) => x !== b.stato) : da;
  const cambiate = await sb(`app_richieste?viaggio_id=eq.${VIAGGIO}&stato=in.${lista(stati)}&creata_il=gte.${enc(mezzanotteRoma())}${filtro}`, {
    method: 'PATCH',
    body: { stato: b.stato, aggiornata_il: new Date().toISOString() },
    prefer: 'return=representation',
  });
  await pushAiViaggiatori(cambiate.map((r) => r.viaggiatore_id), b.stato);
  return { ok: true, cambiate: cambiate.length };
}

async function regia(b) {
  if (b.azzera) {
    await sb(`app_richieste?viaggio_id=eq.${VIAGGIO}`, { method: 'DELETE' });
    await sb(`app_viaggio?id=eq.${VIAGGIO}`, {
      method: 'PATCH',
      body: { ritardo_min: 0, aggiornato_il: new Date().toISOString() },
    });
    return { ok: true, azzerata: true };
  }
  const prima = await leggiViaggio();
  const modifiche = {};
  const r = intero(b.ritardo_min, 0, 180);
  const a = intero(b.minuti_attraversamento, 0, 30);
  const t = intero(b.minuti_timeout, 1, 60);
  if (r !== null) modifiche.ritardo_min = r;
  if (a !== null) modifiche.minuti_attraversamento = a;
  if (t !== null) modifiche.minuti_timeout = t;
  if (!Object.keys(modifiche).length) throw new Error('V3 · nessun valore valido');
  modifiche.aggiornato_il = new Date().toISOString();
  const [dopo] = await sb(`app_viaggio?id=eq.${VIAGGIO}`, {
    method: 'PATCH',
    body: modifiche,
    prefer: 'return=representation',
  });

  let inviate = 0;
  if (r !== null && r !== prima.ritardo_min) {
    const m = margine(dopo);
    const titolo = r === 0 ? 'Il 6.44 è in orario' : `Il 6.44 ha ${r} minuti di ritardo previsto a Monselice`;
    const testo =
      m >= 3 ? 'Il cambio è tranquillo.' : m >= 0 ? `Cambio stretto: ci sono ${cambioMin() - r} minuti.` : 'Cambio a rischio. Apri l\'app per avvisare il capotreno.';
    inviate = await mandaPush('ruolo=eq.viaggiatore', titolo, testo, '/app/#viaggio');
  }
  return { ok: true, viaggio: dopo, notifiche_inviate: inviate };
}

async function pushIscrivi(b) {
  const s = b.subscription || {};
  const keys = s.keys || {};
  if (typeof s.endpoint !== 'string' || !/^https:\/\//.test(s.endpoint) || s.endpoint.length > 1000) {
    throw new Error('V4 · iscrizione non valida');
  }
  if (typeof keys.p256dh !== 'string' || typeof keys.auth !== 'string') throw new Error('V4 · iscrizione non valida');
  const ruolo = b.ruolo === 'capotreno' ? 'capotreno' : 'viaggiatore';
  await sb('app_push?on_conflict=endpoint', {
    method: 'POST',
    body: {
      endpoint: s.endpoint,
      p256dh: keys.p256dh.slice(0, 200),
      auth: keys.auth.slice(0, 100),
      ruolo,
      viaggiatore_id: validoVid(b.vid) ? b.vid : null,
    },
    prefer: 'resolution=merge-duplicates',
  });
  return { ok: true };
}

const corto = (x, n) => (typeof x === 'string' ? x.trim().slice(0, n) : '');
const linkApp = (l) => (typeof l === 'string' && /^\/app\/[\w#\-/.?=&]*$/.test(l) ? l : '/app/');

async function pushProva(b) {
  if (typeof b.endpoint !== 'string') throw new Error('V4 · iscrizione non valida');
  // Prova dell'avviso del cambio: si aspetta qualche secondo, per bloccare il telefono
  const attesa = Math.max(0, Math.min(Number(b.attesa) || 0, 8));
  if (attesa) await new Promise((ok) => setTimeout(ok, attesa * 1000));
  const n = await mandaPush(
    `endpoint=eq.${enc(b.endpoint)}`,
    corto(b.titolo, 80) || 'Notifiche attive',
    corto(b.testo, 240) || 'Da ora ti avvisiamo se il tuo treno ritarda o se il capotreno risponde.',
    '/app/'
  );
  return { ok: true, inviate: n };
}

// ---------- Avvisi programmati del viaggio (migrazione 008) ----------

async function sbPromemoria(percorso, opzioni) {
  try {
    return await sb(percorso, opzioni);
  } catch (e) {
    if (/^A2/.test(e.message)) throw new Error('A4 · manca la tabella degli avvisi: eseguire supabase/migrations/008_promemoria.sql');
    throw e;
  }
}

async function promemoria(b) {
  if (typeof b.endpoint !== 'string' || !/^https:\/\//.test(b.endpoint) || b.endpoint.length > 1000) {
    throw new Error('V4 · iscrizione non valida');
  }
  const viaggio = corto(b.viaggio, 120);
  if (!viaggio) throw new Error('V5 · viaggio mancante');
  // Si tolgono gli avvisi non ancora mandati di questo viaggio, poi si scrivono quelli nuovi
  await sbPromemoria(`app_promemoria?endpoint=eq.${enc(b.endpoint)}&viaggio=eq.${enc(viaggio)}&inviato=is.false`, { method: 'DELETE' });
  if (b.togli) return { ok: true, programmati: 0 };
  const adesso = Date.now();
  const righe = (Array.isArray(b.avvisi) ? b.avvisi : []).slice(0, 40).map((a) => {
    const quando = new Date(a && a.invia_alle);
    return {
      endpoint: b.endpoint,
      viaggiatore_id: validoVid(b.vid) ? b.vid : null,
      viaggio,
      chiave: corto(a && a.chiave, 40) || 'avviso',
      invia_alle: isNaN(quando) ? null : quando.toISOString(),
      titolo: corto(a && a.titolo, 80),
      testo: corto(a && a.testo, 240),
      link: linkApp(a && a.link),
      inviato: false,
    };
  }).filter((r) => r.invia_alle && r.titolo && Date.parse(r.invia_alle) > adesso - 60000 && Date.parse(r.invia_alle) < adesso + 400 * 86400000);
  if (righe.length) {
    await sbPromemoria('app_promemoria?on_conflict=endpoint,viaggio,chiave', { method: 'POST', body: righe, prefer: 'resolution=merge-duplicates' });
  }
  return { ok: true, programmati: righe.length };
}

// Il nome del viaggio abituale è "abit:16981:it:…" (treno di partenza e lingua dell'app)
const SITUAZIONE = {
  it: ['Adesso è in orario.', 'Adesso ha # min di ritardo.', 'Il treno è soppresso.'],
  en: ['It is on time right now.', 'It is # min late right now.', 'The train is cancelled.'],
  fr: ['Il est à l\'heure en ce moment.', 'Il a # min de retard en ce moment.', 'Le train est supprimé.'],
  de: ['Er ist gerade pünktlich.', 'Er hat gerade # Min. Verspätung.', 'Der Zug fällt aus.'],
  es: ['Ahora va puntual.', 'Ahora lleva # min de retraso.', 'El tren está suprimido.'],
};
function abituale(viaggio) {
  const m = /^abit:(\d{2,6}):([a-z]{2}):/.exec(viaggio || '');
  return m ? { treno: m[1], lingua: m[2] } : {};
}

async function inviaPromemoria() {
  if (!pushPronto()) return { ok: true, inviati: 0, motivo: 'notifiche non configurate' };
  const adesso = new Date();
  const da = new Date(adesso.getTime() - 15 * 60000).toISOString();
  const pronti = await sbPromemoria(
    `app_promemoria?inviato=is.false&invia_alle=lte.${enc(adesso.toISOString())}&invia_alle=gte.${enc(da)}&select=id,endpoint,viaggio,titolo,testo,link&order=invia_alle&limit=100`
  );
  if (pronti.length) {
    // Segnati subito come inviati: così non partono due volte
    await sbPromemoria(`app_promemoria?id=in.${lista(pronti.map((r) => r.id))}`, { method: 'PATCH', body: { inviato: true } });
  }
  // "Fai spesso questa tratta?": al testo si aggiunge com'è messo il treno in questo momento
  const numeri = [...new Set(pronti.map((r) => abituale(r.viaggio).treno).filter(Boolean))];
  const situazione = {};
  await Promise.all(numeri.map(async (n) => { situazione[n] = await ritardi.adesso(n); }));
  pronti.forEach((r) => {
    const { treno, lingua } = abituale(r.viaggio);
    const s = treno && situazione[treno];
    if (!s || !s.trovato || (!s.partito && !s.soppresso)) return;
    const [inOrario, ritardo, soppresso] = SITUAZIONE[lingua] || SITUAZIONE.it;
    r.testo = `${r.testo} ${s.soppresso ? soppresso : s.ritardo > 0 ? ritardo.replace('#', s.ritardo) : inOrario}`;
  });
  let inviati = 0;
  for (const r of pronti) inviati += await mandaPush(`endpoint=eq.${enc(r.endpoint)}`, r.titolo, r.testo, r.link);
  // Pulizia: avvisi di più di due giorni fa
  await sbPromemoria(`app_promemoria?invia_alle=lt.${enc(new Date(adesso.getTime() - 2 * 86400000).toISOString())}`, { method: 'DELETE' }).catch(() => {});
  return { ok: true, inviati };
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const azione = req.query.azione;
  try {
    if (req.method === 'GET' && azione === 'stato') return res.status(200).json(await stato(req));
    if (req.method === 'GET' && azione === 'prove') return res.status(200).json(await prove(req));
    if (req.method === 'GET' && azione === 'statistiche') {
      res.setHeader('Cache-Control', 'public, max-age=120');
      return res.status(200).json(await ritardi.statistiche(req.query.treno));
    }
    if (req.method === 'GET' && azione === 'adesso') {
      res.setHeader('Cache-Control', 'public, max-age=15, s-maxage=25');
      return res.status(200).json(await ritardi.adesso(req.query.treno));
    }
    if (req.method !== 'POST') return res.status(405).json({ ok: false, errore: 'Metodo non permesso' });
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    const azioni = {
      richiesta: nuovaRichiesta,
      annulla,
      rispondi,
      regia,
      'push-iscrivi': pushIscrivi,
      'push-prova': pushProva,
      promemoria,
      // Il timer di Supabase chiama ogni minuto: ogni 10 minuti si raccolgono anche i ritardi
      'invia-promemoria': async (x) => {
        const giro = new Date().getUTCMinutes() % 10 === 3 ? ritardi.raccogli().catch((e) => ({ ok: false, errore: e.message })) : null;
        const esito = await inviaPromemoria(x);
        return giro ? { ...esito, ritardi: await giro } : esito;
      },
      'raccogli-ritardi': () => ritardi.raccogli(),
      'sms-regia': smsRegia,
      prova: salvaProva,
    };
    if (!azioni[azione]) return res.status(404).json({ ok: false, errore: 'Azione sconosciuta' });
    return res.status(200).json(await azioni[azione](b));
  } catch (e) {
    console.error('app', azione, e.message);
    const codice = (e.message.match(/^([AV]\d)/) || [])[1] || 'A9';
    const status = codice.startsWith('V') ? 400 : 500;
    return res.status(status).json({ ok: false, errore: e.message.split(':')[0], codice });
  }
};

