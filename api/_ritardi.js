// DE CIA · Storico dei ritardi (statistiche di puntualità degli ultimi 30 giorni)
//
// Trenitalia non pubblica gratis lo storico dei ritardi. ViaggiaTreno però mostra,
// per ogni treno di OGGI, il ritardo reale fermata per fermata. Quindi l'app lo
// raccoglie da sola, giorno per giorno, e costruisce lo storico a 30 giorni:
//
// - ogni 10 minuti (lo fa partire il timer di Supabase che già chiama il sito ogni
//   minuto per gli avvisi, migrazione 008) si leggono su ViaggiaTreno i treni della
//   tratta che hanno finito la corsa da almeno 15 minuti e non sono ancora salvati;
// - i ritardi si salvano in un file JSON nello spazio file di Supabase
//   (contenitore privato "app-dati", creato da solo: nessun SQL da eseguire);
// - ?azione=statistiche&treno=3988 restituisce i dati di quel treno all'app.
//
// - ?azione=adesso&treno=3988 dice dov'è un treno di OGGI in questo momento: ritardo,
//   fermate già fatte e binari, letti da ViaggiaTreno (posizione e cambio in tempo reale).
//
// I file che iniziano con "_" in api/ non diventano indirizzi del sito su Vercel.

const fs = require('fs');
const path = require('path');

const VT = 'https://www.viaggiatreno.it/infomobilita/resteasy/viaggiatreno';
const UA = 'Mozilla/5.0 (compatible; Coincidenze-DE-CIA/1.0; prototipo universitario)';
const CONTENITORE = 'app-dati';
const FILE = 'ritardi/storico.json';
const GIORNI = 35; // se ne tengono un po' più di 30
const STAZIONI_TRATTA = ['Bevilacqua', 'Monselice', 'Ferrara'];

// ---------- Orari della tratta (gli stessi dell'app) ----------
let ORARI = null;
function orari() {
  if (ORARI) return ORARI;
  const testo = fs.readFileSync(path.join(process.cwd(), 'app', 'orari-tratta.js'), 'utf8');
  ORARI = JSON.parse(testo.slice(testo.indexOf('{'), testo.lastIndexOf('}') + 1));
  return ORARI;
}

// Data e ora di Roma
function roma(d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false, weekday: 'short',
  }).formatToParts(d).map((x) => [x.type, x.value]));
  const ora = +p.hour % 24;
  return { ymd: `${p.year}${p.month}${p.day}`, minuti: ora * 60 + +p.minute, dow: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday), anno: p.year, mese: p.month, giorno: p.day };
}
const minutiRoma = (ms) => roma(new Date(ms)).minuti;

function corseDelGiorno(r) {
  const O = orari();
  const attivi = O.servizi.map(([giorni, dal, al, piu, meno]) => {
    if (meno && meno.includes(r.ymd)) return false;
    if (piu && piu.includes(r.ymd)) return true;
    return giorni[r.dow] === '1' && dal <= r.ymd && r.ymd <= al;
  });
  const nostre = STAZIONI_TRATTA.map((n) => O.nomi.indexOf(n));
  return O.corse.filter((c) => attivi[c.s] && c.f.some((f) => nostre.includes(f[0])));
}
const fineCorsa = (c) => { const u = c.f[c.f.length - 1]; return u[1] == null ? u[2] : u[1]; };
const inizioCorsa = (c) => { const p = c.f[0]; return p[2] == null ? p[1] : p[2]; };

// ---------- Spazio file di Supabase ----------
function intestazioni(extra) {
  const chiave = (process.env.SUPABASE_SECRET_KEY || '').trim();
  const h = { apikey: chiave, ...extra };
  h.Authorization = `Bearer ${chiave}`;
  return h;
}
const urlSb = () => (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '').replace(/\/rest\/v1$/, '');

async function leggiStorico() {
  const r = await fetch(`${urlSb()}/storage/v1/object/${CONTENITORE}/${FILE}?t=${Date.now()}`, { headers: intestazioni() });
  if (r.status === 400 || r.status === 404) return { v: 1, inizio: null, origini: {}, corse: {}, giri: 0 };
  if (!r.ok) throw new Error(`R1 · lettura storico ${r.status}: ${(await r.text()).slice(0, 160)}`);
  return r.json();
}
async function scriviStorico(s) {
  const corpo = JSON.stringify(s);
  const prova = () => fetch(`${urlSb()}/storage/v1/object/${CONTENITORE}/${FILE}`, {
    method: 'POST', headers: intestazioni({ 'Content-Type': 'application/json', 'x-upsert': 'true', 'cache-control': 'no-cache' }), body: corpo,
  });
  let r = await prova();
  if (!r.ok) {
    const t = await r.text();
    if (/bucket|not.?found/i.test(t) || r.status === 404) {
      // primo giro: il contenitore privato non esiste ancora
      await fetch(`${urlSb()}/storage/v1/bucket`, {
        method: 'POST', headers: intestazioni({ 'Content-Type': 'application/json' }), body: JSON.stringify({ id: CONTENITORE, name: CONTENITORE, public: false }),
      });
      r = await prova();
      if (!r.ok) throw new Error(`R2 · scrittura storico ${r.status}: ${(await r.text()).slice(0, 160)}`);
    } else throw new Error(`R2 · scrittura storico ${r.status}: ${t.slice(0, 160)}`);
  }
}

// ---------- ViaggiaTreno ----------
async function vt(percorso, ms = 6000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(`${VT}/${percorso}`, { headers: { 'User-Agent': UA, Accept: 'application/json, text/plain, */*' }, signal: ctrl.signal });
    if (r.status === 204) return null;
    if (!r.ok) throw new Error(`ViaggiaTreno ${r.status}`);
    return await r.text();
  } finally { clearTimeout(t); }
}

// "3988 - FERRARA - 20/12/26|3988-S05043-1766185200000" → { codice, ms }
async function trovaOrigine(numero, r) {
  const t = await vt(`cercaNumeroTrenoTrenoAutocomplete/${numero}`);
  if (!t) return null;
  const oggi = `${r.giorno}/${r.mese}/${r.anno.slice(2)}`;
  const righe = t.trim().split('\n').map((x) => x.split('|')).filter((x) => x[1]);
  const scelta = righe.find((x) => x[0].includes(oggi)) || righe[0];
  if (!scelta) return null;
  const [num, codice, ms] = scelta[1].trim().split('-');
  return num === String(numero) ? { codice, ms: +ms } : null;
}

const numero = (x) => (typeof x === 'number' && isFinite(x) ? Math.round(x) : null);

// Legge un treno di oggi e tiene solo le fermate che sono anche negli orari dell'app
async function leggiTreno(c, r) {
  const o = await trovaOrigine(c.n, r);
  if (!o) return null;
  const t = await vt(`andamentoTreno/${o.codice}/${c.n}/${o.ms}`);
  if (!t) return null;
  const j = JSON.parse(t);
  const tipo = j.tipoTreno || '';
  const soppressoTutto = tipo === 'ST' || (j.provvedimento === 1 && tipo !== 'PG');
  const f = [];
  (j.fermate || []).forEach((x) => {
    if (!x || !x.programmata) return;
    const m = minutiRoma(x.programmata);
    const k = c.f.findIndex((y) => y[1] === m || y[2] === m);
    if (k < 0) return;
    const soppressa = soppressoTutto || x.actualFermataType === 3 ? 1 : 0;
    const ra = x.arrivoReale ? numero(x.ritardoArrivo) : null;
    const rp = x.partenzaReale ? numero(x.ritardoPartenza) : null;
    if (ra === null && rp === null && !soppressa) return; // nessun rilevamento
    f.push([c.f[k][0], ra, rp, soppressa]);
  });
  if (!f.length && !soppressoTutto) return null;
  return { d: r.ymd, n: c.n, c: c.c, s: soppressoTutto ? 1 : 0, f };
}

// ---------- Il treno in questo momento ----------
// Per ogni fermata: [nome, ritardo arrivo, ritardo partenza, soppressa, binario arrivo, binario partenza]
const binario = (...v) => { const b = v.find((x) => x != null && String(x).trim()); return b ? String(b).trim().slice(0, 6) : null; };
const cacheAdesso = {};
// L'ultimo punto in cui la rete ha visto il treno: ['Terme Euganee', '10.24'], oppure null
function ultimoRilevamento(j) {
  const nome = String(j.stazioneUltimoRilevamento || '').trim();
  const quando = Number(j.oraUltimoRilevamento);
  if (!/[a-z]/i.test(nome) || !quando) return null;
  const m = minutiRoma(quando);
  const bello = nome.toLowerCase().replace(/(^|[\s.'\-/])(\p{L})/gu, (x, a, b) => a + b.toUpperCase()).slice(0, 40);
  return [bello, `${Math.floor(m / 60)}.${String(m % 60).padStart(2, '0')}`];
}
async function leggiAdesso(n) {
  const r = roma();
  const c = corseDelGiorno(r).find((x) => x.n === n);
  if (!c) return { ok: true, treno: n, trovato: false };
  const o = await trovaOrigine(n, r);
  if (!o || roma(new Date(o.ms)).ymd !== r.ymd) return { ok: true, treno: n, trovato: false };
  const t = await vt(`andamentoTreno/${o.codice}/${n}/${o.ms}`);
  if (!t) return { ok: true, treno: n, trovato: false };
  const j = JSON.parse(t);
  const tipo = j.tipoTreno || '';
  const soppresso = tipo === 'ST' || (j.provvedimento === 1 && tipo !== 'PG');
  const fermate = [];
  (j.fermate || []).forEach((x) => {
    if (!x || !x.programmata) return;
    const m = minutiRoma(x.programmata);
    const f = c.f.find((y) => y[1] === m || y[2] === m);
    if (!f) return;
    fermate.push([
      orari().nomi[f[0]],
      x.arrivoReale ? numero(x.ritardoArrivo) : null,
      x.partenzaReale ? numero(x.ritardoPartenza) : null,
      soppresso || x.actualFermataType === 3 ? 1 : 0,
      binario(x.binarioEffettivoArrivoDescrizione, x.binarioProgrammatoArrivoDescrizione),
      binario(x.binarioEffettivoPartenzaDescrizione, x.binarioProgrammatoPartenzaDescrizione),
    ]);
  });
  const partito = fermate.some((f) => f[1] !== null || f[2] !== null);
  return { ok: true, treno: n, trovato: true, soppresso, partito, ritardo: partito ? numero(j.ritardo) || 0 : 0, ultimo: ultimoRilevamento(j), fermate };
}
async function adesso(treno) {
  const n = String(treno || '').replace(/\D/g, '').slice(0, 6);
  if (!n) throw new Error('V7 · numero del treno mancante');
  const c = cacheAdesso[n];
  if (c && Date.now() - c.il < 25000) return c.p;
  const p = leggiAdesso(n).catch((e) => {
    delete cacheAdesso[n];
    // ViaggiaTreno non risponde: l'app usa l'orario ufficiale
    console.error('adesso', n, e.message);
    return { ok: true, treno: n, trovato: false, motivo: 'ViaggiaTreno non risponde' };
  });
  cacheAdesso[n] = { il: Date.now(), p };
  return p;
}

// Un giro di raccolta: i treni di oggi finiti da almeno 15 minuti e non ancora salvati
async function raccogli({ forza = false, max = 24 } = {}) {
  if (!urlSb()) return { ok: false, motivo: 'manca SUPABASE_URL' };
  const inizioGiro = Date.now();
  const r = roma();
  const st = await leggiStorico();
  if (!forza && st.ultimo && inizioGiro - st.ultimo < 4 * 60000) return { ok: true, saltato: 'giro recente' };
  st.ultimo = inizioGiro;
  st.giri = (st.giri || 0) + 1;
  if (!st.inizio) st.inizio = r.ymd;
  const fatte = new Set(Object.keys(st.corse).filter((k) => k.startsWith(`${r.ymd}|`)).map((k) => k.split('|')[1]));
  const tentativi = st.tentativi && st.tentativi.d === r.ymd ? st.tentativi : { d: r.ymd, n: {} };
  const pronte = corseDelGiorno(r)
    .filter((c) => !fatte.has(c.n) && inizioCorsa(c) <= fineCorsa(c) && fineCorsa(c) + 15 <= r.minuti && (tentativi.n[c.n] || 0) < 3)
    .sort((a, b) => fineCorsa(a) - fineCorsa(b))
    .slice(0, max);
  let salvate = 0;
  const errori = [];
  const coda = [...pronte];
  const lavora = async () => {
    while (coda.length && Date.now() - inizioGiro < 12000) {
      const c = coda.shift();
      try {
        const x = await leggiTreno(c, r);
        if (x) { st.corse[`${r.ymd}|${c.n}`] = x; salvate += 1; } else tentativi.n[c.n] = (tentativi.n[c.n] || 0) + 1;
      } catch (e) {
        tentativi.n[c.n] = (tentativi.n[c.n] || 0) + 1;
        if (errori.length < 3) errori.push(`${c.n}: ${e.message}`);
      }
    }
  };
  await Promise.all([lavora(), lavora(), lavora(), lavora(), lavora()]);
  st.tentativi = tentativi;
  if (errori.length) st.errori = errori.map((e) => `${r.ymd} ${e}`);
  // si tengono solo gli ultimi giorni
  const limite = roma(new Date(Date.now() - GIORNI * 86400000)).ymd;
  Object.keys(st.corse).forEach((k) => { if (k.slice(0, 8) < limite) delete st.corse[k]; });
  delete st.origini;
  await scriviStorico(st);
  cache = null;
  return { ok: true, oggi: r.ymd, pronte: pronte.length, salvate, totale: Object.keys(st.corse).length, errori };
}

// ---------- Lettura per l'app ----------
let cache = null;
async function statistiche(treno) {
  const n = String(treno || '').replace(/\D/g, '').slice(0, 6);
  if (!n) throw new Error('V7 · numero del treno mancante');
  if (!cache || Date.now() - cache.il > 5 * 60000) cache = { il: Date.now(), st: await leggiStorico() };
  const O = orari();
  const st = cache.st;
  const corse = Object.values(st.corse || {})
    .filter((x) => x.n === n)
    .sort((a, b) => (a.d < b.d ? 1 : -1))
    .map((x) => ({ d: x.d, s: x.s, f: x.f.map(([i, ra, rp, s]) => [O.nomi[i], ra, rp, s]) }));
  const tentativi = st.tentativi && st.tentativi.n ? st.tentativi.n[n] || 0 : 0;
  return { ok: true, treno: n, dal: st.inizio || null, oggi: roma().ymd, giri: st.giri || 0, ultimo_giro: st.ultimo ? new Date(st.ultimo).toISOString() : null, salvate_totali: Object.keys(st.corse || {}).length, tentativi_oggi: tentativi, ultimi_errori: st.errori || [], corse };
}

module.exports = { raccogli, statistiche, adesso };
