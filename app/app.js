// DE CIA · Prototipo dell'app Coincidenze
//
// Pagine: 1) scelta del ruolo  2) accesso (account passeggero, oppure matricola/CID
// del capotreno)  3) il viaggio o il treno in servizio  4) notifiche  5) profilo.
// La Regia (solo per il gruppo) resta raggiungibile da /app/#regia.
//
// L'accesso è finto ma realistico: i dati restano su questo telefono e non c'è un
// server di password (costo zero). Per collegarlo in futuro a un sistema vero basta
// cambiare le funzioni del blocco "Accesso" (creaAccount, accedi, accessoCapotreno).
(function () {
  'use strict';

  const D = window.DATI;
  // Fermate dei treni del viaggio di prova: dall'orario ufficiale (app/orari-tratta.js),
  // così coincidono sempre con i dati Trenitalia. Orario di arrivo a ogni fermata,
  // di partenza alla prima e alla stazione dove sale il passeggero.
  (function fermateUfficiali() {
    const O = window.ORARI;
    if (!O || !D.percorsi) return;
    const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    D.viaggio.treni.forEach((t) => {
      const c = O.corse.find((x) => x.n === t.numero);
      if (!c) return;
      D.percorsi[t.numero] = c.f.map(([st, ar, pa], k) => [O.nomi[st], hm(k === 0 || O.nomi[st] === t.da ? pa : ar)]);
    });
  }());
  const LOC = window.LINGUA.locale; // formato di date e ore nella lingua scelta
  const API = '/api/app';
  const OGNI_MS = 4000;
  const $ = (id) => document.getElementById(id);
  const schermo = $('schermo');
  const erroreEl = $('errore');

  // ---------- Icone (disegni semplici a linea, stile Lucide, licenza ISC) ----------
  const ICONE = {
    treno: '<path d="M8 3.1V7a4 4 0 0 0 8 0V3.1"/><path d="m9 15-1-1"/><path d="m15 15 1-1"/><path d="M9 19c-2.8 0-5-2.2-5-5v-4a8 8 0 0 1 16 0v4c0 2.8-2.2 5-5 5Z"/><path d="m8 19-2 3"/><path d="m16 19 2 3"/>',
    campana: '<path d="M10.27 21a2 2 0 0 0 3.46 0"/><path d="M3.26 15.33A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.67C19.41 13.96 18 12.5 18 8A6 6 0 0 0 6 8c0 4.5-1.41 5.96-2.74 7.33"/>',
    utente: '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',
    passeggero: '<circle cx="12" cy="5" r="2.5"/><path d="M9 21v-6l-1.5-.5V11a3 3 0 0 1 3-3h3a3 3 0 0 1 3 3v3.5L15 15v6"/><path d="M17.5 13h2.5v7h-2.5"/>',
    tesserino: '<rect width="18" height="14" x="3" y="5" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M15 10h3M15 14h3M6 16.5c.6-1.2 1.7-2 3-2s2.4.8 3 2"/>',
    spunta: '<path class="spunta" d="M5 12.5l4.5 4.5L19 7.5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    attenzione: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    orologio: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    avanti: '<path d="m9 18 6-6-6-6"/>',
    indietro: '<path d="m15 18-6-6 6-6"/>',
    invia: '<path d="M14.54 21.69a.5.5 0 0 0 .93-.03l6.5-19a.5.5 0 0 0-.63-.63l-19 6.5a.5.5 0 0 0-.03.93l7.93 3.18a2 2 0 0 1 1.11 1.11z"/><path d="m21.85 2.15-10.94 10.94"/>',
    esci: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
    aiuto: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01"/>',
    home: '<rect width="18" height="18" x="3" y="3" rx="4"/><path d="M8 12h8M12 8v8"/>',
    percorso: '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
    messaggio: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    cestino: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    regia: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M2 14h4M10 8h4M18 16h4"/>',
    calendario: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    posto: '<path d="M7 18v-6a5 5 0 0 1 10 0v6"/><path d="M5 18h14v3H5z"/><path d="M12 3v2"/>',
    biglietto: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2M13 17v2M13 11v2"/>',
    documento: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4M10 13h4M10 17h4"/>',
    lingua: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    assistenza: '<circle cx="14" cy="4" r="2"/><path d="M14 7v6h-4"/><path d="M14 13h4l2 6"/><path d="M10.5 9.5A5.5 5.5 0 1 0 16 18"/>',
    stella: '<path d="M11.5 2.8a.6.6 0 0 1 1 0l2.6 5.3 5.8.8a.6.6 0 0 1 .3 1l-4.2 4.1 1 5.8a.6.6 0 0 1-.9.6L12 17.7l-5.2 2.7a.6.6 0 0 1-.9-.6l1-5.8-4.2-4.1a.6.6 0 0 1 .3-1l5.8-.8z"/>',
    telefono: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
    scudo: '<path d="M20 13c0 5-3.5 7.5-7.7 9a1 1 0 0 1-.6 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1.2 1.2 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1z"/>',
    occhio: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    luna: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    rimborso: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
    ricevuta: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    cerca: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    casa: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    copia: '<rect width="13" height="13" x="9" y="9" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    regole: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/><path d="M8 7h8M8 11h6"/>',
    partenza: '<circle cx="12" cy="12" r="10"/><path d="M9 15l6-6M10 9h5v5"/>',
    arrivo: '<circle cx="12" cy="12" r="10"/><path d="M9 9l6 6M15 10v5h-5"/>',
    scambia: '<path d="m3 8 4-4 4 4M7 4v16M21 16l-4 4-4-4M17 20V4"/>',
    frecciadx: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    su: '<path d="m18 15-6-6-6 6"/>',
    giu: '<path d="m6 9 6 6 6-6"/>',
    piu: '<path d="M12 5v14M5 12h14"/>',
    esterno: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    posizione: '<path d="M20 10c0 4.99-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 14.99 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
    trenino: '<path d="M3 17V9.5A3.5 3.5 0 0 1 6.5 6H13c3.6 0 6.7 2.4 7.7 5.9l.6 2.2A2.3 2.3 0 0 1 19.1 17Z" fill="currentColor" stroke="none"/><path d="M3 12.5h17.6" stroke="#fff" stroke-width="1.6"/>',
    navigazione: '<path d="M3 11 22 2l-9 19-2-8Z" fill="currentColor"/>',
    fulmine: '<path d="M13 2 4.5 13.5H12L11 22l8.5-11.5H12Z"/>',
    condividi: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/>',
    wifi: '<path d="M12 20h.01M8.5 16.43a5 5 0 0 1 7 0M5 12.86a10 10 0 0 1 5.17-2.69M19 12.86a10 10 0 0 0-2.01-1.52M2 8.82a15 15 0 0 1 4.18-2.65M22 8.82a15 15 0 0 0-11.29-3.76M2 2l20 20"/>',
  };
  const ico = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONE[n] || ''}</svg>`;
  // Caricamento: una persona che rincorre il treno
  const CORSA = `<svg class="persona" viewBox="0 0 26 32" aria-hidden="true">
      <g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="16" cy="5" r="3.2" fill="currentColor" stroke="none"/>
        <path d="M15 10 11.5 18"/>
        <path class="braccio-a" d="M14.5 11.5 19 15"/>
        <path class="braccio-b" d="M14.5 11.5 9.5 14"/>
        <path class="gamba-a" d="M11.5 18 15.5 23.5 14.5 29.5"/>
        <path class="gamba-b" d="M11.5 18 7.5 23 3.5 25.5"/>
      </g>
    </svg>
    <svg class="treno-c" viewBox="0 0 132 22" aria-hidden="true">
      <path d="M2 3h38v14H2a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" fill="#1A4FA3"/>
      <path d="M43 3h38v14H43z" fill="#1A4FA3"/>
      <path d="M84 3h30c8 0 14 6 16 12v1a1 1 0 0 1-1 1H84z" fill="#1A4FA3"/>
      <g fill="#fff"><rect x="5" y="6" width="7" height="4" rx="1"/><rect x="15" y="6" width="7" height="4" rx="1"/><rect x="25" y="6" width="7" height="4" rx="1"/>
      <rect x="47" y="6" width="7" height="4" rx="1"/><rect x="57" y="6" width="7" height="4" rx="1"/><rect x="67" y="6" width="7" height="4" rx="1"/>
      <rect x="88" y="6" width="7" height="4" rx="1"/><rect x="98" y="6" width="7" height="4" rx="1"/><path d="M110 6h4c4 0 8 2 10 5h-14z"/></g>
      <rect x="1" y="12" width="128" height="1.6" fill="#2E8BD6"/>
      <g fill="#1C2430"><circle cx="9" cy="19" r="2.4"/><circle cx="33" cy="19" r="2.4"/><circle cx="50" cy="19" r="2.4"/><circle cx="74" cy="19" r="2.4"/><circle cx="91" cy="19" r="2.4"/><circle cx="118" cy="19" r="2.4"/></g>
    </svg>`;

  // ---------- Memoria del telefono (con riserva se è bloccata) ----------
  const memoria = {};
  function leggi(k) {
    try { return localStorage.getItem(k); } catch (e) { return memoria[k] || null; }
  }
  function scrivi(k, v) {
    memoria[k] = v;
    try { localStorage.setItem(k, v); } catch (e) { /* va bene lo stesso */ }
  }
  const leggiJson = (k, riserva) => { try { const v = JSON.parse(leggi(k) || 'null'); return v == null ? riserva : v; } catch (e) { return riserva; } };
  let vid = leggi('coinc_vid');
  if (!vid) {
    vid = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2)).replace(/[^A-Za-z0-9-]/g, '');
    scrivi('coinc_vid', vid);
  }
  // Codice breve da scrivere nell'SMS: serve a unire SMS e richiesta dall'app
  const codice = vid.replace(/-/g, '').slice(0, 6).toUpperCase();

  // ---------- Stato ----------
  let stato = null;
  let ultimaFirma = '';
  let foglioAperto = false;
  let guidaAttiva = false;
  let inVolo = false;
  let segnaVistaInCorso = false;
  let senzaRete = false;
  let paginaCorrente = '';
  let animaPagina = true;
  const bloccato = () => foglioAperto || guidaAttiva;

  // ---------- Utilità ----------
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function piuMinuti(hhmm, min) {
    const [h, m] = hhmm.split(':').map(Number);
    const t = h * 60 + m + min;
    return `${Math.floor(t / 60) % 24}.${String(t % 60).padStart(2, '0')}`;
  }
  const ora = (hhmm) => hhmm.replace(/^0/, '').replace(':', '.');
  const orario = (iso) => new Date(iso).toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' }).replace(':', '.');
  function colore(m) { return m >= 3 ? 'verde' : m >= 0 ? 'giallo' : 'rosso'; }
  function mostraErrore(t) {
    if (!t) { erroreEl.hidden = true; return; }
    erroreEl.textContent = t;
    erroreEl.hidden = false;
  }

  async function chiama(azione, corpo) {
    const opz = corpo
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) }
      : {};
    const url = `${API}?azione=${azione}${corpo ? '' : `&vid=${encodeURIComponent(vid)}`}`;
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 8000) : null;
    let r;
    try {
      r = await fetch(url, ctrl ? { ...opz, signal: ctrl.signal } : opz);
    } catch (e) {
      const err = new Error('nessuna rete');
      err.rete = true;
      throw err;
    } finally {
      if (timer) clearTimeout(timer);
    }
    let j = {};
    try { j = await r.json(); } catch (e) { /* risposta vuota */ }
    if (!r.ok || !j.ok) throw new Error(j.errore || `Errore ${r.status}`);
    return j;
  }

  // ---------- Notifiche in app (toast animati) ----------
  const ICONA_TIPO = { ok: 'spunta', info: 'campana', attenzione: 'attenzione', errore: 'x' };
  function toast(tipo, titolo, testo, durata) {
    const zona = $('toast-zona');
    while (zona.children.length >= 3) zona.firstChild.remove();
    const t = document.createElement('div');
    t.className = `toast ${tipo}`;
    t.innerHTML = `<span class="icona-t">${ico(ICONA_TIPO[tipo] || 'info')}</span>
      <div><b>${esc(titolo)}</b>${testo ? `<span>${esc(testo)}</span>` : ''}</div>
      <button class="chiudi-t" aria-label="Chiudi">${ico('x')}</button>`;
    zona.appendChild(t);
    const p = pref();
    if (p.vibrazione && tipo !== 'info') vibra(tipo === 'ok' ? 12 : [40, 60, 40]);
    if (p.lampo && (tipo === 'attenzione' || tipo === 'errore')) lampeggia();
    // Lettura ad alta voce: aspetta un attimo, così il testo è già nella lingua scelta
    if (p.voce) setTimeout(() => parla(t.innerText.replace(/\s+/g, ' ')), 80);
    let finito = false;
    const via = () => {
      if (finito) return;
      finito = true;
      t.classList.add('via');
      setTimeout(() => t.remove(), 300);
    };
    t.querySelector('.chiudi-t').addEventListener('click', via);
    setTimeout(via, durata || 3600);
  }

  // ---------- Archivio delle notifiche del servizio ----------
  // Ogni avviso (ritardo, risposta del capotreno, nuova richiesta, azioni fatte)
  // resta nella sezione Notifiche. Una lista per ruolo, salvata sul telefono.
  const chiaveNotifiche = () => `coinc_notifiche_${sessione() || 'ospite'}`;
  const leggiNotifiche = () => leggiJson(chiaveNotifiche(), []);
  function salvaNotifiche(l) { scrivi(chiaveNotifiche(), JSON.stringify(l.slice(0, 60))); aggiornaBadge(); }
  function notifica(tipo, titolo, testo, conToast) {
    if (!sessione()) return;
    const l = leggiNotifiche();
    l.unshift({ id: `${Date.now()}${Math.random().toString(16).slice(2, 6)}`, tipo, titolo, testo, il: new Date().toISOString(), letta: paginaCorrente === 'notifiche' });
    salvaNotifiche(l);
    if (conToast !== false) toast(tipo, titolo, testo);
    if (paginaCorrente === 'notifiche') { ultimaFirma = ''; disegna(); }
  }
  const nonLette = () => leggiNotifiche().filter((n) => !n.letta).length;
  function aggiornaBadge() {
    const b = document.querySelector('[data-badge]');
    if (!b) return;
    const n = nonLette();
    b.innerHTML = n ? `<span class="badge">${n > 9 ? '9+' : n}</span>` : '';
  }

  // Confronta lo stato di prima con quello nuovo e crea gli avvisi del servizio
  function confronta(prima, dopo) {
    const s = sessione();
    if (!s || !prima || !prima.viaggio || !dopo || !dopo.viaggio) return;
    const [t1, t2] = D.viaggio.treni;
    const r0 = prima.viaggio.ritardo_min;
    const r1 = dopo.viaggio.ritardo_min;
    if (r0 !== r1) {
      const m = dopo.viaggio.margine_reale;
      if (r1 > 0) {
        const tipo = s === 'viaggiatore' ? (m < 0 ? 'errore' : m < 3 ? 'attenzione' : 'info') : 'info';
        const testo = s === 'viaggiatore'
          ? `Il treno delle ${ora(t1.partenza)} arriva a ${D.viaggio.cambio} alle ${piuMinuti(t1.arrivo, r1)}. Minuti per il cambio: ${Math.max(D.viaggio.cambio_min - r1, 0)}.`
          : `Arrivo previsto a ${D.viaggio.cambio} alle ${piuMinuti(t1.arrivo, r1)}.`;
        notifica(tipo, `Ritardo di ${r1} minuti`, testo);
      } else {
        notifica('ok', 'Treno in orario', `Il treno delle ${ora(t1.partenza)} arriva a ${D.viaggio.cambio} alle ${ora(t1.arrivo)}.`);
      }
    }
    if (s === 'viaggiatore') {
      const a = prima.mia && prima.mia.stato;
      const b = dopo.mia && dopo.mia.stato;
      if (b && a !== b && b !== 'inviata') {
        // Il treno che attende è quello della richiesta (non sempre quello del viaggio di prova)
        const altro = dopo.mia.coincidenza && dopo.mia.coincidenza !== t2.numero ? dopo.mia.coincidenza : null;
        const testi = {
          vista: ['info', 'Richiesta letta dal capotreno', 'Verifica in corso con la stazione sulla possibilità di attesa.'],
          stiamo_chiedendo: ['info', 'Verifica in corso', 'Il capotreno è in contatto con la stazione.'],
          confermata: ['ok', 'Il treno attenderà il passeggero', altro ? `Il treno ${altro} attende il passeggero.` : `Il treno delle ${ora(t2.partenza)} per ${t2.a} attende il passeggero${D.binari_certi ? `, binario ${t2.binario_partenza}` : ''}.`],
          rifiutata: ['errore', 'Il treno non può attendere', 'I treni successivi sono nella pagina del viaggio.'],
          non_serve_piu: ['ok', 'Il treno ha recuperato', 'Arrivo in tempo: nessuna attesa necessaria.'],
          nessuna_risposta: ['attenzione', 'Nessuna risposta', 'La risposta può ancora arrivare. Le alternative sono disponibili nella pagina del viaggio.'],
        }[b];
        if (testi) notifica(testi[0], testi[1], testi[2]);
      }
    }
    if (s === 'capotreno') {
      const vecchie = new Set((prima.richieste || []).map((r) => r.id));
      const lista = (dopo.richieste || []).filter((r) => !vecchie.has(r.id));
      const nuove = lista.length;
      const conAssist = lista.filter(assistenza).length;
      if (nuove) {
        notifica('attenzione', conAssist ? (nuove === 1 ? 'Nuova richiesta con assistenza' : `${nuove} nuove richieste, ${conAssist} con assistenza`) : nuove === 1 ? 'Nuova richiesta' : `${nuove} nuove richieste`,
          `${nuove === 1 ? 'Un passeggero deve' : `${nuove} passeggeri devono`} cambiare a ${D.viaggio.cambio} per il treno delle ${ora(t2.partenza)}.`);
      }
    }
  }

  // ---------- Caricamento tra le pagine (treno animato) ----------
  let timerCaricamento = null;
  let caricamentoVisibile = true;
  function mostraCaricamento(ms, scritta) {
    const c = $('caricamento');
    $('scritta-caricamento').textContent = scritta || 'Un attimo…';
    clearTimeout(timerCaricamento);
    caricamentoVisibile = true;
    c.hidden = false;
    c.classList.remove('via');
    return new Promise((ok) => {
      timerCaricamento = setTimeout(() => { nascondiCaricamento(); ok(); }, ms || 650);
    });
  }
  function nascondiCaricamento() {
    const c = $('caricamento');
    clearTimeout(timerCaricamento);
    c.classList.add('via');
    setTimeout(() => {
      if (c.classList.contains('via')) c.hidden = true;
      caricamentoVisibile = false;
      forseGuida();
    }, 250);
  }

  // ---------- Aggiornamento dal server ----------
  async function aggiorna(forza) {
    if (inVolo) return;
    inVolo = true;
    try {
      const prima = stato;
      const nuovo = await chiama('stato');
      nuovo.salvato_il = new Date().toISOString();
      stato = nuovo;
      scrivi('coinc_stato', JSON.stringify(stato));
      if (prima && prima.salvato_il) confronta(prima, stato);
      if (senzaRete) { senzaRete = false; ultimaFirma = ''; }
      mostraErrore('');
      const firma = JSON.stringify([paginaCorrente, stato.viaggio, stato.richieste, stato.mia, stato.notifiche, stato.sms_numero, leggi('coinc_coda'), leggi('coinc_prove')]);
      if (forza || firma !== ultimaFirma) {
        ultimaFirma = firma;
        if (disegna() === false) ultimaFirma = '';
      }
      if (paginaCorrente === 'bordo') segnaVista();
      if (paginaCorrente === 'viaggio' && viaggioAperto() && !viaggioAperto().soluzione) controllaProva();
    } catch (e) {
      if (e.rete) {
        if (!senzaRete) { senzaRete = true; ultimaFirma = ''; disegna(); }
        mostraErrore('');
      } else {
        mostraErrore(`Connessione non riuscita: ${e.message}. Riprovo da solo.`);
      }
      if (!stato) { stato = statoDiRiserva(); disegna(); }
    } finally {
      inVolo = false;
    }
    if (!senzaRete) inviaCoda();
  }

  // ---------- Senza rete ----------
  // L'ultimo stato ricevuto resta salvato sul telefono; se non c'è, si parte dai dati del viaggio.
  function statoDiRiserva() {
    const s = leggiJson('coinc_stato', null);
    if (s && s.viaggio) return s;
    const attr = 4;
    return {
      viaggio: { ritardo_min: 0, minuti_attraversamento: attr, minuti_timeout: 3, cambio_min: D.viaggio.cambio_min, margine_reale: D.viaggio.cambio_min - attr },
      richieste: [], mia: null, notifiche: { pronte: false, chiave: null }, salvato_il: null,
    };
  }

  const leggiCoda = () => leggiJson('coinc_coda', null);
  function scriviCoda(v) { scrivi('coinc_coda', v ? JSON.stringify(v) : ''); }

  // Manda la richiesta rimasta in coda appena torna il segnale
  let codaInVolo = false;
  async function inviaCoda() {
    const coda = leggiCoda();
    if (!coda || codaInVolo) return;
    codaInVolo = true;
    try {
      await chiama('richiesta', { vid, fonte: coda.sms ? 'sms' : 'app', treno: coda.treno, coincidenza: coda.coincidenza, assistenza: coda.assistenza === true, lingua: coda.lingua || window.LINGUA.attuale });
      scriviCoda(null);
      notifica('ok', 'Messaggio inviato', 'Connessione ripristinata: richiesta ricevuta dal capotreno.');
      ultimaFirma = '';
      codaInVolo = false;
      aggiorna(true);
      return;
    } catch (e) {
      if (!e.rete) { scriviCoda(null); mostraErrore(`Richiesta non inviata: ${e.message}`); }
    }
    codaInVolo = false;
  }

  function bannerRete() {
    if (!senzaRete) return '';
    const quando = stato && stato.salvato_il ? ` Ultimo aggiornamento alle ${orario(stato.salvato_il)}.` : '';
    return `<div class="esito giallo" style="margin:0 0 14px">${ico('wifi')}<div><b>Senza rete.</b> Orari e treni alternativi funzionano lo stesso; il ritardo potrebbe non essere aggiornato.${quando}</div></div>`;
  }

  // ---------- Fogli dal basso ----------
  function apriFoglio(html) {
    foglioAperto = true;
    const f = document.createElement('div');
    f.className = 'foglio';
    f.innerHTML = `<div class="card" role="dialog" aria-modal="true"><div class="maniglia"></div>${html}</div>`;
    document.body.appendChild(f);
    let chiuso = false;
    const chiudi = (ridisegna) => {
      if (chiuso) return;
      chiuso = true;
      alNuovoVivo = null;
      f.classList.add('chiude');
      setTimeout(() => {
        f.remove();
        foglioAperto = false;
        if (ridisegna !== false) { ultimaFirma = ''; disegna(); aggiorna(true); }
      }, 200);
    };
    f.addEventListener('click', (e) => { if (e.target === f) chiudi(); });
    return { f, chiudi };
  }

  function chiediConferma({ icona, titolo, testo, si, classeSi }) {
    return new Promise((ok) => {
      const { f, chiudi } = apriFoglio(`
        <div class="icona-foglio ${classeSi === 'btn-distruttivo' ? 'rossa' : ''}">${ico(icona)}</div>
        <h2>${esc(titolo)}</h2>
        <p class="muto">${esc(testo)}</p>
        <button class="btn ${classeSi}" data-si>${esc(si)}</button>
        <button class="btn btn-terziario" data-no>Annulla</button>`);
      f.querySelector('[data-si]').addEventListener('click', () => { chiudi(false); ok(true); });
      f.querySelector('[data-no]').addEventListener('click', () => { chiudi(false); ok(false); });
      f.addEventListener('click', (e) => { if (e.target === f) ok(false); });
    });
  }

  // ---------- SMS senza internet ----------
  function smsHtml() {
    if (!senzaRete || paginaCorrente !== 'viaggio') return '';
    return `<div class="card tinta">
        <h2>Senza connessione: invio tramite SMS</h2>
        <p class="muto">Si apre l\'app Messaggi con il testo già compilato; vanno indicati solo i due numeri di treno. Il messaggio arriva al gruppo DE CIA, che lo inoltra al capotreno.</p>
        <button class="btn btn-primario" id="apri-sms">${ico('messaggio')}Prepara l'SMS</button>
      </div>`;
  }

  function linkSms(numero, testo) {
    // iPhone vuole "&body=", Android "?body="
    return `sms:${numero}${eIOS() ? '&' : '?'}body=${encodeURIComponent(testo)}`;
  }

  function apriSms() {
    const S = D.sms;
    const numero = stato && stato.sms_numero;
    const coda = leggiCoda() || {};
    const { f, chiudi } = apriFoglio(`
        <div class="icona-foglio">${ico('messaggio')}</div>
        <h2>SMS per la coincidenza</h2>
        <div class="campo"><label for="sms-treno">Numero del treno in corso</label>
          <input type="text" id="sms-treno" inputmode="numeric" maxlength="6" value="${esc(coda.treno || S.treno_proposto)}"></div>
        <div class="campo"><label for="sms-coinc">Numero del treno da prendere</label>
          <input type="text" id="sms-coinc" inputmode="numeric" maxlength="6" value="${esc(coda.coincidenza || S.coincidenza_proposta)}">
          <p class="aiuto">Il numero del treno è sul biglietto e sui tabelloni.</p></div>
        <p class="piccolo" id="sms-anteprima" translate="no" style="padding:10px 12px;border-radius:12px;background:var(--sfondo);color:var(--testo-2)"></p>
        ${numero
          ? `<a class="btn btn-primario" id="sms-vai">${ico('invia')}Apri Messaggi</a>`
          : '<div class="esito giallo" style="margin:0 0 10px">Il numero a cui mandare l\'SMS non è ancora stato impostato dal gruppo DE CIA.</div>'}
        <button class="btn btn-terziario" id="sms-chiudi">Chiudi</button>`);
    const tr = f.querySelector('#sms-treno');
    const co = f.querySelector('#sms-coinc');
    const vaiSms = f.querySelector('#sms-vai');
    const pulisci = (x) => x.value.replace(/[^0-9]/g, '').slice(0, 6);
    const prepara = () => {
      // L'SMS parte nella lingua di chi scrive; il capotreno potrà toccare "Traduci"
      const testo = (S[`testo_${window.LINGUA.attuale}`] || S.testo)(pulisci(tr) || '…', pulisci(co) || '…', codice);
      f.querySelector('#sms-anteprima').textContent = testo;
      if (vaiSms) vaiSms.href = linkSms(numero, testo);
    };
    tr.addEventListener('input', prepara);
    co.addEventListener('input', prepara);
    prepara();
    f.querySelector('#sms-chiudi').addEventListener('click', () => chiudi());
    if (vaiSms) vaiSms.addEventListener('click', (e) => {
      if (!pulisci(tr) || !pulisci(co)) { e.preventDefault(); toast('errore', 'Mancano i numeri', 'Inserire i due numeri di treno.'); return; }
      // La stessa richiesta resta anche in coda: quando torna internet entra nell'app
      // (se la Regia l'ha già inserita con il codice, non si crea un doppione).
      scriviCoda({ il: new Date().toISOString(), sms: true, treno: pulisci(tr), coincidenza: pulisci(co), assistenza: pref().assistenza, lingua: window.LINGUA.attuale });
      notifica('info', 'SMS preparato', 'Al ritorno della connessione la richiesta sarà visibile anche nell\'app.', false);
      setTimeout(() => chiudi(), 500);
    });
  }

  // ---------- Pagine e navigazione ----------
  const PAGINE_STAZIONI = Object.keys(D.stazioni || {}).map((k) => `stazione-${k}`);
  const PAGINE = ['benvenuto', 'accesso-viaggiatore', 'accesso-capotreno', 'home', 'soluzioni', 'soluzione', 'viaggi', 'viaggio', 'rimborso', 'treno', 'bordo',
    'notifiche', 'account', 'regole', 'faq', 'assistenza', 'reclami', 'opinione', 'info', 'privacy', 'accessibilita', 'regia', ...PAGINE_STAZIONI];
  const SCHEDE_FUORI = ['benvenuto', 'accesso-viaggiatore', 'accesso-capotreno', 'regia'];
  const CON_SCHEDE = PAGINE.filter((p) => !SCHEDE_FUORI.includes(p));
  const SOLO_VIAGGIATORE = ['home', 'soluzioni', 'soluzione', 'viaggi', 'viaggio', 'rimborso'];
  const SOLO_CAPOTRENO = ['treno', 'bordo'];
  const SOTTO_ACCOUNT = ['regole', 'faq', 'assistenza', 'reclami', 'opinione', 'info', 'privacy', 'accessibilita'];
  const sessione = () => leggi('coinc_sessione') || '';
  const casa = () => (sessione() === 'viaggiatore' ? 'home' : sessione() === 'capotreno' ? 'treno' : 'benvenuto');
  function rottaValida(h) {
    const s = sessione();
    if (h === 'profilo') h = 'account'; // vecchi nomi
    if (h === 'capotreno') h = 'bordo';
    if (!PAGINE.includes(h)) return casa();
    if (h === 'regia') return h;
    if (['benvenuto', 'accesso-viaggiatore', 'accesso-capotreno'].includes(h)) return s ? casa() : h;
    if (!s) return 'benvenuto';
    if (SOLO_VIAGGIATORE.includes(h) && s !== 'viaggiatore') return casa();
    if (SOLO_CAPOTRENO.includes(h) && s !== 'capotreno') return casa();
    if (h === 'viaggio' && !viaggioAperto()) return 'viaggi';
    if (h === 'rimborso' && !contestoRimborso()) return 'viaggi';
    if (h === 'soluzione') {
      // Un viaggio già concluso non si riapre: interessano solo quelli che ci saranno
      const x = leggiJson('coinc_soluzione', null);
      if (!x || statoViaggio(x.data, x.soluzione.partenza, x.soluzione.arrivo, ritardoArrivo(x.soluzione, x.data))[0] === 'arrivato') return 'home';
    }
    return h;
  }
  // Profondità delle pagine: serve a far scorrere la pagina nel verso giusto (come nelle app)
  const PROFONDITA = { 'accesso-viaggiatore': 1, 'accesso-capotreno': 1, viaggio: 1, notifiche: 1, regole: 1, faq: 1, assistenza: 1, reclami: 1, opinione: 1, info: 1, privacy: 1, accessibilita: 1, rimborso: 2, regia: 1, soluzioni: 1, soluzione: 2,
    ...Object.fromEntries(PAGINE_STAZIONI.map((p) => [p, 3])) };
  const profondita = (p) => PROFONDITA[p] || 0;
  let verso = '';
  function vai(r) {
    if (location.hash !== `#${r}`) location.hash = r;
    else { ultimaFirma = ''; disegna(); }
  }
  window.addEventListener('hashchange', () => {
    const r = rottaValida(location.hash.slice(1));
    if (`#${r}` !== location.hash) history.replaceState(null, '', `#${r}`);
    if ($('nuvola')) chiudiNuvola();
    if (r === paginaCorrente) return;
    const prima = paginaCorrente;
    paginaCorrente = r;
    animaPagina = true;
    verso = profondita(r) > profondita(prima) ? 'avanti' : profondita(r) < profondita(prima) ? 'indietro-p' : 'scheda';
    if (navigator.vibrate && verso === 'scheda' && pref().vibrazione) vibra(4);
    window.scrollTo(0, 0);
    // L'animazione di caricamento compare quando si apre un viaggio o quando si entra
    // o si esce dall'app; le altre pagine scorrono come in un'app, senza attese
    if (r === 'viaggio' || (SCHEDE_FUORI.includes(prima) !== SCHEDE_FUORI.includes(r) && r !== 'regia' && prima !== 'regia')) mostraCaricamento(r === 'viaggio' ? 900 : 650, testoCaricamento(r));
    ultimaFirma = '';
    disegna(true);
    aggiorna(true);
  });
  function testoCaricamento(r) {
    return { viaggio: 'Caricamento del viaggio…', treno: 'Caricamento del treno…', bordo: 'Caricamento del treno…', regia: 'Apro la regia…' }[r] || 'Un attimo…';
  }

  function cornice() {
    const s = sessione();
    const conSchede = CON_SCHEDE.includes(paginaCorrente);
    $('barra').hidden = paginaCorrente === 'benvenuto';
    // In alto a destra: la campanella delle notifiche (o "Regia" nella pagina della regia)
    const destra = $('barra-destra');
    if (paginaCorrente === 'regia' || !s) destra.innerHTML = paginaCorrente === 'regia' ? `<span class="chip">${ico('regia')}Regia</span>` : '';
    else destra.innerHTML = `<a class="campanella ${paginaCorrente === 'notifiche' ? 'attiva' : ''}" href="#notifiche" aria-label="Notifiche" data-tour="campanella">${ico('campana')}<span data-badge></span></a>`;
    const nav = $('schede');
    nav.hidden = !conSchede;
    document.body.classList.toggle('con-tab', conSchede);
    if (conSchede) {
      const schede = s === 'capotreno'
        ? [{ id: 'treno', nome: 'Il mio treno', icona: 'treno' }, { id: 'bordo', nome: 'A bordo', icona: 'passeggero' }, { id: 'account', nome: 'Profilo', icona: 'utente' }]
        : [{ id: 'home', nome: 'Home', icona: 'casa' }, { id: 'viaggi', nome: 'I miei viaggi', icona: 'biglietto' }, { id: 'account', nome: 'Account', icona: 'utente' }];
      const attiva = ['viaggio', 'rimborso'].includes(paginaCorrente) ? 'viaggi' : SOTTO_ACCOUNT.includes(paginaCorrente) ? 'account'
        : ['soluzioni', 'soluzione'].includes(paginaCorrente) ? 'home'
          : PAGINE_STAZIONI.includes(paginaCorrente) ? (s === 'capotreno' ? 'treno' : 'home') : paginaCorrente;
      nav.innerHTML = `<div class="dentro">${schede.map((t) => `<a class="tab ${t.id === attiva ? 'attiva' : ''}" href="#${t.id}" data-tour="tab-${t.id}" ${t.id === attiva ? 'aria-current="page"' : ''}>${ico(t.icona)}<span>${t.nome}</span>${t.id === 'bordo' ? '<span data-badge-bordo></span>' : ''}</a>`).join('')}</div>`;
      const tb = nav.querySelector('[data-tour="tab-bordo"]');
      if (tb) tb.addEventListener('click', () => { filtroBordo = 'tutte'; });
    }
    aggiornaBadge();
  }

  function mostra(html) {
    schermo.innerHTML = `<div class="${animaPagina ? `pagina ${verso}` : ''}">${html}</div>`;
    animaPagina = false;
    barraDellaPagina();
  }

  // Barra in alto: a sinistra il punto di domanda, o "indietro" nelle pagine interne;
  // al centro il titolo della pagina, che compare quando si scorre
  function barraDellaPagina() {
    const torna = schermo.querySelector('[data-torna]');
    const bi = $('tasto-indietro');
    if (torna) {
      bi.hidden = false;
      bi.innerHTML = `${ico('indietro')}<span>${esc(torna.textContent.trim())}</span>`;
      $('tasto-aiuto').hidden = true;
    } else {
      bi.hidden = true;
      $('tasto-aiuto').hidden = !sessione() || paginaCorrente === 'regia';
    }
    const t = schermo.querySelector('h1, .saluto');
    const tt = t && t.dataset.titolo;
    $('titolo-barra').textContent = tt || (t ? t.textContent.trim() : '');
    if (tt) $('titolo-barra').setAttribute('translate', 'no'); else $('titolo-barra').removeAttribute('translate');
  }

  function disegna(nuovaPagina) {
    if (bloccato()) return false;
    // Non ridisegnare mentre si scrive in un campo
    if (!nuovaPagina && document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return false;
    cornice();
    const r = paginaCorrente;
    if (r === 'benvenuto') return paginaBenvenuto();
    if (r === 'accesso-viaggiatore') return paginaAccessoViaggiatore();
    if (r === 'accesso-capotreno') return paginaAccessoCapotreno();
    if (r === 'account') return paginaAccount();
    if (r === 'regole') return paginaRegole();
    if (r === 'faq') return paginaFaq();
    if (r === 'assistenza') return paginaAssistenza();
    if (r === 'reclami') return paginaModulo('reclami');
    if (r === 'opinione') return paginaModulo('opinione');
    if (r === 'info') return paginaInfo();
    if (r === 'privacy') return paginaPrivacy();
    if (r === 'accessibilita') return paginaAccessibilita();
    if (r === 'treno') { paginaTreno(); return forseGuida(); }
    if (r === 'notifiche') return paginaNotifiche();
    if (r === 'viaggi') { paginaViaggi(); return forseGuida(); }
    if (r === 'home') { paginaHome(); return forseGuida(); }
    if (r === 'soluzioni') return paginaSoluzioni();
    if (r === 'soluzione') return paginaSoluzione();
    if (PAGINE_STAZIONI.includes(r)) return paginaStazione(r.slice('stazione-'.length));
    if (r === 'viaggio' && viaggioAperto() && viaggioAperto().soluzione) return paginaSoluzione();
    if (!stato) { schermo.innerHTML = ''; return; }
    if (r === 'viaggio') paginaDettaglio();
    if (r === 'rimborso') paginaRimborso();
    if (r === 'bordo') paginaBordo();
    if (r === 'regia') paginaRegia();
    forseGuida();
  }

  // ---------- 1. Profilo di accesso ----------
  function paginaBenvenuto() {
    const L = window.LINGUA.attuale;
    mostra(`
      <div class="lingua-chip"><button type="button" id="lingua-b" aria-label="Lingua / Language">${ico('lingua')}<span translate="no">${esc(window.LINGUA.nomi[L])}</span></button></div>
      <div class="eroe">
        <div class="icona-eroe">${ico('percorso')}</div>
        <h1>Assistenza alle coincidenze</h1>
        <p class="muto">In caso di ritardo il capotreno può essere avvisato con un tocco; la risposta è visibile in tempo reale.</p>
      </div>
      <p class="sottotitolo" style="margin:18px 0 0">Profilo di accesso</p>
      <div class="ruoli">
        <button class="ruolo" data-ruolo="viaggiatore">
          <span class="icona-ruolo">${ico('passeggero')}</span>
          <span class="testi"><b>Passeggero</b><span>Margine del cambio e avviso al capotreno</span></span>
          <span class="freccia">${ico('avanti')}</span>
        </button>
        <button class="ruolo" data-ruolo="capotreno">
          <span class="icona-ruolo">${ico('tesserino')}</span>
          <span class="testi"><b>Capotreno</b><span>Passeggeri in coincidenza e risposte</span></span>
          <span class="freccia">${ico('avanti')}</span>
        </button>
      </div>
      <a class="btn btn-terziario" href="#regia">${ico('regia')}Area del gruppo DE CIA (regia)</a>
      <p class="piccolo" style="text-align:center">Prototipo DE CIA sul viaggio di prova ${esc(D.viaggio.titolo)}.</p>`);
    schermo.querySelectorAll('[data-ruolo]').forEach((b) =>
      b.addEventListener('click', () => vai(`accesso-${b.dataset.ruolo}`))
    );
    $('lingua-b').addEventListener('click', sceltaLingua);
  }

  // ---------- 2. Accesso ----------
  // Prototipo: niente server di password. L'account del passeggero resta sul telefono
  // (la password non viene salvata: solo un'impronta per riconoscerla).
  async function impronta(t) {
    try {
      const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
      return Array.from(new Uint8Array(h)).map((b) => b.toString(16).padStart(2, '0')).join('');
    } catch (e) {
      let h = 0;
      for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0;
      return `x${h}`;
    }
  }
  const emailValida = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);

  function barraIndietro() {
    return `<button class="indietro" data-indietro data-torna>${ico('indietro')}Indietro</button>`;
  }
  function collegaIndietro() {
    const b = schermo.querySelector('[data-indietro]');
    if (b) b.addEventListener('click', () => vai('benvenuto'));
  }
  function erroreCampo(input, testo) {
    const box = input.closest('.campo');
    let p = box.querySelector('.errore-campo');
    if (!testo) { input.removeAttribute('aria-invalid'); if (p) p.remove(); return true; }
    input.setAttribute('aria-invalid', 'true');
    if (!p) { p = document.createElement('p'); p.className = 'errore-campo'; box.appendChild(p); }
    p.textContent = testo;
    return false;
  }
  function campoPassword(id, auto) {
    return `<div class="con-bottone"><input type="password" id="${id}" autocomplete="${auto}" minlength="8" required><button type="button" data-mostra="${id}">Mostra</button></div>`;
  }
  function collegaMostra() {
    schermo.querySelectorAll('[data-mostra]').forEach((b) => b.addEventListener('click', () => {
      const i = $(b.dataset.mostra);
      const vis = i.type === 'password';
      i.type = vis ? 'text' : 'password';
      b.textContent = vis ? 'Nascondi' : 'Mostra';
    }));
  }
  const notaPrototipo = (t) => `<div class="nota-prototipo">${ico('info')}<span>${t}</span></div>`;

  let modoAccesso = 'crea';
  function paginaAccessoViaggiatore() {
    const crea = modoAccesso === 'crea';
    const account = leggiJson('coinc_account', null);
    mostra(`
      ${barraIndietro()}
      <h1>${crea ? 'Creazione dell\'account' : 'Accesso'}</h1>
      <p class="muto">${crea ? 'L\'account consente di seguire le richieste e ricevere gli avvisi sul viaggio.' : 'Accesso con email e password dell\'account.'}</p>
      <div class="segmenti" role="group" aria-label="Tipo di accesso">
        <button type="button" data-modo="crea" aria-pressed="${crea}">Nuovo account</button>
        <button type="button" data-modo="accedi" aria-pressed="${!crea}">Account esistente</button>
      </div>
      <form id="modulo" novalidate>
        ${crea ? `<div class="campo"><label for="nome">Nome</label><input type="text" id="nome" autocomplete="given-name" maxlength="40" required></div>` : ''}
        <div class="campo"><label for="email">Email</label><input type="email" id="email" autocomplete="email" inputmode="email" autocapitalize="off" value="${!crea && account ? esc(account.email) : ''}" required></div>
        <div class="campo"><label for="password">Password</label>${campoPassword('password', crea ? 'new-password' : 'current-password')}
          ${crea ? '<p class="aiuto">Almeno 8 caratteri.</p>' : ''}</div>
        <button class="btn btn-primario" type="submit" style="margin-top:6px">${crea ? 'Crea account' : 'Accedi'}</button>
      </form>
      ${notaPrototipo('Prototipo: l\'account resta solo su questo telefono e non viene inviato ad alcun server. È possibile usare dati di prova.')}`);
    collegaIndietro();
    collegaMostra();
    schermo.querySelectorAll('[data-modo]').forEach((b) => b.addEventListener('click', () => {
      if (modoAccesso === b.dataset.modo) return;
      modoAccesso = b.dataset.modo;
      disegna(true);
    }));
    $('modulo').addEventListener('submit', async (e) => {
      e.preventDefault();
      const nomeEl = $('nome');
      const emailEl = $('email');
      const pwEl = $('password');
      const email = emailEl.value.trim().toLowerCase();
      const pw = pwEl.value;
      let ok = true;
      if (nomeEl) ok = erroreCampo(nomeEl, nomeEl.value.trim().length < 2 ? 'Inserire il nome.' : '') && ok;
      ok = erroreCampo(emailEl, emailValida(email) ? '' : 'Indirizzo email incompleto.') && ok;
      ok = erroreCampo(pwEl, pw.length >= 8 ? '' : 'La password deve avere almeno 8 caratteri.') && ok;
      if (!ok) return;
      const imp = await impronta(`${email}|${pw}`);
      if (crea) {
        const nome = nomeEl.value.trim();
        document.activeElement.blur();
        await mostraCaricamento(900, 'Creazione dell\'account…');
        scrivi('coinc_account', JSON.stringify({ nome, email, impronta: imp, creato_il: new Date().toISOString() }));
        entra('viaggiatore');
        notifica('ok', 'Account creato', 'Per iniziare, cercare il treno nella Home.');
      } else {
        if (!account || account.email !== email) {
          erroreCampo(emailEl, 'Nessun account con questa email su questo telefono. Selezionare "Nuovo account".');
          return;
        }
        if (account.impronta !== imp) { erroreCampo(pwEl, 'Password non corretta.'); return; }
        document.activeElement.blur();
        await mostraCaricamento(800, 'Accesso in corso…');
        entra('viaggiatore');
        notifica('ok', 'Accesso eseguito', `Accesso effettuato come ${account.nome}.`);
      }
    });
  }

  // Capotreno: matricola oppure CID (codice identificativo dipendente).
  // Formati usati nel prototipo, DA VERIFICARE con un capotreno vero:
  // matricola = da 5 a 8 cifre; CID = da 6 a 12 lettere o cifre.
  let modoCapotreno = 'matricola';
  function paginaAccessoCapotreno() {
    const mat = modoCapotreno === 'matricola';
    mostra(`
      ${barraIndietro()}
      <h1>Accesso capotreno</h1>
      <p class="muto">Accesso con codice aziendale per visualizzare i passeggeri in coincidenza.</p>
      <div class="segmenti" role="group" aria-label="Codice da usare">
        <button type="button" data-modo="matricola" aria-pressed="${mat}">Matricola</button>
        <button type="button" data-modo="cid" aria-pressed="${!mat}">CID</button>
      </div>
      <form id="modulo" novalidate>
        <div class="campo">
          <label for="codice">${mat ? 'Numero di matricola' : 'CID, codice identificativo dipendente'}</label>
          <input type="text" id="codice" ${mat ? 'inputmode="numeric" maxlength="8"' : 'autocapitalize="characters" maxlength="12"'} autocomplete="off" spellcheck="false" required>
          <p class="aiuto">Riportato sul tesserino aziendale.</p>
        </div>
        <button class="btn btn-primario" type="submit" style="margin-top:6px">Entra</button>
      </form>
      ${notaPrototipo('Prototipo: il codice non viene controllato con Trenitalia. Qualsiasi codice nel formato giusto funziona.')}`);
    collegaIndietro();
    schermo.querySelectorAll('[data-modo]').forEach((b) => b.addEventListener('click', () => {
      if (modoCapotreno === b.dataset.modo) return;
      modoCapotreno = b.dataset.modo;
      disegna(true);
    }));
    $('modulo').addEventListener('submit', async (e) => {
      e.preventDefault();
      const el = $('codice');
      const v = el.value.trim().toUpperCase().replace(/\s/g, '');
      const giusto = mat ? /^\d{5,8}$/.test(v) : /^[A-Z0-9]{6,12}$/.test(v);
      if (!erroreCampo(el, giusto ? '' : mat ? 'La matricola è fatta solo di numeri (da 5 a 8).' : 'Il CID è fatto di lettere e numeri (da 6 a 12).')) return;
      document.activeElement.blur();
      await mostraCaricamento(900, 'Controllo il codice…');
      scrivi('coinc_capotreno', JSON.stringify({ tipo: modoCapotreno, codice: v, il: new Date().toISOString() }));
      entra('capotreno');
      notifica('ok', 'Accesso eseguito', 'Buon servizio!');
    });
  }

  function entra(ruolo) {
    scrivi('coinc_sessione', ruolo);
    // Il capotreno, appena entra, deve dire su che treno è: non lo sappiamo in anticipo
    if (ruolo === 'capotreno') scrivi('coinc_treno_ct', '');
    scrivi('coinc_ruolo', ruolo);
    aggiornaIscrizione(ruolo);
    const r = casa();
    paginaCorrente = r;
    animaPagina = true;
    history.replaceState(null, '', `#${r}`);
    window.scrollTo(0, 0);
    ultimaFirma = '';
    disegna(true);
    aggiorna(true);
  }

  async function esci() {
    const si = await chiediConferma({ icona: 'esci', titolo: 'Uscire dall\'account?', testo: 'Per rientrare saranno necessari i dati di accesso.', si: 'Esci', classeSi: 'btn-distruttivo' });
    if (!si) return;
    const s = sessione();
    scrivi(chiaveNotifiche(), '[]');
    if (s === 'capotreno') { scrivi('coinc_capotreno', ''); scrivi('coinc_treno_ct', ''); }
    scrivi('coinc_sessione', '');
    modoAccesso = 'accedi';
    vai('benvenuto');
    toast('info', 'Uscita effettuata', 'A presto!');
  }

  // ---------- 3a. Viaggiatore: i viaggi salvati ----------
  // Nel prototipo esiste un solo viaggio vero (Bevilacqua → Monselice → Ferrara).
  // Si trova cercando il numero di uno dei due treni, oppure un codice di biglietto
  // (finto: qualsiasi codice di 8-14 lettere o cifre porta al viaggio di prova).
  const ID_VIAGGIO = 'bevilacqua-ferrara';
  const leggiViaggi = () => leggiJson('coinc_viaggi', []) || [];
  const salvaViaggi = (l) => scrivi('coinc_viaggi', JSON.stringify(l));
  function viaggioAperto() {
    const l = leggiViaggi();
    return l.find((v) => v.id === leggi('coinc_viaggio_aperto')) || l[0] || null;
  }
  const oggiTesto = () => new Date().toLocaleDateString(LOC, { day: 'numeric', month: 'long', year: 'numeric' });

  // Scheda di un viaggio salvato: intestazione colorata con lo stato (sempre aggiornato),
  // treni, partenza con ritardo, durata, arrivo con ritardo (come nel caso studio)
  function solDelViaggio(v) {
    if (v.soluzione) return { s: v.soluzione, data: v.data };
    // il viaggio di prova di oggi (16955 + 3963)
    const tratti = D.viaggio.treni.map((t) => ({ categoria: t.numero.length > 4 ? 'REG' : 'RV', numero: t.numero, da: t.da, a: t.a, partenza: minuti(t.partenza), arrivo: minuti(t.arrivo) }));
    const p = tratti[0].partenza; const a = tratti[tratti.length - 1].arrivo;
    return { s: { tratti, cambi: [{ stazione: D.viaggio.cambio }], partenza: p, arrivo: a, durata: a - p }, data: isoOggi(), prova: true };
  }
  function statoViaggio(data, partenza, arrivoOrario, ritardo) {
    const arrivo = arrivoOrario + Math.max(0, ritardo || 0);
    const oggi = isoOggi();
    if (data < oggi) return ['arrivato', 'Arrivato'];
    if (data > oggi) return ['attesa', 'In programma'];
    const ora = oraRoma();
    if (ora < partenza - 60) return ['attesa', 'In programma'];
    if (ora < partenza) return ['partenza', partenza - ora <= 1 ? 'In partenza' : `Parte tra ${partenza - ora} min`];
    if (ora < arrivo) return ['viaggio', 'In viaggio'];
    // In ritardo: il viaggio resta in corso finché il treno non arriva davvero
    return ['arrivato', 'Arrivato'];
  }
  // Il viaggio di prova (16955 → 3963) si usa nei test a ogni ora con la Regia: è sempre "in corso"
  const statoDi = (v) => { const x = solDelViaggio(v); return x.prova ? ['viaggio', 'In viaggio'] : statoViaggio(x.data, x.s.partenza, x.s.arrivo, ritardoArrivo(x.s, x.data)); };
  const viaggioFinito = (v) => statoDi(v)[0] === 'arrivato';
  const viaggioInCorso = (v) => ['viaggio', 'partenza'].includes(statoDi(v)[0]);
  // I dati per avvisare il capotreno sul viaggio attuale (primo cambio)
  function ctxAvviso(s) {
    if (!s.cambi.length) return null;
    const a = s.tratti[0]; const b = s.tratti[1];
    const t = (x) => ({ numero: x.numero, da: x.da, a: x.a, partenza: daMinuti(x.partenza), arrivo: daMinuti(x.arrivo) });
    return { t1: t(a), t2: t(b), cambio: s.cambi[0].stazione };
  }
  // Viaggio in corso: scheda grande, con il ritardo reale e "Avvisa il capotreno".
  // Prossimi viaggi: una riga compatta e neutra. Tutte e due si eliminano scorrendo verso sinistra.
  function cardViaggio(v) {
    return `<div class="scorri-v" data-scorri="${esc(v.id)}">
        <button type="button" class="elimina-v" data-elimina="${esc(v.id)}" aria-label="Elimina il viaggio">${ico('cestino')}</button>
        <div class="davanti-v">${viaggioInCorso(v) ? cardInCorso(v) : cardProssimo(v)}</div>
      </div>`;
  }
  function cardProssimo(v) {
    const { s, data } = solDelViaggio(v);
    const u = s.tratti[s.tratti.length - 1];
    return `<button class="riga-pv" data-apri="${esc(v.id)}">
        <span class="testo-pv"><small>${esc(giornoTitolo(data))}</small>
          <b><span>${daMinuti(s.partenza)}</span> <span translate="no">${esc(s.tratti[0].da)}</span></b>
          <b><span>${daMinuti(s.arrivo)}</span> <span translate="no">${esc(u.a)}</span></b></span>
        <span class="lato-pv">${s.tratti.map(sigla).join('')}</span>
        ${ico('avanti')}
      </button>`;
  }
  function cardInCorso(v) {
    const { s, data, prova } = solDelViaggio(v);
    const p = s.tratti[0];
    const u = s.tratti[s.tratti.length - 1];
    const [cl, testo] = statoDi(v);
    const ritardi = prova
      ? [stato && stato.viaggio && stato.viaggio.ritardo_min ? { rit: stato.viaggio.ritardo_min } : { rit: 0 }, null]
      : [ritardoVivo(p, p.da, 'partenza', data), ritardoVivo(u, u.a, 'arrivo', data)];
    if (!prova) caricaVivo(s.tratti, data);
    return `<div class="gruppo-v2 ${s.cambi.length ? 'con-azione' : ''}"><button class="card-viaggio2" data-apri="${esc(v.id)}">
        <span class="testa-v2 sv-${cl}" ${prova ? '' : `data-sv data-data="${esc(data)}" data-p="${s.partenza}" data-a="${s.arrivo + Math.max(0, ritardoArrivo(s, data))}"`}>
          <span class="giorno-v2">${esc(giornoTitolo(data))}</span>
          <b class="stato-v2">${esc(testo)}</b>
        </span>
        <span class="corpo-v2">
          <span class="sigle-v2">${s.tratti.map(sigla).join('')}</span>
          <span class="riga-v2"><b>${daMinuti(s.partenza)}</b><span class="st-v2" translate="no">${esc(p.da)}</span>${ritHtml(ritardi[0])}</span>
          <span class="dur-v2">${ico('giu')}${durataTesto(s.durata)}</span>
          <span class="riga-v2"><b>${daMinuti(s.arrivo)}</b><span class="st-v2" translate="no">${esc(u.a)}</span>${ritHtml(ritardi[1])}</span>
        </span>
      </button>${s.cambi.length ? `<button type="button" class="azione-v2" data-avvisa-v="${esc(v.id)}">${ico('invia')}<span><b>Avvisa il capotreno</b><small>Se rischi di perdere il cambio</small></span>${ico('avanti')}</button>` : ''}</div>`;
  }
  // La scritta dello stato si aggiorna da sola ogni 20 secondi; con i ritardi reali anche la scheda
  setInterval(() => {
    if (document.hidden) return;
    document.querySelectorAll('[data-sv]').forEach((el) => {
      const [cl, testo] = statoViaggio(el.dataset.data, +el.dataset.p, +el.dataset.a);
      el.className = `testa-v2 sv-${cl}`;
      const b = el.querySelector('.stato-v2');
      if (b.textContent !== testo) b.textContent = testo;
    });
    rinfrescaVivo();
  }, 20000);
  function collegaCard() {
    schermo.querySelectorAll('[data-avvisa-v]').forEach((b) => b.addEventListener('click', () => {
      const v = leggiViaggi().find((x) => x.id === b.dataset.avvisaV);
      if (!v) return;
      vibra(10);
      if (!v.soluzione || eProva(v.soluzione)) apriConferma(); else apriConferma(ctxAvviso(v.soluzione));
    }));
    schermo.querySelectorAll('[data-apri]').forEach((b) => b.addEventListener('click', () => {
      scrivi('coinc_viaggio_aperto', b.dataset.apri);
      vai('viaggio');
    }));
    schermo.querySelectorAll('[data-scorri]').forEach(collegaScorri);
    schermo.querySelectorAll('[data-elimina]').forEach((b) => b.addEventListener('click', () => {
      vibra(15);
      rimuoviViaggio(b.dataset.elimina);
      ultimaFirma = '';
      disegna(true);
    }));
  }
  function rimuoviViaggio(id) {
    salvaViaggi(leggiViaggi().filter((x) => x.id !== id));
    togliAvvisi(id);
    toast('ok', 'Viaggio rimosso');
  }
  // Scorrere la scheda verso sinistra scopre il riquadro con il cestino
  const LARGO_CESTINO = 92;
  function collegaScorri(el) {
    const davanti = el.querySelector('.davanti-v');
    let x0 = 0; let y0 = 0; let base = 0; let dx = 0; let attivo = false; let mosso = false; let dito = null;
    const metti = (x, dolce) => {
      davanti.style.transition = dolce ? '' : 'none';
      davanti.style.transform = x ? `translateX(${x}px)` : '';
      el.classList.toggle('scoperto', x < 0);
    };
    const chiudiAltri = () => schermo.querySelectorAll('.scorri-v.aperto').forEach((o) => {
      if (o === el) return;
      o.classList.remove('aperto', 'scoperto');
      o.querySelector('.davanti-v').style.transform = '';
    });
    davanti.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      x0 = e.clientX; y0 = e.clientY; dx = 0; attivo = false; mosso = false; dito = e.pointerId;
      base = el.classList.contains('aperto') ? -LARGO_CESTINO : 0;
    });
    davanti.addEventListener('pointermove', (e) => {
      if (dito !== e.pointerId) return;
      dx = e.clientX - x0;
      if (!attivo) {
        if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - y0)) return;
        attivo = true; mosso = true;
        chiudiAltri();
        try { davanti.setPointerCapture(e.pointerId); } catch (err) { /* niente */ }
      }
      metti(Math.max(-LARGO_CESTINO - 24, Math.min(0, base + dx)), false);
    });
    const fine = (e) => {
      if (dito !== e.pointerId) return;
      dito = null;
      if (!attivo) return;
      attivo = false;
      const apri = base + dx < -LARGO_CESTINO / 2;
      el.classList.toggle('aperto', apri);
      metti(apri ? -LARGO_CESTINO : 0, true);
      if (apri) vibra(6);
    };
    davanti.addEventListener('pointerup', fine);
    davanti.addEventListener('pointercancel', fine);
    // Dopo lo scorrimento, o con il cestino scoperto, il tocco non apre il viaggio
    davanti.addEventListener('click', (e) => {
      if (!mosso && !el.classList.contains('aperto')) return;
      e.preventDefault(); e.stopPropagation();
      if (!mosso) { el.classList.remove('aperto'); metti(0, true); }
      mosso = false;
    }, true);
  }

  function salvaViaggio(codiceBiglietto) {
    const l = leggiViaggi();
    const c = l.find((v) => v.id === ID_VIAGGIO);
    if (c) { if (codiceBiglietto) c.codice = codiceBiglietto; }
    else l.unshift({ id: ID_VIAGGIO, codice: codiceBiglietto || null, aggiunto_il: new Date().toISOString() });
    salvaViaggi(l);
    scrivi('coinc_viaggio_aperto', ID_VIAGGIO);
    notifica('ok', c ? 'Viaggio aggiornato' : 'Viaggio salvato', 'Il viaggio è disponibile in "I miei viaggi". Eventuali variazioni saranno notificate.');
    vibra(20);
    appenaSalvato = true;
    disegna(true);
  }

  // ---------- Home: cerca il tuo viaggio ----------
  let ricerca = null;
  const LO_SAPEVI = [
    ['biglietto', 'Il biglietto regionale di carta, una volta convalidato, è valido 4 ore.'],
    ['treno', 'In caso di ritardo il capotreno può chiedere alla stazione di trattenere il treno in coincidenza.'],
    ['rimborso', 'Con un ritardo all\'arrivo di almeno 60 minuti può spettare un indennizzo, secondo il prezzo del biglietto.'],
    ['assistenza', 'Le persone con disabilità o mobilità ridotta possono richiedere assistenza gratuita alla Sala Blu RFI.'],
  ];
  let appenaSalvato = false;
  function saluto() {
    const h = Math.floor(oraRoma() / 60);
    return h >= 5 && h < 13 ? 'Buongiorno' : h >= 13 && h < 18 ? 'Buon pomeriggio' : 'Buonasera';
  }
  function paginaHome() {
    const acc = leggiJson('coinc_account', {}) || {};
    const salvati = leggiViaggi().filter((v) => !viaggioFinito(v));
    const recenti = leggiRecenti();
    mostra(`
      <p class="saluto">${saluto()}${acc.nome ? `, ${esc(acc.nome)}` : ''}</p>
      <p class="sotto-saluto">Aggiungi un treno</p>
      <div data-tour="cerca">
        ${cercaNumeroHtml()}
        <p class="oppure"><span>oppure</span></p>
        ${pianificaHtml(leggiRicercaTreni())}
      </div>
      ${recenti.length ? `<p class="etichetta-sezione">Ricerche recenti</p>
      <div class="recenti">${recenti.map((x, i) => `
        <button class="riga-cg" data-recente="${i}">
          ${x.treno ? `<span class="ic-tr">${ico('trenino')}</span>` : fotoStazione(chiaveStazione(x.da), 'mini')}
          <span class="t-cg">${x.treno ? siglaDa(x.categoria, x.treno) : ''}<span class="rotta-r"><span translate="no">${esc(x.da)}</span>${ico('frecciadx')}<span translate="no">${esc(x.a)}</span></span></span>
          <span class="freccia">${ico('avanti')}</span>
        </button>`).join('')}</div>` : ''}
      ${salvati.length ? `<p class="etichetta-sezione" id="sezione-salvati">I miei viaggi</p>${salvati.map(cardViaggio).join('')}` : ''}
      <p class="etichetta-sezione">Lo sapevi che</p>
      <div class="sapevi" role="list">${LO_SAPEVI.map(([i, t], k) => `<div class="sapevi-c" role="listitem" style="--i:${k}"><span>${ico(i)}</span><p>${esc(t)}</p></div>`).join('')}</div>`);
    collegaCercaNumero();
    collegaPianifica();
    collegaRecenti();
    if (appenaSalvato) {
      appenaSalvato = false;
      const sez = $('sezione-salvati');
      if (sez) setTimeout(() => { sez.scrollIntoView({ behavior: 'smooth', block: 'start' }); const c = schermo.querySelector('.card-viaggio2'); if (c) c.classList.add('evidenzia'); }, 650);
    }
    collegaCard();
  }

  // ---------- Cerca il numero del treno ----------
  let testoCerca = '';
  let posizione = leggiJson('coinc_posizione', null);
  const senzaAccenti = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function distanzaKm(a, b) {
    const r = Math.PI / 180;
    const dLat = (b.lat - a.lat) * r;
    const dLon = (b.lon - a.lon) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(h));
  }
  const kmTesto = (km) => (km < 1 ? `${Math.round(km * 1000)} m` : `${km.toLocaleString(LOC, { maximumFractionDigits: km < 10 ? 1 : 0 })} km`);
  const eBiglietto = (q) => /^[A-Z0-9]{8,14}$/.test(q) && /\d/.test(q) && /[A-Z]/.test(q);

  function cercaNumeroHtml() {
    return `<div class="cerca-g treno">
        <span class="ic-cg">${ico('trenino')}</span>
        <label class="testo-cg"><small>Numero del treno</small>
          <input type="search" id="cg" inputmode="numeric" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Esempio: 16981" aria-label="Numero del treno" value="${esc(testoCerca)}"></label>
        <button type="button" class="via-cg" id="cg-via" aria-label="Cancella" ${testoCerca.trim() ? '' : 'hidden'}>${ico('x')}</button>
      </div>
      <div class="esiti-cg" id="cg-esiti"></div>`;
  }

  // Il treno con esattamente questo numero: la prossima corsa non ancora conclusa (oggi o nei prossimi giorni)
  function trovaTreno(numero) {
    if (!TR || !numero) return null;
    const nomi = Object.values(STAZ()).map((x) => x.nome);
    const g = daIso(isoOggi());
    for (let i = 0; i < 8; i += 1) {
      const giorno = new Date(g.getFullYear(), g.getMonth(), g.getDate() + i, 12);
      const sol = TR.treniPerNumero(numero, giorno, nomi).find((x) => x.tratti[0].numero === numero);
      if (sol && (i || sol.arrivo > oraRoma())) return { sol, data: isoDi(giorno) };
    }
    return null;
  }

  // Stazioni preferite (stellina): salvate sul telefono, compaiono per prime nelle liste
  const leggiPreferite = () => leggiJson('coinc_stazioni_preferite', []) || [];
  const ePreferita = (k) => leggiPreferite().includes(k);
  const prefPrima = (l) => [...l].sort((a, b) => ePreferita(b) - ePreferita(a));
  const stellaHtml = (k) => `<span class="stella-st ${ePreferita(k) ? 'si' : ''}" role="button" tabindex="0" data-stella="${esc(k)}" aria-pressed="${ePreferita(k)}" aria-label="${ePreferita(k) ? 'Togli dalle stazioni preferite' : 'Salva tra le stazioni preferite'}">${ico('stella')}</span>`;
  function collegaStelle(radice) {
    radice.querySelectorAll('[data-stella]').forEach((st) => {
      const cambia = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const k = st.dataset.stella;
        const l = leggiPreferite();
        const si = !l.includes(k);
        scrivi('coinc_stazioni_preferite', JSON.stringify(si ? [...l, k] : l.filter((x) => x !== k)));
        st.classList.toggle('si', si);
        st.setAttribute('aria-pressed', String(si));
        st.setAttribute('aria-label', si ? 'Togli dalle stazioni preferite' : 'Salva tra le stazioni preferite');
        vibra(si ? 8 : 4);
        if (si) toast('ok', 'Stazione salvata', 'La trovi in cima alla ricerca, tra le stazioni preferite.');
      };
      st.addEventListener('click', cambia);
      st.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') cambia(e); });
    });
  }

  function collegaCercaNumero() {
    const inp = $('cg');
    const box = $('cg-esiti');
    let trovato = null;
    const aggiornaEsito = () => {
      const q = testoCerca.trim().toUpperCase().replace(/\s/g, '');
      $('cg-via').hidden = !q;
      trovato = /^\d+$/.test(q) ? trovaTreno(q) : null;
      if (!q) box.innerHTML = '';
      else if (trovato) {
        const t = trovato.sol.tratti[0];
        box.innerHTML = `<button class="riga-cg" data-treno-trovato>
            <span class="ic-tr">${ico('trenino')}</span>
            <span class="t-cg">${sigla(t)}<small><span translate="no">${esc(t.da)}</span> ${daMinuti(t.partenza)} → <span translate="no">${esc(t.a)}</span> ${daMinuti(t.arrivo)}</small><small>${esc(giornoTitolo(trovato.data))}</small></span>
            <span class="freccia">${ico('avanti')}</span>
          </button>`;
      } else if (eBiglietto(q)) {
        box.innerHTML = `<button class="riga-cg" data-biglietto="${esc(q)}">
            <span class="ic-tr">${ico('biglietto')}</span>
            <span class="t-cg"><b>Codice biglietto</b><small translate="no">${esc(q)}</small></span>
            <span class="freccia">${ico('avanti')}</span>
          </button>`;
      } else {
        box.innerHTML = `<p class="muto vuoto-cg">${q.length < 4 ? 'Scrivere il numero completo del treno.' : 'Nessun treno con questo numero nei prossimi giorni sulla tratta Bevilacqua – Monselice – Ferrara.'}</p>`;
      }
      const b = box.querySelector('button');
      if (b) b.addEventListener('click', () => (b.dataset.biglietto ? apriViaggioProva(b.dataset.biglietto) : apriSoluzioneTreno(trovato)));
    };
    inp.addEventListener('input', () => { testoCerca = inp.value; aggiornaEsito(); });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); const b = box.querySelector('button'); if (b) b.click(); } });
    $('cg-via').addEventListener('click', () => { testoCerca = ''; inp.value = ''; inp.focus(); aggiornaEsito(); });
    aggiornaEsito();
  }

  function chiediPosizione(conAvviso, dopo) {
    if (!navigator.geolocation) { if (conAvviso) toast('errore', 'Posizione non disponibile', 'Il telefono non permette di leggere la posizione.'); return; }
    navigator.geolocation.getCurrentPosition((p) => {
      posizione = { lat: p.coords.latitude, lon: p.coords.longitude };
      scrivi('coinc_posizione', JSON.stringify(posizione));
      if (dopo) dopo();
    }, () => { if (conAvviso) toast('info', 'Posizione non disponibile', 'Per vedere le stazioni più vicine occorre consentire la posizione nelle impostazioni del telefono.'); },
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 });
  }

  // Il viaggio di prova (16955 + 3963): oggi, oppure il primo giorno in cui circola
  function prossimaProva() {
    const g = daIso(isoOggi());
    for (let i = 0; i < 8; i += 1) {
      const data = isoDi(new Date(g.getFullYear(), g.getMonth(), g.getDate() + i, 12));
      const s = soluzioneProva(data);
      if (s && (i || s.arrivo > oraRoma())) return { s, data };
    }
    return null;
  }
  function apriViaggioProva(codiceBiglietto) {
    const x = prossimaProva();
    if (!x) { toast('info', 'Viaggio di prova non disponibile', 'Il treno 16955 non circola nei prossimi giorni.'); return; }
    scrivi('coinc_soluzione', JSON.stringify({ soluzione: x.s, data: x.data, codice: codiceBiglietto || null }));
    vai('soluzione');
  }
  function apriSoluzioneTreno(x) {
    if (!x) return;
    const t = x.sol.tratti[0];
    aggiungiRecente({ treno: t.numero, categoria: t.categoria, da: t.da, a: t.a });
    testoCerca = '';
    if (D.viaggio.treni.some((y) => y.numero === t.numero)) { apriViaggioProva(null); return; }
    scrivi('coinc_soluzione', JSON.stringify({ soluzione: x.sol, data: x.data }));
    vai('soluzione');
  }

  function collegaRecenti() {
    schermo.querySelectorAll('[data-recente]').forEach((b) => b.addEventListener('click', () => {
      const x = leggiRecenti()[+b.dataset.recente];
      if (!x) return;
      if (x.treno) {
        const t = trovaTreno(x.treno);
        if (t) apriSoluzioneTreno(t); else toast('info', 'Treno non disponibile', 'Nessuna corsa nei prossimi giorni.');
        return;
      }
      salvaRicercaTreni({ ...leggiRicercaTreni(), da: x.da, a: x.a, via: '', arrivo: false, data: isoOggi(), ora: oraAdesso() });
      scrivi('coinc_inizio_soluzioni', '');
      vai('soluzioni');
    }));
  }

  // ---------- Aggiungi treno: da / a / quando (come nelle app di viaggio) ----------
  // Cerca negli orari veri della tratta (app/orari-tratta.js) con app/tratta.js.
  const TR = window.TRATTA;
  const STAZ = () => D.stazioni || {};
  const chiaveStazione = (nome) => (Object.entries(STAZ()).find(([, s]) => s.nome === nome) || [])[0] || null;
  const isoDi = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const isoOggi = () => isoDi(new Date());
  const isoDomani = () => { const d = new Date(); d.setDate(d.getDate() + 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const daIso = (s) => { const [y, m, g] = s.split('-').map(Number); return new Date(y, m - 1, g, 12); };
  const oraAdesso = () => { const m = oraRoma(); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
  const isoDaYmd = (s) => `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
  function giornoTesto(iso) {
    if (iso === isoOggi()) return 'oggi';
    if (iso === isoDomani()) return 'domani';
    return daIso(iso).toLocaleDateString(LOC, { weekday: 'long', day: 'numeric', month: 'long' });
  }
  const giornoTitolo = (iso) => { const g = giornoTesto(iso); return g.charAt(0).toUpperCase() + g.slice(1); };
  const durataTesto = (min) => (min >= 60 ? `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min` : `${min} min`);
  const quandoTesto = (r) => (!r.arrivo && r.data === isoOggi() && Math.abs(minuti(r.ora) - oraRoma()) <= 2 ? 'Partenza ora'
    : `${r.arrivo ? 'Arrivo' : 'Partenza'} ${giornoTesto(r.data)} ${r.arrivo ? 'entro le' : 'alle'} ${ora(r.ora)}`);
  // Sigla del treno con il segno dei treni regionali (due strisce verde e rossa, disegno stilizzato:
  // il logo ufficiale Trenitalia è un marchio registrato e non va copiato senza permesso)
  const SEGNO_TRENO = '<svg class="segno-fs" viewBox="0 0 26 16" aria-hidden="true"><path d="M7 15 13.2 3.6C14.3 1.7 15.9 1 18 1h7.5l-1.6 3h-5.6c-1 0-1.6.4-2.1 1.3L10.6 15Z" fill="#00866B"/><path d="M1 15 7.2 3.6C8.3 1.7 9.9 1 12 1h1.6l-1.6 3h-.1c-1 0-1.6.4-2.1 1.3L4.6 15Z" fill="#E2231A"/></svg>';
  const siglaDa = (categoria, numero) => `<span class="sigla-t" translate="no">${SEGNO_TRENO}${esc(categoria)} ${esc(numero)}</span>`;
  const sigla = (t) => siglaDa(t.categoria, t.numero);
  // Freccia tra partenza e arrivo, con sopra la durata
  const frecciaDurata = (min) => `<span class="freccia-d" aria-hidden="true"><small>${durataTesto(min)}</small><span class="asta"></span></span>`;
  // Binario (INDICATIVO) di un treno in una stazione. I dati ufficiali non hanno i binari:
  // si usano le regole scritte in dati.js ("binari"), in base alla direzione del treno.
  function binarioDi(numero, stazione) {
    const k = chiaveStazione(stazione);
    const regole = k && D.binari && D.binari[k];
    const O = window.ORARI;
    if (!regole || !O) return null;
    const i = O.nomi.indexOf(stazione);
    const c = O.corse.find((x) => x.n === String(numero) && x.f.some(([st]) => st === i));
    if (!c) return null;
    const j = c.f.findIndex(([st]) => st === i);
    const prima = j > 0 ? O.nomi[c.f[j - 1][0]] : null;
    const dopo = j < c.f.length - 1 ? O.nomi[c.f[j + 1][0]] : null;
    const r = regole.find((x) => (!x.verso || x.verso.includes(dopo)) && (!x.da || x.da.includes(prima))
      && (!x.tocca || x.tocca.includes(prima) || x.tocca.includes(dopo)));
    return r ? r.binario : null;
  }
  // Riquadro del binario, come sui monitor di stazione (bordo tratteggiato = indicativo)
  const boxBin = (b) => (b ? `<span class="bin" role="img" aria-label="Binario ${esc(b)}"><b translate="no">${esc(b)}</b></span>` : '');
  // Quanto manca a un orario (minuti dalla mezzanotte), solo se il viaggio è oggi
  const traQuanto = (data, min) => (data === isoOggi() ? min - oraRoma() : null);

  function leggiRicercaTreni() {
    const base = { da: 'Bevilacqua', a: 'Ferrara', data: isoOggi(), ora: oraAdesso(), arrivo: false, via: '' };
    const r = { ...base };
    const salvata = leggiJson('coinc_ricerca_treni', {}) || {};
    Object.keys(base).forEach((k) => { if (salvata[k] !== undefined) r[k] = salvata[k]; });
    // Un orario già passato non serve: si riparte da adesso
    if (r.data < base.data || (r.data === base.data && minuti(r.ora) < oraRoma())) { r.data = base.data; r.ora = base.ora; r.arrivo = false; }
    if (!chiaveStazione(r.da)) r.da = base.da;
    if (!chiaveStazione(r.a) || r.a === r.da) r.a = r.da === 'Ferrara' ? 'Bevilacqua' : 'Ferrara';
    return r;
  }
  const salvaRicercaTreni = (r) => scrivi('coinc_ricerca_treni', JSON.stringify(r));
  const leggiRecenti = () => leggiJson('coinc_ricerche_recenti', []) || [];
  // Le ultime ricerche: una tratta { da, a } oppure un treno { treno, categoria, da, a }
  function aggiungiRecente(r) {
    const chiave = (x) => (x.treno ? x.treno : `${x.da}|${x.a}`);
    const l = leggiRecenti().filter((x) => chiave(x) !== chiave(r));
    l.unshift(r.treno ? { treno: r.treno, categoria: r.categoria, da: r.da, a: r.a } : { da: r.da, a: r.a });
    scrivi('coinc_ricerche_recenti', JSON.stringify(l.slice(0, 4)));
  }

  // Foto della stazione: prima quella salvata nell'app, poi quella su Wikimedia, poi un segnaposto
  function fotoStazione(k, classe) {
    const s = STAZ()[k];
    if (!s || !s.foto) return `<span class="foto-st senza-foto ${classe || ''}">${ico('treno')}</span>`;
    return `<span class="foto-st ${classe || ''}"><img src="${esc(s.foto)}" data-web="${esc(s.foto_web || '')}" alt="" loading="lazy" decoding="async"></span>`;
  }
  document.addEventListener('error', (e) => {
    const i = e.target;
    if (i && i.tagName === 'IMG' && i.closest('.mappa-tessere') && !i.closest('.mappa-viva')) { i.style.visibility = 'hidden'; return; }
    if (!i || i.tagName !== 'IMG' || !i.closest('.foto-st')) return;
    if (i.dataset.web && i.src !== i.dataset.web) { i.src = i.dataset.web; i.dataset.web = ''; return; }
    const c = i.closest('.foto-st');
    c.classList.add('senza-foto');
    c.innerHTML = ico('treno');
  }, true);

  function collegaStazioni(radice, prima) {
    radice.querySelectorAll('[data-stazione]').forEach((b) => b.addEventListener('click', () => {
      if (prima) prima();
      setTimeout(() => vai(`stazione-${b.dataset.stazione}`), prima ? 220 : 0);
    }));
  }

  function pianificaHtml(r) {
    const campo = (id, icona, pieno, etichetta, valore, freccia) => `
        <button type="button" class="campo-p ${id === 'p-quando' ? 'contorno' : ''}" id="${id}">
          <span class="ic-p ${pieno ? 'pieno' : ''}">${ico(icona)}</span>
          <span class="testo-p"><small>${etichetta}</small><b ${id === 'p-quando' ? '' : 'translate="no"'}>${esc(valore)}</b></span>
          ${freccia ? `<span class="freccia">${ico('avanti')}</span>` : ''}
        </button>`;
    return `<div class="pianifica">
        <div class="coppia-p">
          ${campo('p-da', 'partenza', false, 'Partenza', r.da)}
          <div class="tasti-p">
            ${r.via || viaInModifica ? '' : `<button type="button" class="via-p" id="p-via">${ico('piu')}Via</button>`}
            <button type="button" class="tondo-p" id="p-scambia" aria-label="Inverti partenza e arrivo">${ico('scambia')}</button>
          </div>
          ${viaInModifica ? `<div class="campo-via scrivi-via"><span class="ic-p">${ico('percorso')}</span><label class="testo-p"><small>Via</small><input type="search" id="via-input" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Seleziona la stazione intermedia" aria-label="Stazione intermedia" value="${esc(r.via || '')}"></label><button type="button" class="togli-via" id="via-chiudi" aria-label="Chiudi">${ico('x')}</button></div>
          <div class="sugg-via" id="via-sugg"></div>` : r.via ? `<div class="campo-via"><span class="ic-p">${ico('percorso')}</span><button type="button" class="testo-p" id="p-via"><small>Via</small><b translate="no">${esc(r.via)}</b></button><button type="button" class="togli-via" id="p-togli-via" aria-label="Togli la stazione intermedia">${ico('x')}</button></div>` : ''}
          ${campo('p-a', 'arrivo', true, 'Destinazione', r.a)}
        </div>
        ${campo('p-quando', 'orologio', false, 'Quando', quandoTesto(r), true)}
        <button type="button" class="btn btn-primario" id="p-trova">${ico('frecciadx')}Trova treni</button>
      </div>`;
  }

  let viaInModifica = false;
  function collegaPianifica() {
    const r = leggiRicercaTreni();
    const salva = (x) => { salvaRicercaTreni(x); ultimaFirma = ''; disegna(true); };
    $('p-scambia').addEventListener('click', () => { vibra(6); salva({ ...r, da: r.a, a: r.da }); });
    $('p-da').addEventListener('click', () => scegliStazione('da'));
    $('p-a').addEventListener('click', () => scegliStazione('a'));
    // "Via": toccandolo si apre un campo dove scrivere a mano la stazione intermedia
    if ($('p-via')) $('p-via').addEventListener('click', () => { viaInModifica = true; ultimaFirma = ''; disegna(true); });
    const inp = $('via-input');
    if (inp) {
      const proposte = () => {
        const q = senzaAccenti(inp.value.trim());
        const tutte = (window.ORARI && window.ORARI.nomi) || Object.values(STAZ()).map((x) => x.nome);
        const tratta = Object.values(STAZ()).map((x) => x.nome);
        const l = [...new Set([...tratta, ...[...tutte].sort((a, b) => a.localeCompare(b, 'it'))])]
          .filter((n) => n !== r.da && n !== r.a && (!q || senzaAccenti(n).includes(q))).slice(0, 8);
        $('via-sugg').innerHTML = l.length
          ? l.map((n) => `<button type="button" class="voce-via" data-via="${esc(n)}">${ico('percorso')}<span translate="no">${esc(n)}</span></button>`).join('')
          : '<p class="muto" style="margin:8px 4px">Nessuna stazione trovata.</p>';
        $('via-sugg').querySelectorAll('[data-via]').forEach((b) => b.addEventListener('click', () => { viaInModifica = false; vibra(6); salva({ ...leggiRicercaTreni(), via: b.dataset.via }); }));
      };
      inp.addEventListener('input', proposte);
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); const b = $('via-sugg').querySelector('[data-via]'); if (b) b.click(); } });
      $('via-chiudi').addEventListener('click', () => { viaInModifica = false; ultimaFirma = ''; disegna(true); });
      proposte();
      setTimeout(() => inp.focus(), 50);
    }
    if ($('p-togli-via')) $('p-togli-via').addEventListener('click', () => salva({ ...r, via: '' }));
    $('p-quando').addEventListener('click', () => scegliQuando());
    $('p-trova').addEventListener('click', () => {
      const x = leggiRicercaTreni();
      aggiungiRecente(x);
      scrivi('coinc_inizio_soluzioni', '');
      vai('soluzioni');
    });
  }

  function scegliStazione(lato) {
    const r = leggiRicercaTreni();
    const attuale = r[lato];
    const { f, chiudi } = apriFoglio(`
        <h2 style="margin-bottom:4px">${lato === 'da' ? 'Stazione di partenza' : 'Stazione di arrivo'}</h2>
        <p class="muto" style="margin:0 0 12px">Stazioni della tratta Bevilacqua – Monselice – Ferrara.</p>
        <button type="button" class="usa-posizione" id="st-pos">${ico('navigazione')}<span><b>Stazioni più vicine</b><small>Usa la posizione del telefono</small></span></button>
        <div class="lista-st"></div>
        <p class="piccolo" style="text-align:left;margin-top:10px">Le altre stazioni d'Italia saranno aggiunte in seguito.</p>
        <button class="btn btn-terziario" data-chiudi>Chiudi</button>`);
    f.querySelector('[data-chiudi]').addEventListener('click', () => chiudi(false));
    const box = f.querySelector('.lista-st');
    const elenco = (vicine) => {
      const km = (k) => (posizione ? distanzaKm(posizione, STAZ()[k]) : null);
      const chiavi = vicine ? Object.keys(STAZ()).sort((x, y) => km(x) - km(y)) : prefPrima(Object.keys(STAZ()));
      box.innerHTML = chiavi.map((k) => [k, STAZ()[k]]).map(([k, s]) => `
          <button class="voce-st ${s.nome === attuale ? 'scelta' : ''}" data-k="${esc(k)}">
            ${fotoStazione(k, 'mini')}
            <span class="testo-st"><b translate="no">${esc(s.nome)}</b>${posizione ? `<small>${kmTesto(km(k))}</small>` : ''}</span>
            ${s.nome === attuale ? `<span class="spunta-st">${ico('spunta')}</span>` : ''}
            ${stellaHtml(k)}
          </button>`).join('');
      collegaStelle(box);
      box.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => {
        const nome = STAZ()[b.dataset.k].nome;
        const altro = lato === 'da' ? 'a' : 'da';
        const x = { ...r, [lato]: nome };
        if (x[altro] === nome) x[altro] = r[lato];
        if (x.via === x.da || x.via === x.a) x.via = '';
        salvaRicercaTreni(x);
        vibra(6);
        chiudi();
      }));
    };
    elenco(false);
    f.querySelector('#st-pos').addEventListener('click', () => chiediPosizione(true, () => elenco(true)));
  }

  function scegliQuando() {
    const r = leggiRicercaTreni();
    let arrivo = r.arrivo;
    const minData = isoOggi();
    const maxData = TR ? isoDaYmd(TR.al) : '';
    const { f, chiudi } = apriFoglio(`
        <h2 style="margin-bottom:12px">Quando</h2>
        <div class="segmenti" role="group" aria-label="Partenza o arrivo">
          <button type="button" data-arr="0" aria-pressed="${!arrivo}">Partenza</button>
          <button type="button" data-arr="1" aria-pressed="${arrivo}">Arrivo</button>
        </div>
        <div class="giorni-q">
          <button type="button" class="chip-q" data-g="${isoOggi()}">Oggi</button>
          <button type="button" class="chip-q" data-g="${isoDomani()}">Domani</button>
        </div>
        <div class="campi-q">
          <label class="campo-q">${ico('calendario')}<span><small>Data</small><input type="date" id="q-data" value="${esc(r.data)}" min="${minData}" ${maxData ? `max="${maxData}"` : ''}></span></label>
          <label class="campo-q">${ico('orologio')}<span><small id="q-eti">${arrivo ? 'Arrivo entro le' : 'Partenza dalle'}</small><input type="time" id="q-ora" value="${esc(r.ora)}" step="300"></span></label>
        </div>
        <button type="button" class="btn btn-secondario" id="q-adesso">${ico('orologio')}Adesso</button>
        <button type="button" class="btn btn-primario" id="q-ok">Conferma</button>`);
    const segna = () => {
      const g = f.querySelector('#q-data').value;
      f.querySelectorAll('[data-g]').forEach((b) => b.classList.toggle('attivo', b.dataset.g === g));
    };
    segna();
    f.querySelectorAll('[data-arr]').forEach((b) => b.addEventListener('click', () => {
      arrivo = b.dataset.arr === '1';
      f.querySelectorAll('[data-arr]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      f.querySelector('#q-eti').textContent = arrivo ? 'Arrivo entro le' : 'Partenza dalle';
    }));
    f.querySelectorAll('[data-g]').forEach((b) => b.addEventListener('click', () => { f.querySelector('#q-data').value = b.dataset.g; segna(); }));
    f.querySelector('#q-data').addEventListener('change', segna);
    f.querySelector('#q-adesso').addEventListener('click', () => {
      f.querySelector('#q-data').value = isoOggi();
      f.querySelector('#q-ora').value = oraAdesso();
      arrivo = false;
      f.querySelectorAll('[data-arr]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.arr === '0')));
      f.querySelector('#q-eti').textContent = 'Partenza dalle';
      segna();
    });
    f.querySelector('#q-ok').addEventListener('click', () => {
      const data = f.querySelector('#q-data').value || isoOggi();
      const oraQ = f.querySelector('#q-ora').value || oraAdesso();
      salvaRicercaTreni({ ...r, data: data < minData ? minData : data, ora: oraQ, arrivo });
      chiudi();
    });
  }

  // ---------- Risultati: i treni trovati ----------
  let soluzioniViste = [];
  const IDS_PROVA = () => D.viaggio.treni.map((t) => t.numero).join('+');
  const eProva = (s) => s.tratti.map((t) => t.numero).join('+') === IDS_PROVA();

  // Indice di tranquillità (nostro, da 0 a 100): quanto è comodo il viaggio, calcolato
  // solo dall'orario ufficiale (cambi e minuti per cambiare). NON usa dati di puntualità:
  // Trenitalia non pubblica gratis lo storico dei ritardi.
  function indiceTranquillita(s) {
    if (!s.cambi.length) return s.tratti.every((t) => t.regionale) ? 95 : 90;
    const m = Math.min(...s.cambi.map((c) => c.minuti));
    let v = m >= 15 ? 90 : m >= 10 ? 80 : m >= 7 ? 68 : m >= 5 ? 52 : 35;
    if (s.cambi.length > 1) v -= 10;
    if (!s.tratti.every((t) => t.regionale)) v -= 5;
    return Math.max(10, v);
  }
  const coloreIndice = (v) => (v >= 80 ? 'verde' : v >= 50 ? 'arancio' : 'rosso');

  function paginaSoluzioni() {
    const r = leggiRicercaTreni();
    const giorno = daIso(r.data);
    let corpo = '';
    let tutte = [];
    let inizio = 0;
    const N = 5;
    if (!TR) corpo = `<div class="esito giallo">${ico('attenzione')}<span>Orari non disponibili.</span></div>`;
    else if (!TR.inOrario(giorno)) corpo = `<div class="esito giallo">${ico('calendario')}<span>Orario disponibile dal ${esc(giornoTesto(isoDaYmd(TR.dal)))} al ${esc(daIso(isoDaYmd(TR.al)).toLocaleDateString(LOC, { day: 'numeric', month: 'long', year: 'numeric' }))}. Scegliere un'altra data.</span></div>`;
    else {
      // Solo i treni che ci saranno (o ancora in viaggio): quelli conclusi non interessano
      const adesso = r.data === isoOggi() ? oraRoma() : -1;
      tutte = TR.giornata(r.da, r.a, giorno, { cambioMin: 5 })
        .filter((x) => x.arrivo > adesso)
        .filter((x) => !r.via || x.tratti.some((t) => t.fermate.some((f) => f.mia && f.nome === r.via)));
      const rif = minuti(r.ora);
      const salvato = leggi('coinc_inizio_soluzioni');
      if (salvato !== null && salvato !== '') inizio = +salvato;
      else if (r.arrivo) { const k = tutte.filter((x) => x.arrivo <= rif).length; inizio = Math.max(0, k - N); }
      else { inizio = tutte.findIndex((x) => x.partenza >= rif); if (inizio < 0) inizio = tutte.length; }
      inizio = Math.max(0, Math.min(inizio, Math.max(0, tutte.length - 1)));
      soluzioniViste = tutte.slice(inizio, inizio + N);
      soluzioniViste.sort((x, y) => x.arrivo - y.arrivo);
      const salvati = leggiViaggi();
      if (!soluzioniViste.length) corpo = `<div class="vuoto"><div class="icona-vuoto">${ico('orologio')}</div><p class="sottotitolo" style="margin:0 0 4px;color:var(--testo)">Nessun treno dopo quest'ora</p><p class="muto">Non ci sono altri treni in questa giornata.</p></div>
        <button type="button" class="btn btn-secondario" id="ris-domani">${ico('calendario')}Treni del giorno dopo</button>`;
      else corpo = soluzioniViste.map((x, i) => cardSoluzione(x, i, r.data, salvati)).join('');
    }
    mostra(`
      <button class="indietro" data-torna>${ico('indietro')}Home</button>
      <div class="card testa-ris">
        <h1 class="rotta-t" data-titolo="${esc(r.da)} → ${esc(r.a)}"><span translate="no">${esc(r.da)}</span><span class="freccia-rotta">${ico('frecciadx')}</span><span translate="no">${esc(r.a)}</span></h1>
        ${r.via ? `<p class="muto via-ris">Via <span translate="no">${esc(r.via)}</span></p>` : ''}
        <button class="chip-p chip-quando" id="ris-quando">${ico('orologio')}<span>${esc(quandoTesto(r))}</span>${ico('giu')}</button>
      </div>
      ${tutte.length && inizio > 0 ? `<button class="altri-t centro" id="prima">${ico('su')}Prima</button>` : ''}
      <div class="lista-sol">${corpo}</div>
      ${tutte.length && inizio + N < tutte.length ? `<button class="altri-t centro" id="dopo">${ico('giu')}Dopo</button>` : ''}
      <p class="piccolo" style="text-align:left;margin-top:14px">Orario ufficiale Trenitalia (dati aperti). Indice di tranquillità: calcolato dall'app con i cambi e i minuti per cambiare, non con i ritardi reali. Prezzi non disponibili nei dati aperti.</p>`);
    schermo.querySelector('[data-torna]').addEventListener('click', () => vai('home'));
    const ridisegna = () => { ultimaFirma = ''; disegna(true); };
    const sposta = (d) => { scrivi('coinc_inizio_soluzioni', String(Math.max(0, inizio + d))); animaPagina = true; verso = 'scheda'; disegna(true); };
    if ($('prima')) $('prima').addEventListener('click', () => sposta(-N));
    if ($('dopo')) $('dopo').addEventListener('click', () => sposta(N));
    $('ris-quando').addEventListener('click', () => { scrivi('coinc_inizio_soluzioni', ''); scegliQuando(); });
    if ($('ris-domani')) $('ris-domani').addEventListener('click', () => {
      const g = daIso(r.data);
      salvaRicercaTreni({ ...r, data: isoDi(new Date(g.getFullYear(), g.getMonth(), g.getDate() + 1, 12)), ora: '00:00', arrivo: false });
      scrivi('coinc_inizio_soluzioni', '');
      ridisegna();
    });
    schermo.querySelectorAll('[data-sol]').forEach((b) => b.addEventListener('click', () => {
      const x = soluzioniViste[+b.dataset.sol];
      scrivi('coinc_soluzione', JSON.stringify({ soluzione: x, data: r.data }));
      vai('soluzione');
    }));
  }

  function cardSoluzione(s, i, data, salvati) {
    const prova = eProva(s);
    const gia = salvati.some((v) => v.id === idSoluzione(s, data)) || (prova && salvati.some((v) => v.id === ID_VIAGGIO));
    const ind = indiceTranquillita(s);
    const cambio = s.cambi[0];
    const fermate = s.tratti.reduce((n, t) => n + t.intermedie, 0);
    const metrica = (v, t) => `<span class="met"><b>${v}</b><small>${t}</small></span>`;
    return `<button class="card-sol" data-sol="${i}" style="--i:${i}">
        ${gia ? `<span class="tag-riga"><span class="tag-sol grigio">${ico('spunta')}Salvato</span></span>` : ''}
        <span class="orari-sol"><b>${daMinuti(s.partenza)}</b>${ico('frecciadx')}<b>${daMinuti(s.arrivo)}</b><span class="dur-sol">${durataTesto(s.durata)}</span></span>
        <span class="treni-sol">${s.tratti.map(sigla).join('')}</span>
        <span class="via-sol">${cambio ? `via ${esc(cambio.stazione)}` : 'Diretto'}</span>
        <span class="indice-sol ${coloreIndice(ind)}">
          <span class="voto"><b>${ind}%</b><small>indice di tranquillità</small></span>
          <span class="metriche">${cambio ? metrica(`${cambio.minuti} min`, 'Cambio') : metrica('0', 'Cambi')}${metrica(String(fermate), 'Fermate')}</span>
        </span>
      </button>`;
  }

  // ---------- Il treno adesso: ritardo, posizione e binari reali (ViaggiaTreno, api/_ritardi.js) ----------
  // Solo per i treni di oggi. Se il dato non c'è, l'app usa l'orario ufficiale e lo scrive.
  const vivo = {}; // numero → { il, dati, inVolo }
  let alNuovoVivo = null; // foglio delle fermate aperto: si aggiorna da solo
  let timerVivo = null;
  function caricaVivo(tratti, data) {
    if (data !== isoOggi()) return;
    tratti.forEach(({ numero }) => {
      const v = vivo[numero] || (vivo[numero] = { il: 0, dati: null, inVolo: false });
      if (v.inVolo || Date.now() - v.il < 35000) return;
      v.inVolo = true;
      fetch(`${API}?azione=adesso&treno=${encodeURIComponent(numero)}`)
        .then((r) => r.json()).then((j) => (j.ok && j.trovato ? j : null)).catch(() => undefined)
        .then((j) => {
          const prima = JSON.stringify(v.dati);
          // Senza rete si tiene l'ultimo dato, ma non oltre 5 minuti
          if (j !== undefined) { v.dati = j; v.letto = Date.now(); } else if (Date.now() - (v.letto || 0) > 300000) v.dati = null;
          v.il = Date.now();
          v.inVolo = false;
          if (JSON.stringify(v.dati) === prima) return;
          clearTimeout(timerVivo);
          timerVivo = setTimeout(() => {
            registraProve();
            if (alNuovoVivo) alNuovoVivo();
            else if (['home', 'viaggi', 'viaggio', 'soluzione'].includes(paginaCorrente)) { ultimaFirma = ''; disegna(); }
          }, 120);
        });
    });
  }
  // Ogni 20 secondi: nuovi dati e minuti che scorrono nella pagina del viaggio
  function rinfrescaVivo() {
    if (alNuovoVivo) { alNuovoVivo(); return; }
    if (paginaCorrente === 'viaggio' || paginaCorrente === 'soluzione') { ultimaFirma = ''; disegna(); return; }
    if (['home', 'viaggi'].includes(paginaCorrente)) leggiViaggi().filter((v) => v.soluzione && viaggioInCorso(v)).forEach((v) => caricaVivo(v.soluzione.tratti, v.data));
  }
  const vivoDi = (numero, data) => (data === isoOggi() && vivo[numero] ? vivo[numero].dati : null);
  // Il ritardo in una stazione: { rit, fatto } | { soppresso } | null se il treno non è ancora partito
  function ritardoVivo(t, stazione, lato, data) {
    const d = vivoDi(t.numero, data);
    if (!d) return null;
    const f = d.fermate.find((x) => stessaStazione(x[0], stazione));
    if (d.soppresso || (f && f[3])) return { soppresso: true };
    const v = f ? (lato === 'arrivo' ? f[1] : f[2]) : null;
    if (v != null) return { rit: v, fatto: true };
    return d.partito ? { rit: d.ritardo } : null;
  }
  const ritardoArrivo = (s, data) => { const u = s.tratti[s.tratti.length - 1]; const r = ritardoVivo(u, u.a, 'arrivo', data); return r && r.rit ? r.rit : 0; };
  const ritHtml = (r) => (!r ? '' : `<span class="rit-v2 ${r.soppresso ? 'rosso' : r.rit <= 0 ? 'verde' : classeRit(r)}">${r.soppresso ? 'Soppresso' : r.rit <= 0 ? 'In orario' : `+${r.rit} min`}</span>`);
  // Il binario: quello reale se ViaggiaTreno lo dice, altrimenti quello indicativo
  function binario(t, stazione, lato, data) {
    const d = vivoDi(t.numero, data);
    const f = d && d.fermate.find((x) => stessaStazione(x[0], stazione));
    return (f && (lato === 'arrivo' ? f[4] || f[5] : f[5] || f[4])) || binarioDi(t.numero, stazione);
  }

  // ---------- Il viaggio adesso: cambio, coincidenza, treni successivi ----------
  // La richiesta al capotreno di oggi per questi due treni
  function miaRichiesta(n1, n2) {
    const m = stato && stato.mia;
    if (!m || (m.creata_il && isoDi(new Date(m.creata_il)) !== isoOggi())) return null;
    if ((m.treno && m.treno !== n1) || (m.coincidenza && m.coincidenza !== n2)) return null;
    return m;
  }
  const minutiAPiedi = () => (stato && stato.viaggio ? stato.viaggio.minuti_attraversamento : 4);
  // Tutto quello che serve alla pagina: minuti reali per il cambio, colore, treni successivi.
  // Il viaggio di prova usa il ritardo della Regia, gli altri quello reale di ViaggiaTreno.
  function contestoViaggio(s, data, prova) {
    const t1 = s.tratti[0];
    const t2 = s.tratti[1] || null;
    const ultimo = s.tratti[s.tratti.length - 1];
    const cambio = s.cambi[0] || null;
    const r1 = prova ? { rit: stato && stato.viaggio ? stato.viaggio.ritardo_min : 0 } : ritardoVivo(t1, t1.a, 'arrivo', data);
    const r2 = prova || !t2 ? null : ritardoVivo(t2, t2.da, 'partenza', data);
    const rit1 = r1 && r1.rit ? r1.rit : 0;
    const rit2 = r2 && r2.rit > 0 ? r2.rit : 0;
    const soppresso = Boolean((r1 && r1.soppresso) || (r2 && r2.soppresso));
    const mia = cambio && (prova || data === isoOggi()) ? miaRichiesta(t1.numero, t2.numero) : null;
    const V = { s, data, prova, t1, t2, ultimo, cambio, a: ultimo.a, r1, r2, rit1, rit2, soppresso, mia, alternative: [] };
    if (cambio) {
      const bA = binario(t1, cambio.stazione, 'arrivo', data);
      const bP = binario(t2, cambio.stazione, 'partenza', data);
      V.piedi = bA && bA === bP ? 1 : minutiAPiedi();
      V.minuti = cambio.minuti - rit1 + rit2;
      V.bA = bA; V.bP = bP;
      const rifiutata = Boolean(mia && mia.stato === 'rifiutata');
      const confermata = Boolean(mia && mia.stato === 'confermata');
      V.colore = soppresso || rifiutata ? 'rosso' : confermata ? 'verde' : colore(V.minuti - V.piedi);
      V.persa = soppresso || rifiutata || (!confermata && V.minuti < 0);
      V.frase = soppresso ? 'Treno soppresso' : confermata ? 'Il treno attende il passeggero' : V.persa ? 'Coincidenza persa'
        : { verde: 'Tempo sufficiente per il cambio', giallo: 'Margine ridotto per il cambio', rosso: 'Coincidenza a rischio' }[V.colore];
    } else {
      V.colore = soppresso ? 'rosso' : 'verde';
      V.persa = soppresso;
    }
    V.rischio = V.colore === 'rosso';
    V.alternative = prova ? alternativeProva() : alternativeVere(V);
    V.ritFinale = V.persa && V.alternative[0] ? V.alternative[0].arrivo - ultimo.arrivo : Math.max(0, prova ? 0 : ritardoArrivo(s, data));
    return V;
  }
  const alternativeProva = () => D.alternative.map((x) => ({
    partenza: minuti(x.partenza), arrivo: minuti(x.arrivo), nomi: x.treni, cambio: x.cambio, da: D.viaggio.cambio, regionale: true,
  }));
  // I treni dopo quello previsto: dalla stazione del cambio, o dalla partenza se il viaggio è diretto
  function alternativeVere({ s, data, t1, t2, cambio, rit1, piedi, a }) {
    const giorno = daIso(data);
    if (!TR || !TR.inOrario(giorno)) return [];
    const da = cambio ? cambio.stazione : t1.da;
    const previsto = cambio ? t2.partenza : t1.partenza;
    const pronto = Math.max(cambio ? t1.arrivo + rit1 + piedi : 0, data === isoOggi() ? oraRoma() : 0);
    return TR.giornata(da, a, giorno, { cambioMin: 5 })
      .filter((x) => x.partenza > previsto && x.partenza >= pronto && x.arrivo > s.arrivo)
      .slice(0, 3)
      .map((x) => ({
        partenza: x.partenza, arrivo: x.arrivo, nomi: x.tratti.map((t) => `${t.nome_categoria} ${t.numero}`).join(' + '),
        cambio: x.cambi[0] ? x.cambi[0].stazione : null, da, regionale: x.tratti.every((t) => t.regionale),
      }));
  }

  // Il momento del cambio: minuti reali, binari e semaforo (verde, giallo, rosso)
  function cambioHtml(V) {
    const { cambio, t1, t2, colore: c } = V;
    const k = chiaveStazione(cambio.stazione);
    const sem = ['rosso', 'giallo', 'verde'].map((x) => `<i class="${x}${x === c ? ' acceso' : ''}"></i>`).join('');
    const lato = (nome, orario, rit, b) => `<div class="lato-c"><small>${nome}</small><span class="ora-lc">${rit ? `<s>${daMinuti(orario)}</s> ` : ''}<b>${daMinuti(orario + rit)}</b></span>${b ? `<span class="bin-lc"><small>Binario</small>${boxBin(b)}</span>` : ''}</div>`;
    const reali = V.prova || V.r1;
    return `<div class="momento cambio ${c}" role="status" data-tour="margine">
          <div class="testa-m"><span class="segno">${ico('scambia')}</span>${k ? `<button type="button" class="quale" data-stazione="${esc(k)}">Cambio a ${esc(cambio.stazione)}</button>` : `<p class="quale">Cambio a ${esc(cambio.stazione)}</p>`}<span class="semaforo" role="img" aria-label="${esc(V.frase)}">${sem}</span></div>
          <div class="grande">${Math.max(0, V.minuti)}<small>min per il cambio</small></div>
          <p class="stato-c">${esc(V.frase)}</p>
          <div class="lati-c">${lato('Arrivo', t1.arrivo, V.rit1, V.bA)}${ico('frecciadx')}${lato('Partenza', t2.partenza, V.rit2, V.bP)}</div>
          <p class="nota-c">${V.bA && V.bA !== V.bP ? `<span>${V.piedi} min a piedi tra i binari.</span> ` : ''}<span>${reali ? 'Minuti reali, con il ritardo di adesso.' : V.data === isoOggi() ? 'Minuti da orario: il treno non è ancora partito.' : 'Minuti da orario: quelli reali compaiono il giorno del viaggio.'}</span></p>
        </div>`;
  }
  // "Avvisa il capotreno", subito sotto il cambio
  function avvisaHtml(V) {
    const oggi = V.prova || (V.data === isoOggi() && statoViaggio(V.data, V.s.partenza, V.s.arrivo, ritardoArrivo(V.s, V.data))[0] !== 'arrivato');
    if (!oggi) {
      return `<div class="momento-azione"><div data-tour="avvisa"><button class="btn btn-primario" disabled>${ico('invia')}Avvisa il capotreno</button>
        <p class="piccolo" style="text-align:center">Disponibile il giorno del viaggio.</p></div></div>`;
    }
    return `<div class="momento-azione">${richiestaHtml(V.mia, V.colore, V.prova ? V.rit1 > 0 : true, V.prova ? undefined : ctxAvviso(V.s))}</div>`;
  }
  // Se la coincidenza è persa o a rischio, i treni successivi compaiono subito, ben visibili
  function treniSuccessiviHtml(V) {
    if (!V.cambio || !V.rischio) return '';
    return `<div class="successivi" id="successivi">
          <div class="testa-su">${ico('attenzione')}<span><b>Treni successivi per ${esc(V.a)}</b><small>${V.persa ? 'La coincidenza è persa: si può proseguire con questi treni.' : 'La coincidenza è a rischio: ecco i treni dopo.'}</small></span></div>
          ${V.alternative.length ? altCards(V) : '<p class="muto" style="margin:0">Nessun altro treno in questa giornata.</p>'}
        </div>`;
  }

  // ---------- Riepilogo del viaggio scelto (prima di aggiungerlo) ----------
  const idSoluzione = (s, data) => `sol-${data}-${s.id}`;
  function soluzioneAperta() {
    if (paginaCorrente === 'viaggio') { const v = viaggioAperto(); return v && v.soluzione ? { soluzione: v.soluzione, data: v.data, salvato: v } : null; }
    return leggiJson('coinc_soluzione', null);
  }

  // ---------- Statistiche di puntualità (ultimi 30 giorni) ----------
  // Lo storico lo costruisce l'app: ogni 10 minuti il sito legge su ViaggiaTreno i ritardi
  // reali dei treni di oggi già arrivati e li salva (api/_ritardi.js). All'inizio i giorni
  // sono pochi: finché per un treno non c'è nessun giorno, la pagina mostra un ESEMPIO, segnato.
  const CLASSI_RIT = [
    ['anticipo', 'In anticipo', (r) => r < 0],
    ['orario', 'In orario', (r) => r >= 0 && r <= 4],
    ['r5', '5-9 min', (r) => r >= 5 && r <= 9],
    ['r10', '10-14 min', (r) => r >= 10 && r <= 14],
    ['r15', '15-29 min', (r) => r >= 15 && r <= 29],
    ['r30', '30+ min', (r) => r >= 30],
  ];
  const cacheStat = {};
  function statTreno(numero) {
    const c = cacheStat[numero];
    if (c && Date.now() - c.il < 5 * 60000) return c.p;
    const p = fetch(`${API}?azione=statistiche&treno=${encodeURIComponent(numero)}`)
      .then((r) => r.json()).then((j) => { if (!j.ok) throw new Error(j.errore || 'Errore'); return j; });
    cacheStat[numero] = { il: Date.now(), p };
    p.catch(() => { delete cacheStat[numero]; });
    return p;
  }
  const ymdData = (ymd) => new Date(+ymd.slice(0, 4), +ymd.slice(4, 6) - 1, +ymd.slice(6, 8));
  const ymdDi = (d) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const stessaStazione = (a, b) => senzaAccenti(a) === senzaAccenti(b);

  // Il valore di un giorno in una stazione: partenza per la stazione di salita, arrivo per quella di discesa
  function valoreGiorno(corsa, stazione, lato) {
    const f = corsa.f.find((x) => stessaStazione(x[0], stazione));
    if (corsa.s || (f && f[3])) return { soppresso: true };
    if (!f) return null;
    const [, ra, rp] = f;
    const v = lato === 'arrivo' ? (ra != null ? ra : rp) : (rp != null ? rp : ra);
    return v == null ? null : { rit: v };
  }
  function serieStazione(dati, stazione, lato) {
    return dati.corse.map((c) => ({ d: c.d, v: valoreGiorno(c, stazione, lato) })).filter((x) => x.v);
  }
  function distribuzione(serie) {
    const tot = serie.length;
    const conta = CLASSI_RIT.map(([k, n, f]) => [k, n, serie.filter((x) => !x.v.soppresso && f(x.v.rit)).length]);
    conta.push(['soppresso', 'Soppresso', serie.filter((x) => x.v.soppresso).length]);
    return conta.map(([k, n, c]) => ({ k, n, c, p: tot ? Math.round((c / tot) * 100) : 0 }));
  }
  const puntualita = (serie) => {
    const tot = serie.length;
    if (!tot) return null;
    const ok = serie.filter((x) => !x.v.soppresso && x.v.rit <= 4).length;
    const sop = serie.filter((x) => x.v.soppresso).length;
    return { orario: Math.round((ok / tot) * 100), soppressi: Math.round((sop / tot) * 100), giorni: tot };
  };
  const classeRit = (v) => (v.soppresso ? 'rosso' : v.rit < 0 ? 'grigio' : v.rit <= 4 ? 'verde' : v.rit <= 14 ? 'arancio' : 'rosso');

  // Dati di ESEMPIO (sempre gli stessi per lo stesso treno), solo per far vedere la grafica
  function datiEsempio(t) {
    let seme = (+t.numero || 7) % 233280;
    const caso = () => { seme = (seme * 9301 + 49297) % 233280; return seme / 233280; };
    const oggi = new Date();
    const corse = [];
    for (let i = 1; i <= 30; i += 1) {
      const g = new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate() - i);
      if (g.getDay() === 0 && t.regionale) continue;
      const base = Math.round(caso() * 12 - 3);
      const sop = caso() < 0.03 ? 1 : 0;
      corse.push({ d: ymdDi(g), s: sop, f: t.fermate.map((x, k) => [x.nome, Math.max(-3, base + Math.round(caso() * 3) + Math.floor(k / 3)), Math.max(-3, base + Math.round(caso() * 3) + Math.floor(k / 3)), 0]) });
    }
    return { esempio: true, corse };
  }

  function pillaStatHtml(t, i) {
    return `<button class="pilla-stat" data-stat="${i}" data-treno="${esc(t.numero)}" aria-label="Statistiche di puntualità">
        <span class="voce-ps">${ico('orologio')}<b data-ps="orario">…</b><small>In orario</small></span>
        <span class="voce-ps">${ico('x')}<b data-ps="soppressi">…</b><small>Soppressi</small></span>
        ${ico('avanti')}
      </button>`;
  }
  // Riempie le pillole con i dati veri (ritardo all'arrivo del tratto)
  function riempiPille(radice, tratti) {
    radice.querySelectorAll('[data-stat]').forEach((b) => {
      const t = tratti[+b.dataset.stat];
      b.addEventListener('click', () => apriStatistiche(t));
      statTreno(t.numero).then((dati) => {
        const p = puntualita(serieStazione(dati, t.a, 'arrivo'));
        const o = b.querySelector('[data-ps="orario"]');
        const s = b.querySelector('[data-ps="soppressi"]');
        if (!p) { o.textContent = '—'; s.textContent = '—'; b.classList.add('in-raccolta'); return; }
        o.textContent = `${p.orario}%`;
        o.className = p.orario >= 80 ? 'verde' : p.orario >= 60 ? 'arancio' : 'rosso';
        s.textContent = `${p.soppressi}%`;
        s.className = p.soppressi ? 'rosso' : 'verde';
      }).catch(() => { b.querySelectorAll('b').forEach((x) => { x.textContent = '—'; }); });
    });
  }

  function graficoStorico(serie) {
    // ultimi 30 giorni, da sinistra (più vecchio) a destra (ieri/oggi)
    const oggi = new Date();
    const giorni = [];
    for (let i = 29; i >= 0; i -= 1) giorni.push(ymdDi(new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate() - i)));
    const per = Object.fromEntries(serie.map((x) => [x.d, x.v]));
    const L = 320; const H = 130; const zero = 92; const X0 = 24; const passo = (L - X0) / 30; const scala = 4;
    let barre = '';
    const punti = [];
    giorni.forEach((d, i) => {
      const v = per[d];
      const x = X0 + i * passo + passo * 0.2;
      if (v && v.soppresso) barre += `<rect x="${x.toFixed(1)}" y="${zero - 68}" width="${(passo * 0.6).toFixed(1)}" height="4" rx="2" class="g-sop"/>`;
      else if (v) {
        const h = Math.max(2, Math.min(Math.abs(v.rit), v.rit < 0 ? 5 : 20) * scala);
        barre += `<rect x="${x.toFixed(1)}" y="${(v.rit >= 0 ? zero - h : zero).toFixed(1)}" width="${(passo * 0.6).toFixed(1)}" height="${h.toFixed(1)}" rx="2" class="g-${classeRit(v)}"/>`;
      }
      // media degli ultimi 14 giorni con dati
      const fin = giorni.slice(Math.max(0, i - 13), i + 1).map((g) => per[g]).filter((y) => y && !y.soppresso);
      if (fin.length && v) punti.push([X0 + i * passo + passo / 2, zero - (fin.reduce((a, y) => a + Math.max(-5, Math.min(y.rit, 20)), 0) / fin.length) * scala]);
    });
    const linea = punti.length > 1 ? `<polyline points="${punti.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')}" class="g-media"/>` : '';
    const etichette = [0, 7, 14, 21, 29].map((i) => { const g = ymdData(giorni[i]); return `<text x="${i === 29 ? L : (X0 + i * passo + passo / 2).toFixed(1)}" y="${H - 4}" text-anchor="${i === 29 ? 'end' : 'middle'}">${g.getDate()}/${g.getMonth() + 1}</text>`; }).join('');
    return `<svg class="grafico-rit" viewBox="0 0 ${L} ${H}" role="img" aria-label="Storico ritardi degli ultimi 30 giorni">
        <text x="0" y="9" class="g-asse">min</text>${[0, 5, 10, 15].map((v) => `<line x1="22" x2="${L}" y1="${zero - v * scala}" y2="${zero - v * scala}" class="${v ? 'g-griglia' : 'g-zero'}"/><text x="0" y="${zero - v * scala + 3}" class="g-asse">${v}</text>`).join('')}${barre}${linea}${etichette}</svg>`;
  }

  // Statistiche della tratta del passeggero: il ritardo all'arrivo dove scende
  function apriStatistiche(t) {
    const { f, chiudi } = apriFoglio(`
        <div class="stat-testa"><h2><span>Statistiche</span> <span translate="no">${esc(t.categoria)} ${esc(t.numero)}</span></h2><p class="muto"><span translate="no">${esc(t.da)}</span> → <span translate="no">${esc(t.a)}</span></p></div>
        <div id="stat-corpo"><p class="muto" style="text-align:center;margin:28px 0">Caricamento…</p></div>
        <button class="btn btn-terziario" data-chiudi>Chiudi</button>`);
    f.querySelector('.card').classList.add('foglio-stat');
    f.querySelector('[data-chiudi]').addEventListener('click', () => chiudi(false));
    const disegnaStat = (dati) => {
      const box = f.querySelector('#stat-corpo');
      if (!box) return;
      const usa = dati.corse.length ? dati : datiEsempio(t);
      const serie = serieStazione(usa, t.a, 'arrivo');
      const avviso = usa.esempio
        ? `<div class="esempio-stat">${ico('info')}<span><b>Dati di esempio</b><span>Lo storico vero di questo treno si sta raccogliendo: ogni giorno l'app salva i ritardi reali e questi numeri vengono sostituiti.</span></span></div>`
        : `<p class="nota-stat">${ico('info')}<span><span>Ritardi reali raccolti dall'app da ViaggiaTreno.</span> <span>Giorni raccolti:</span> <b>${serie.length} / 30</b></span></p>`;
      box.innerHTML = `
        ${avviso}
        <div class="card stat-card">
          <h3>Distribuzione dei ritardi</h3><p class="muto">Ultimi 30 giorni · ritardo in arrivo</p>
          ${distribuzione(serie).map((x) => `<div class="riga-dist"><span>${esc(x.n)}</span><span class="barra-dist"><i class="d-${x.k}" style="width:${x.p}%"></i></span><b>${x.p}%</b></div>`).join('')}
        </div>
        <div class="card stat-card">
          <h3>Storico dei ritardi</h3><p class="muto">Ultimi 30 giorni · ritardo in arrivo</p>
          ${graficoStorico(serie)}
          <p class="leggenda-g"><i></i>Media degli ultimi 14 giorni</p>
        </div>`;
    };
    statTreno(t.numero).then(disegnaStat).catch(() => disegnaStat({ corse: [] }));
  }

  function paginaSoluzione() {
    const sel = soluzioneAperta();
    if (!sel) { vai('home'); return; }
    const { soluzione: s, data } = sel;
    const prova = eProva(s);
    const salvati = leggiViaggi();
    const id = idSoluzione(s, data);
    const giaSalvato = sel.salvato || salvati.find((v) => v.id === id) || (prova && salvati.find((v) => v.id === ID_VIAGGIO));
    const primo = s.tratti[0];
    const ultimo = s.tratti[s.tratti.length - 1];
    const kDa = chiaveStazione(primo.da);
    const kA = chiaveStazione(ultimo.a);
    const testaStazione = (k, nome, cosa) => (k ? `
        <button class="testa-st" data-stazione="${esc(k)}">
          <span class="nome-ts"><small>${cosa}</small><b translate="no">${esc(nome)}</b>${ico('avanti')}</span>
          ${fotoStazione(k, 'sfumata')}
        </button>` : '');
    caricaVivo(s.tratti, data);
    const V = contestoViaggio(s, data, false);
    const orarioRit = (min, r) => `<b>${daMinuti(min)}${ritHtml(r)}</b>`;
    const trattoHtml = (t, i) => `
        <div class="card tratto-c">
          <div class="riga-tc">${sigla(t)}<span class="verso-tc">per ${esc(t.capolinea)}</span><span class="durata-tc">${durataTesto(t.arrivo - t.partenza)}</span></div>
          <div class="punto-tc">${orarioRit(t.partenza, ritardoVivo(t, t.da, 'partenza', data))}<span translate="no">${esc(t.da)}</span>${boxBin(binario(t, t.da, 'partenza', data))}</div>
          <div class="punto-tc secondo">${orarioRit(t.arrivo, ritardoVivo(t, t.a, 'arrivo', data))}<span translate="no">${esc(t.a)}</span>${boxBin(binario(t, t.a, 'arrivo', data))}</div>
          ${t.regionale ? '' : `<p class="nota-tc">${ico('info')}<span>${esc(t.nome_categoria)}: serve un biglietto con prenotazione del posto. Il biglietto regionale non è valido.</span></p>`}
          ${pillaStatHtml(t, i)}
          <button type="button" class="apri-fermate" data-tratto="${i}">${ico('percorso')}<span>Posizione e fermate del treno</span>${ico('avanti')}</button>
        </div>`;
    let corpo = trattoHtml(primo, 0);
    s.cambi.forEach((c, i) => { corpo += (i === 0 ? cambioHtml(V) + avvisaHtml(V) + treniSuccessiviHtml(V) : '') + trattoHtml(s.tratti[i + 1], i + 1); });
    const nelViaggio = paginaCorrente === 'viaggio';
    const idAvvisi = giaSalvato ? giaSalvato.id : prova ? ID_VIAGGIO : id;
    // Quanto manca alla partenza e all'arrivo (solo per i viaggi di oggi)
    const rP = ritardoVivo(primo, primo.da, 'partenza', data);
    const oraP = s.partenza + (rP && rP.rit > 0 ? rP.rit : 0);
    const oraA = s.arrivo + V.ritFinale;
    const mP = traQuanto(data, oraP);
    const mA = traQuanto(data, oraA);
    const statoPartenza = mP === null ? `Treno in partenza alle ${daMinuti(oraP)}`
      : mP > 0 ? (mP <= 240 ? `Partenza tra ${durataTesto(mP)}` : `Treno in partenza alle ${daMinuti(oraP)}`)
        : mA > 0 ? 'Treno partito' : 'Viaggio concluso';
    const statoArrivo = mA === null || mA > 240 ? `Arrivo alle ${daMinuti(oraA)}` : mA > 0 ? `Arrivo tra ${durataTesto(mA)}` : 'Treno arrivato';
    const arrivato = mA !== null && mA <= 0;
    const partito = mP !== null && mP <= 0;
    mostra(`
      <button class="indietro" data-torna>${ico('indietro')}${nelViaggio ? 'I miei viaggi' : 'Risultati'}</button>
      <div class="testa-viaggio centro">
        <h1>${esc(giornoTitolo(data))}</h1>
        <p class="muto">${durataTesto(s.durata)} · ${s.cambi.length ? (s.cambi.length === 1 ? '1 cambio' : `${s.cambi.length} cambi`) : 'Diretto'}</p>
      </div>
      ${testaStazione(kDa, primo.da, 'Partenza')}
      <div class="card partenza-tc">
        <p class="muto">${ico('partenza')}<span>Partenza da ${esc(primo.da)}</span></p>
        <div class="riga-bin"><p class="grande-tc ${partito ? 'spento' : ''}">${statoPartenza}</p>${boxBin(binario(primo, primo.da, 'partenza', data))}</div>
      </div>
      ${corpo}
      <div class="card partenza-tc arrivo-tc arrivo-blu ${arrivato ? 'arrivato' : ''}">
        <p class="muto">${ico('arrivo')}<span>Arrivo a ${esc(ultimo.a)}</span></p>
        <div class="riga-bin"><p class="grande-tc">${statoArrivo}</p>${boxBin(binario(ultimo, ultimo.a, 'arrivo', data))}</div>
      </div>
      ${testaStazione(kA, ultimo.a, 'Arrivo')}
      ${sezioneBiglietto(V)}
      ${azioniViaggioHtml(s)}
      <p class="piccolo" style="text-align:left">Orario ufficiale Trenitalia (dati aperti). Ritardi, posizione e binari del giorno da ViaggiaTreno; negli altri giorni i binari sono indicativi e vanno verificati sui monitor della stazione.</p>
      <div class="${nelViaggio ? 'fondo-azione' : 'barra-azione'}">
        ${nelViaggio
          ? `<button class="btn btn-distruttivo-tenue" id="rimuovi-sol">${ico('cestino')}Rimuovi dai miei viaggi</button>`
          : giaSalvato
            ? `<button class="btn btn-conferma" id="apri-salvato">${ico('spunta')}Viaggio salvato · Apri</button>`
            : `<button class="btn btn-primario" id="aggiungi-sol">${ico('piu')}Aggiungi viaggio</button>`}
      </div>`);
    collegaAzioniViaggio(s, data, idAvvisi);
    collegaSezioneBiglietto(V, nelViaggio ? 'viaggio' : 'soluzione');
    schermo.querySelector('[data-torna]').addEventListener('click', () => vai(nelViaggio ? 'viaggi' : 'soluzioni'));
    collegaStazioni(schermo);
    schermo.querySelectorAll('[data-tratto]').forEach((b) => b.addEventListener('click', () => apriFermateTratto(s.tratti[+b.dataset.tratto], data)));
    riempiPille(schermo, s.tratti);
    const bAvv = $('avvisa');
    if (bAvv) bAvv.addEventListener('click', () => apriConferma(prova ? undefined : ctxAvviso(s)));
    const bAnn = $('annulla');
    if (bAnn) bAnn.addEventListener('click', async () => {
      bAnn.disabled = true;
      if (leggiCoda()) { scriviCoda(null); notifica('info', 'Richiesta annullata', 'Non la manderemo al capotreno.'); ultimaFirma = ''; disegna(); return; }
      try { await chiama('annulla', { vid }); notifica('info', 'Richiesta annullata', 'Il capotreno è stato informato dell\'annullamento.'); } catch (e) { toast('errore', 'Non riesco ad annullare', e.message); }
      aggiorna(true);
    });
    const agg = $('aggiungi-sol');
    if (agg) agg.addEventListener('click', () => {
      vibra(20);
      if (prova) { salvaViaggio(sel.codice || null); appenaSalvato = false; vai('viaggio'); dopoAggiunta(s, data, ID_VIAGGIO); return; }
      const l = leggiViaggi().filter((v) => v.id !== id);
      l.unshift({ id, soluzione: s, data, aggiunto_il: new Date().toISOString() });
      salvaViaggi(l);
      scrivi('coinc_viaggio_aperto', id);
      notifica('ok', 'Viaggio salvato', 'Il viaggio è disponibile in "I miei viaggi".');
      vai('viaggio');
      dopoAggiunta(s, data, id);
    });
    const ap = $('apri-salvato');
    if (ap) ap.addEventListener('click', () => { scrivi('coinc_viaggio_aperto', giaSalvato.id); vai('viaggio'); });
    const rim = $('rimuovi-sol');
    if (rim) rim.addEventListener('click', async () => {
      const si = await chiediConferma({ icona: 'cestino', titolo: 'Rimuovere il viaggio?', testo: 'Il viaggio sarà tolto da "I miei viaggi".', si: 'Rimuovi', classeSi: 'btn-distruttivo' });
      if (!si) return;
      rimuoviViaggio(sel.salvato.id);
      vai('viaggi');
    });
  }

  // ---------- Azioni del viaggio: ritorno, calendario, avvisi, condividi ----------
  const hhmm = (m) => `${String(Math.floor(((m % 1440) + 1440) % 1440 / 60)).padStart(2, '0')}:${String(((m % 60) + 60) % 60).padStart(2, '0')}`;
  // Il viaggio di prova (16955 + 3963) di un giorno, come soluzione degli orari
  function soluzioneProva(data) {
    if (!TR || !TR.inOrario(daIso(data))) return null;
    return TR.giornata(D.viaggio.treni[0].da, D.viaggio.treni[1].a, daIso(data), { cambioMin: 3 }).find(eProva) || null;
  }
  const avvisiAttivi = (idv) => leggi(`coinc_avvisi_${idv}`) === '1' && pushSupportato() && Notification.permission === 'granted';
  function azioniViaggioHtml(s) {
    const ab = s && leggiAbituali()[s.id];
    const tasto = (az, icona, testo) => `<button class="tasto-az" data-az="${az}">${ico(icona)}<span>${testo}</span></button>`;
    return `<button class="card avvisi-az ${ab ? 'attivi' : ''}" data-az="abituale">
        <span class="ic-az">${ico('campana')}</span>
        <span class="t-az"><b>Fai spesso questa tratta?</b><small>${ab ? `<span>Notifiche attive:</span> <span translate="no">${esc(giorniTesto(ab.giorni))} · ${ora(ab.ora)}</span>` : 'Attiva le notifiche e scegli giorni e orario'}</small></span>
        ${ico('avanti')}
      </button>
      <div class="griglia-az">
        ${tasto('ritorno', 'scambia', 'Ritorno')}
        ${tasto('calendario', 'calendario', 'Calendario')}
        ${tasto('condividi', 'condividi', 'Condividi')}
      </div>`;
  }
  function righeViaggio(s) {
    return s.tratti.map((t) => {
      const b1 = binarioDi(t.numero, t.da);
      const b2 = binarioDi(t.numero, t.a);
      return `${t.categoria} ${t.numero}: ${daMinuti(t.partenza)} ${t.da}${b1 ? ` (${T('Binario')} ${b1})` : ''} → ${daMinuti(t.arrivo)} ${t.a}${b2 ? ` (${T('Binario')} ${b2})` : ''}`;
    });
  }
  function collegaAzioniViaggio(s, data, idv) {
    if (!s) return;
    const primo = s.tratti[0];
    const ultimo = s.tratti[s.tratti.length - 1];
    const fai = {
      abituale: () => apriAbituale(s, data, idv),
      ritorno: () => {
        const r = leggiRicercaTreni();
        const x = { ...r, da: ultimo.a, a: primo.da, via: '', data, ora: hhmm(s.arrivo + 30), arrivo: false };
        salvaRicercaTreni(x);
        aggiungiRecente(x);
        scrivi('coinc_inizio_soluzioni', '');
        vai('soluzioni');
      },
      calendario: () => {
        const z = (min) => istanteRoma(data, min).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
        const tx = (t) => String(t).replace(/([,;\\])/g, '\\$1');
        const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//DE CIA//Coincidenze//IT', 'BEGIN:VEVENT',
          `UID:${idSoluzione(s, data)}@coincidenze`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`,
          `DTSTART:${z(s.partenza)}`, `DTEND:${z(s.arrivo)}`,
          `SUMMARY:${tx(`${primo.da} → ${ultimo.a} · ${s.tratti.map((t) => `${t.categoria} ${t.numero}`).join(' + ')}`)}`,
          `DESCRIPTION:${tx(righeViaggio(s).join('\n')).replace(/\n/g, '\\n')}`,
          `LOCATION:${tx(T(`Stazione di ${primo.da}`))}`,
          'BEGIN:VALARM', 'TRIGGER:-PT15M', 'ACTION:DISPLAY', `DESCRIPTION:${tx(`${primo.da} → ${ultimo.a}`)}`, 'END:VALARM',
          'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
        const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = `viaggio-${data}.ics`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
        toast('ok', 'Evento del calendario pronto', 'Aprire il file per aggiungere il viaggio al calendario.');
      },
      condividi: async () => {
        const testo = `${primo.da} → ${ultimo.a}, ${giornoTesto(data)}\n${righeViaggio(s).join('\n')}`;
        if (navigator.share) { try { await navigator.share({ title: `${primo.da} → ${ultimo.a}`, text: testo }); } catch (e) { /* annullato */ } return; }
        try { await navigator.clipboard.writeText(testo); toast('ok', 'Copiato', 'Il viaggio è stato copiato negli appunti.'); } catch (e) { window.prompt('Copia:', testo); }
      },
    };
    schermo.querySelectorAll('[data-az]').forEach((b) => b.addEventListener('click', () => { vibra(6); fai[b.dataset.az](); }));
  }

  // Fermate di un treno qualsiasi (dagli orari della tratta), con le stazioni di salita e discesa
  // e, se il treno è di oggi, la posizione in questo momento (si aggiorna da sola)
  function apriFermateTratto(t, data) {
    const { f, chiudi } = apriFoglio(`
        <h2 style="margin-bottom:2px" translate="no">${esc(t.nome_categoria)} ${esc(t.numero)}</h2>
        <p class="muto" style="margin:0 0 10px"><span translate="no">${esc(t.origine)}</span> → <span translate="no">${esc(t.capolinea)}</span></p>
        <div id="posizione-f"></div>
        <div class="scorri-f"></div>
        <p class="piccolo" style="text-align:left" id="fonte-f"></p>
        <button class="btn btn-terziario" data-chiudi>Chiudi</button>`);
    const disegnaF = () => {
      if (!f.isConnected) { alNuovoVivo = null; return; }
      caricaVivo([t], data);
      const st = posizioneTreno(t, data);
      f.querySelector('#posizione-f').innerHTML = `<div class="dove-ora">${ico('treno')}<span><b>Dove si trova adesso</b><span>${esc(st.dove)}</span></span>${ritHtml(st.ritardo)}</div>`;
      f.querySelector('.scorri-f').innerHTML = lineaFermateHtml(st, (i) => {
        const x = t.fermate[i];
        return { classe: x.mia ? 'mia' : '', sotto: x.salita ? '<span class="tag-f">Salita</span>' : x.discesa ? '<span class="tag-f">Discesa</span>' : '' };
      });
      f.querySelector('#fonte-f').textContent = st.reale ? 'Posizione e ritardo reali da ViaggiaTreno.' : 'Posizione stimata dall\'orario ufficiale Trenitalia (dati aperti).';
    };
    disegnaF();
    alNuovoVivo = disegnaF;
    f.querySelector('[data-chiudi]').addEventListener('click', () => chiudi(false));
    const qui = f.querySelector('.treno-ora') || f.querySelector('li.qui') || f.querySelector('li.mia');
    if (qui) setTimeout(() => qui.scrollIntoView({ block: 'center', behavior: 'smooth' }), 250);
  }
  // Dove si trova un treno qualsiasi: fermate già fatte (dai dati reali o dall'orario) e quanto manca alla prossima
  function posizioneTreno(t, data) {
    const d = vivoDi(t.numero, data);
    const oggi = data === isoOggi();
    const n = t.fermate.length;
    const primo = (a, b) => (a != null ? a : b);
    const fermate = t.fermate.map((x) => [x.nome, daMinuti(x.salita ? x.partenza : primo(x.arrivo, x.partenza)).replace('.', ':')]);
    const reale = Boolean(d && (d.partito || d.soppresso));
    const rit = reale ? d.ritardo : 0;
    const dati = t.fermate.map((x) => (reale ? d.fermate.find((y) => stessaStazione(y[0], x.nome)) : null));
    const arrivi = t.fermate.map((x, i) => primo(x.arrivo, x.partenza) + (dati[i] && dati[i][1] != null ? dati[i][1] : Math.max(rit, 0)));
    const partenze = t.fermate.map((x, i) => primo(x.partenza, x.arrivo) + (dati[i] && dati[i][2] != null ? dati[i][2] : Math.max(rit, 0)));
    const adesso = oggi ? oraRoma() : -1;
    let ultima = -1;
    if (reale) dati.forEach((y, i) => { if (y && (y[1] != null || y[2] != null)) ultima = i; });
    else if (oggi) arrivi.forEach((o, i) => { if ((i ? o : partenze[0]) <= adesso) ultima = i; });
    const fermo = ultima >= 0 && ultima < n - 1 && (reale ? Boolean(dati[ultima] && dati[ultima][2] == null) : adesso < partenze[ultima]);
    const tra = ultima >= 0 && ultima < n - 1 && !fermo;
    const avanti = tra ? Math.max(0.08, Math.min(0.92, (adesso - partenze[ultima]) / Math.max(1, arrivi[ultima + 1] - partenze[ultima]))) : 0;
    let dove;
    if (d && d.soppresso) dove = 'Il treno è soppresso.';
    else if (!oggi || ultima < 0) dove = `Non è ancora partito. Parte da ${t.fermate[0].nome} alle ${daMinuti(partenze[0])}.`;
    else if (ultima >= n - 1) dove = `È arrivato a ${t.fermate[n - 1].nome}.`;
    else if (fermo) dove = `È fermo a ${t.fermate[ultima].nome}.`;
    else dove = `Tra ${t.fermate[ultima].nome} e ${t.fermate[ultima + 1].nome}.`;
    const orari = t.fermate.map((x, i) => (x.salita ? partenze[i] : arrivi[i]));
    return { fermate, orari, ultima, tra, avanti, rit: reale && rit > 0 ? rit : 0, dove, reale, ritardo: d && d.soppresso ? { soppresso: true } : reale ? { rit } : null };
  }

  // ---------- Pagina della stazione: foto, mappa, partenze e arrivi ----------
  let tabStazione = 'partenze';
  let giaPartitiAperti = false;
  const suIphone = () => /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
  // Link che aprono proprio l'app Mappe del telefono (su iPhone "maps://", altrove Google Maps).
  // "Indicazioni" parte dalla posizione attuale del telefono (geolocalizzata da Mappe).
  function linkMappe(s) {
    const nome = encodeURIComponent(`Stazione di ${s.nome}`);
    const ll = `${s.lat},${s.lon}`;
    return suIphone()
      ? { vedi: `maps://?q=${nome}&ll=${ll}&z=17`, strada: `maps://?daddr=${ll}&dirflg=w`, altra: `https://www.google.com/maps/search/?api=1&query=${s.lat}%2C${s.lon}`, nomeAltra: 'Google Maps' }
      : { vedi: `https://www.google.com/maps/search/?api=1&query=${s.lat}%2C${s.lon}`, strada: `https://www.google.com/maps/dir/?api=1&destination=${s.lat}%2C${s.lon}&travelmode=walking`, altra: `https://maps.apple.com/?q=${nome}&ll=${ll}&z=17`, nomeAltra: 'Mappe Apple' };
  }
  // Le app (maps://) si aprono nella stessa finestra; i siti in una nuova
  const bersaglio = (u) => (/^https?:/.test(u) ? ' target="_blank" rel="noopener"' : '');
  // Mappa vera e gratuita: OpenStreetMap (nessuna chiave, nessun costo), si sposta e si ingrandisce
  // con le dita grazie a Leaflet (libreria libera, in app/vendor/leaflet). Finché Leaflet non è
  // pronto (o senza rete) si vedono i riquadri fissi di OpenStreetMap intorno alla stazione.
  // Prima usavamo CARTO, che ora chiede una chiave a pagamento ("API KEY REQUIRED").
  const TESSERE_OSM = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
  const CREDITI_OSM = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
  function mappaHtml(s) {
    const z = 16;
    const n = 2 ** z;
    const px = ((s.lon + 180) / 360) * n * 256;
    const lat = (s.lat * Math.PI) / 180;
    const py = ((1 - Math.log(Math.tan(lat) + 1 / Math.cos(lat)) / Math.PI) / 2) * n * 256;
    const cx = Math.floor(px / 256);
    const cy = Math.floor(py / 256);
    let riquadri = '';
    for (let dx = -2; dx <= 2; dx += 1) {
      for (let dy = -1; dy <= 1; dy += 1) {
        const x = cx + dx;
        const y = cy + dy;
        riquadri += `<img src="${TESSERE_OSM.replace('{z}', z).replace('{x}', x).replace('{y}', y)}" alt="" loading="lazy" style="left:calc(50% + ${Math.round(x * 256 - px)}px);top:calc(50% + ${Math.round(y * 256 - py)}px)">`;
      }
    }
    return `<div class="mappa-tessere" data-mappa-lat="${s.lat}" data-mappa-lon="${s.lon}" data-mappa-nome="${esc(s.nome)}" role="img" aria-label="Mappa della stazione di ${esc(s.nome)}">
        ${riquadri}
        ${spilloHtml(s.nome)}
        <span class="crediti-mappa" translate="no">© OpenStreetMap</span>
      </div>`;
  }
  const spilloHtml = (nome) => `<span class="spillo"><span class="testa-sp">${ico('treno')}</span><span class="nome-sp" translate="no">${esc(nome)}</span></span>`;

  // Carica Leaflet solo quando serve (la prima volta che si apre una stazione)
  let leafletPronto = null;
  function caricaLeaflet() {
    if (window.L) return Promise.resolve(window.L);
    if (leafletPronto) return leafletPronto;
    leafletPronto = new Promise((ok, ko) => {
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = '/app/vendor/leaflet/leaflet.css';
      document.head.appendChild(css);
      const js = document.createElement('script');
      js.src = '/app/vendor/leaflet/leaflet.js';
      js.onload = () => (window.L ? ok(window.L) : ko(new Error('Leaflet')));
      js.onerror = () => { leafletPronto = null; ko(new Error('Leaflet')); };
      document.head.appendChild(js);
    });
    return leafletPronto;
  }
  function attivaMappe(radice) {
    const box = radice.querySelector('[data-mappa-lat]');
    if (!box) return;
    caricaLeaflet().then((L) => {
      if (!box.isConnected) return;
      const centro = [+box.dataset.mappaLat, +box.dataset.mappaLon];
      const div = document.createElement('div');
      div.className = 'mappa-viva';
      box.appendChild(div);
      const mappa = L.map(div, { center: centro, zoom: 16, zoomControl: true, attributionControl: true, scrollWheelZoom: false, tap: false });
      mappa.attributionControl.setPrefix(false).setPosition('bottomleft');
      L.tileLayer(TESSERE_OSM, { maxZoom: 19, attribution: CREDITI_OSM, crossOrigin: false })
        .on('load', () => box.classList.add('viva'))
        .addTo(mappa);
      L.marker(centro, {
        icon: L.divIcon({ className: 'spillo-l', html: spilloHtml(box.dataset.mappaNome), iconSize: [0, 0], iconAnchor: [0, 0] }),
        keyboard: false,
      }).addTo(mappa);
      if (posizione) {
        L.marker([posizione.lat, posizione.lon], { icon: L.divIcon({ className: 'io-l', html: '<span class="io-mappa"></span>', iconSize: [0, 0] }), keyboard: false, interactive: false }).addTo(mappa);
      }
      setTimeout(() => mappa.invalidateSize(), 300);
    }).catch(() => { /* resta la mappa fissa */ });
  }

  function paginaStazione(k) {
    const s = STAZ()[k];
    if (!s) { vai(casa()); return; }
    const oggi = new Date();
    const adesso = oraRoma();
    const righe = TR && TR.inOrario(oggi) ? TR.tabellone(s.nome, oggi, tabStazione) : [];
    const passati = righe.filter((x) => x.ora < adesso - 2);
    const prossimi = righe.filter((x) => x.ora >= adesso - 2);
    const altreDellaTratta = Object.values(STAZ()).map((x) => x.nome).filter((n) => n !== s.nome);
    const ritProva = stato && stato.viaggio && stato.viaggio.ritardo_min ? stato.viaggio.ritardo_min : 0;
    const riga = (x, i) => {
      // per le partenze: si ferma in un'altra stazione della tratta? (utile a chi fa il nostro viaggio)
      const dopo = tabStazione === 'partenze' ? x.tratto.fermate.find((f) => f.mia && !f.salita && altreDellaTratta.includes(f.nome)) : null;
      const rit = x.numero === D.viaggio.treni[0].numero && ritProva ? `<span class="pillola rossa">+${ritProva} min</span>` : '';
      return `<button class="riga-tab" data-riga="${i}" style="--i:${Math.min(i, 12)}">
          <b class="ora-tab">${daMinuti(x.ora)}</b>
          <span class="corpo-tab">
            <span class="linea-tab">${sigla(x)}<span class="dir-tab">${tabStazione === 'partenze' ? `→ <span translate="no">${esc(x.verso)}</span>` : `da <span translate="no">${esc(x.da)}</span>`}</span></span>
            ${dopo ? `<small>Ferma a ${esc(dopo.nome)} alle ${daMinuti(dopo.arrivo)}</small>` : ''}
          </span>
          ${rit}${boxBin(binarioDi(x.numero, s.nome))}
        </button>`;
    };
    const tutte = [...passati, ...prossimi];
    const mostraRighe = (giaPartitiAperti ? tutte : prossimi);
    const offset = giaPartitiAperti ? 0 : passati.length;
    const m = linkMappe(s);
    mostra(`
      <button class="indietro" data-torna hidden>${ico('indietro')}Indietro</button>
      <div class="eroe-st">
        ${fotoStazione(k, 'grande')}
        <div class="nome-eroe"><small>${esc(s.ruolo)}</small><h1 translate="no">${esc(s.nome)}</h1></div>
      </div>
      ${s.foto_crediti ? `<a class="crediti-foto" href="${esc(s.foto_link || '#')}" target="_blank" rel="noopener">${esc(s.foto_crediti)}</a>` : ''}
      <div class="mappa-st">
        ${mappaHtml(s)}
        <a class="apri-mappe" href="${esc(m.vedi)}"${bersaglio(m.vedi)}>${ico('esterno')}Apri in Mappe</a>
      </div>
      <a class="btn btn-primario indicazioni" href="${esc(m.strada)}"${bersaglio(m.strada)}>${ico('navigazione')}Indicazioni a piedi dalla posizione attuale</a>
      <p class="luogo-st">${ico('posizione')}<span><span translate="no">${esc(s.luogo)}</span>${posizione ? `<small class="dist-st">${kmTesto(distanzaKm(posizione, s))} dalla posizione attuale</small>` : ''}</span><a href="${esc(m.altra)}" target="_blank" rel="noopener">${m.nomeAltra}</a></p>
      <div class="segmenti" role="group" aria-label="Partenze o arrivi" style="margin-top:18px">
        <button type="button" data-tab="partenze" aria-pressed="${tabStazione === 'partenze'}">Partenze</button>
        <button type="button" data-tab="arrivi" aria-pressed="${tabStazione === 'arrivi'}">Arrivi</button>
      </div>
      ${passati.length && !giaPartitiAperti ? `<button class="altri-t" id="gia-partiti">${ico('su')}${tabStazione === 'partenze' ? `Treni già partiti oggi (${passati.length})` : `Treni già arrivati oggi (${passati.length})`}</button>` : ''}
      <div class="tabellone">${mostraRighe.length ? mostraRighe.map((x, i) => riga(x, i + offset)).join('') : `<p class="muto" style="padding:14px 4px">${TR && !TR.inOrario(oggi) ? 'Orario di oggi non disponibile.' : tabStazione === 'partenze' ? 'Nessun altro treno in partenza oggi.' : 'Nessun altro treno in arrivo oggi.'}</p>`}</div>
      <p class="piccolo" style="text-align:left;margin-top:12px">Oggi, orario programmato: orario ufficiale Trenitalia (dati aperti). Ritardi in tempo reale non disponibili nel prototipo. Binari indicativi, da verificare sui monitor della stazione.</p>
      ${s.nota_orari ? `<p class="piccolo" style="text-align:left">${esc(s.nota_orari)}</p>` : ''}`);
    const torna = schermo.querySelector('[data-torna]');
    torna.addEventListener('click', () => { if (history.length > 1) history.back(); else vai(casa()); });
    attivaMappe(schermo);
    schermo.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => {
      if (tabStazione === b.dataset.tab) return;
      tabStazione = b.dataset.tab;
      giaPartitiAperti = false;
      vibra(4);
      ultimaFirma = '';
      disegna(true);
    }));
    const gp = $('gia-partiti');
    if (gp) gp.addEventListener('click', () => { giaPartitiAperti = true; disegna(true); });
    schermo.querySelectorAll('[data-riga]').forEach((b) => b.addEventListener('click', () => apriFermateTratto(tutte[+b.dataset.riga].tratto)));
  }

  // ---------- I miei viaggi ----------
  function paginaViaggi() {
    const chiave = (v) => { const { s, data } = solDelViaggio(v); return `${data} ${String(s.partenza).padStart(4, '0')}`; };
    // I viaggi conclusi non si mostrano: interessano solo quello in corso e i prossimi
    const l = leggiViaggi().filter((v) => !viaggioFinito(v)).sort((a, b) => (chiave(a) < chiave(b) ? -1 : 1));
    const inCorso = l.filter(viaggioInCorso);
    const prossimi = l.filter((v) => !viaggioInCorso(v));
    mostra(`
      <h1>I miei viaggi</h1>
      ${l.length
        ? `<p class="muto">Per eliminare un viaggio, scorrere la scheda verso sinistra.</p>
           ${inCorso.length ? `<h2 class="titolo-v2 ora-v2"><i></i>Viaggio in corso</h2>${inCorso.map(cardViaggio).join('')}` : ''}
           ${prossimi.length ? `<h2 class="titolo-v2 dopo-v2">Prossimi viaggi</h2>${prossimi.map(cardViaggio).join('')}` : ''}
           <a class="btn btn-secondario" href="#home">${ico('cerca')}Aggiungi un viaggio</a>`
        : `<div class="vuoto"><div class="icona-vuoto">${ico('biglietto')}</div><p class="sottotitolo" style="margin:0 0 4px;color:var(--testo)">Nessun viaggio in programma</p><p class="muto">I viaggi si aggiungono dalla Home, con il numero del treno oppure con partenza e destinazione.</p></div>
           <a class="btn btn-primario" href="#home">${ico('cerca')}Cerca un viaggio</a>`}`);
    collegaCard();
  }

  // ---------- Il biglietto del viaggio: prezzo, validità, rimborso ----------
  const minuti = (hm) => { const [h, m] = String(hm).replace('.', ':').split(':').map(Number); return h * 60 + m; };
  const daMinuti = (t) => `${Math.floor(t / 60) % 24}.${String(t % 60).padStart(2, '0')}`;
  const euro = (n) => n.toLocaleString(LOC, { style: 'currency', currency: 'EUR' });
  const BV = () => D.biglietto_viaggio;
  // Il biglietto di carta vale 4 ore dalla convalida (se convalidato poco prima della partenza)
  const valeFino = (V) => V.s.partenza + BV().ore_validita * 60;
  // Rimborso per ritardo del treno regionale, sul MIO biglietto (regole lette su trenitalia.com)
  function esitoRimborso(V, p) {
    const r = V.ritFinale;
    if (r < 60) return { si: false, perche: r ? `Ritardo previsto all'arrivo: ${r} min. L'indennizzo parte da 60 minuti.` : 'Per ora nessun ritardo all\'arrivo: l\'indennizzo parte da 60 minuti.' };
    if (!p) return { si: false, perche: `Ritardo di ${r} min all'arrivo: per sapere se spetta l'indennizzo occorre scrivere il prezzo del biglietto.` };
    if (r >= 120 && p >= 8) return { si: true, quanto: euro(p * 0.5), perche: `Ritardo di ${r} min all'arrivo: spetta il 50% del prezzo del biglietto.` };
    if (p >= 16) return { si: true, quanto: euro(p * 0.25), perche: `Ritardo di ${r} min all'arrivo: spetta il 25% del prezzo del biglietto.` };
    return { si: false, perche: `Ritardo di ${r} min, ma con un biglietto da ${euro(p)} l'indennizzo non spetta (serve un biglietto da almeno 8 € e 120 minuti, o da 16 € e 60 minuti).` };
  }

  // ---------- Il mio biglietto: cosa permette di fare ----------
  const tipoBiglietto = () => (leggi('coinc_tipo_biglietto') === 'digitale' ? 'digitale' : 'carta');
  const COMPRA = 'Un nuovo biglietto si compra in biglietteria, alle macchinette self-service o sull\'app dell\'impresa ferroviaria.';
  // Il mio biglietto vale anche su un altro treno? { vale, testo }
  function valeSuAltroTreno(V, tipo, alt) {
    const oltre = daMinuti(valeFino(V));
    if (V.s.tratti.some((t) => !t.regionale && t.regionale !== undefined)) {
      return V.rit1 > 0 || V.persa ? { vale: true, testo: 'Coincidenza persa per il ritardo del treno: mostrare il biglietto al capotreno prima di salire.' }
        : { vale: false, testo: 'Il biglietto con prenotazione vale solo per il treno e il posto indicati.' };
    }
    if (alt && !alt.regionale) return { vale: false, testo: 'Questo treno richiede la prenotazione del posto: il biglietto regionale non è valido.' };
    if (tipo === 'carta') {
      if (!alt) return { vale: true, testo: `Sì, sui treni regionali fino alle ${oltre} (4 ore dalla convalida).` };
      return alt.arrivo <= valeFino(V)
        ? { vale: true, testo: `Il biglietto di carta vale 4 ore dalla convalida, fino alle ${oltre}. Questo treno arriva alle ${daMinuti(alt.arrivo)}.` }
        : { vale: false, testo: `Il biglietto di carta vale fino alle ${oltre}, ma questo treno arriva alle ${daMinuti(alt.arrivo)}.` };
    }
    return V.cambio && (V.rit1 > 0 || V.persa)
      ? { vale: true, testo: 'Se la coincidenza si perde per il ritardo del primo treno, si può proseguire con il treno successivo: mostrare il biglietto al capotreno prima di salire.' }
      : { vale: false, testo: 'Il biglietto digitale vale solo per i treni scelti. Senza un ritardo del primo treno, per un altro treno ne serve uno nuovo.' };
  }
  function sezioneBiglietto(V, extra) {
    const tipo = tipoBiglietto();
    const treni = V.s.tratti.map((t) => t.numero).join(' + ');
    const altro = valeSuAltroTreno(V, tipo, null);
    const riga = (si, titolo, testo) => `<li class="${si ? 'si' : 'no'}">${ico(si ? 'spunta' : 'x')}<span><b>${titolo}</b><span>${testo}</span></span></li>`;
    const n = V.alternative.length;
    return `<p class="etichetta-sezione">Il mio biglietto</p>
      <div class="card biglietto-c" data-tour="sezioni">
        ${extra || ''}
        <h2 class="titolo-b">Validità del mio biglietto</h2>
        <div class="segmenti" role="group" aria-label="Tipo di biglietto">
          ${[['carta', 'Di carta'], ['digitale', 'Digitale']].map(([k, t]) => `<button type="button" data-tipo-b="${k}" aria-pressed="${k === tipo}">${t}</button>`).join('')}
        </div>
        <ul class="cosa-b">
          ${riga(true, 'Questo viaggio', tipo === 'carta' ? `Va convalidato prima di salire. Se convalidato alla partenza, vale fino alle ${daMinuti(valeFino(V))}.` : `Vale per i treni ${esc(treni)}. Non va convalidato.`)}
          ${riga(altro.vale, `Un altro treno per ${esc(V.a)}`, altro.testo)}
        </ul>
        ${altro.vale ? '' : `<div class="compra-b">${ico('biglietto')}<span><b>Occorre un nuovo biglietto</b><span>${COMPRA}</span></span></div>`}
        <button type="button" class="tasto-alt${V.rischio ? ' attivo' : ''}" id="apri-alt">
          <span class="ic-ta">${ico('percorso')}</span>
          <span class="t-ta"><b>Treni alternativi</b><small>${V.rischio && V.cambio ? 'Coincidenza a rischio: treni successivi' : n ? `${n === 1 ? '1 treno' : `${n} treni`} dopo quello previsto` : 'Nessun altro treno in questa giornata'}</small></span>
          <span class="chev-ta">${ico('avanti')}</span>
        </button>
      </div>
      <div class="azioni-viaggio due">
        <button type="button" class="azione" id="vai-rimborso">${ico('rimborso')}<span>Chiedi il rimborso<small>${V.ritFinale >= 60 ? `Ritardo di ${V.ritFinale} min` : 'Condizioni e richiesta'}</small></span></button>
        <button type="button" class="azione" id="vai-prove">${ico('documento')}<span>Prove di ritardo<small>${tutteProve().length === 1 ? '1 salvata' : tutteProve().length ? `${tutteProve().length} salvate` : 'Nessun ritardo'}</small></span></button>
      </div>`;
  }
  // da: la pagina a cui tornare dal rimborso ('viaggio' o 'soluzione')
  function collegaSezioneBiglietto(V, da) {
    schermo.querySelectorAll('[data-tipo-b]').forEach((b) => b.addEventListener('click', () => {
      scrivi('coinc_tipo_biglietto', b.dataset.tipoB);
      vibra(4);
      ultimaFirma = '';
      disegna();
    }));
    $('apri-alt').addEventListener('click', () => apriListaAlternative(V));
    $('vai-rimborso').addEventListener('click', () => { scrivi('coinc_rimborso_da', da); vai('rimborso'); });
    $('vai-prove').addEventListener('click', apriProve);
    schermo.querySelectorAll('[data-alt]').forEach((b) => b.addEventListener('click', () => apriAlternativa(V, +b.dataset.alt)));
    schermo.querySelectorAll('[data-vedi-alt]').forEach((b) => b.addEventListener('click', () => apriListaAlternative(V)));
  }

  // Il viaggio di prova come soluzione degli orari. Nei giorni in cui il 16955 non circola
  // (domenica e festivi) si usa la corsa del primo giorno utile: la prova si può fare sempre.
  function viaggioProvaSoluzione() {
    const x = soluzioneProva(isoOggi()) || (prossimaProva() || {}).s;
    if (x) return x;
    const { s } = solDelViaggio({});
    return { ...s, cambi: [{ stazione: D.viaggio.cambio, minuti: D.viaggio.cambio_min }] };
  }

  // ---------- Dettaglio del viaggio: primo treno → cambio → secondo treno ----------
  function paginaDettaglio() {
    const viaggio = viaggioAperto();
    const v = stato.viaggio;
    const [t1, t2] = D.viaggio.treni;
    const V = contestoViaggio(viaggioProvaSoluzione(), isoOggi(), true);
    const mia = V.mia;
    const B = BV();
    const trenoCard = (t, n, tipo, verso, extra) => `
        <div class="momento tocca" role="button" tabindex="0" data-fermate="${esc(t.numero)}" aria-label="Fermate del treno ${esc(t.numero)}">
          <div class="testa-m"><span class="segno">${n}</span><p class="quale">${n === 1 ? 'Primo treno' : 'Secondo treno'}</p>${extra.pill || ''}</div>
          <p class="treno-n">${siglaDa(tipo === 'Regionale' ? 'REG' : 'RV', t.numero)} <span>direzione ${esc(verso)}</span></p>
          <div class="orari3">
            <div><b>${ora(t.partenza)}</b><span>${esc(t.da)}</span>${boxBin(binarioDi(t.numero, t.da))}</div>
            <div class="tratto">${frecciaDurata(minuti(t.arrivo) - minuti(t.partenza))}</div>
            <div class="dx">${extra.arrivo || `<b>${ora(t.arrivo)}</b>`}<span>${esc(t.a)}</span>${boxBin(binarioDi(t.numero, t.a))}</div>
          </div>
          <div class="apri-fermate">${ico('percorso')}<span>Fermate del treno</span>${ico('avanti')}</div>
        </div>`;
    mostra(`
      <button class="indietro" data-torna>${ico('indietro')}I miei viaggi</button>
      <div class="testa-viaggio centro">
        <h1>${esc(t1.da)} → ${esc(t2.a)}</h1>
        <p class="muto">Oggi, ${esc(oggiTesto())} · ${durataViaggio()} · 1 cambio</p>
      </div>
      ${bannerRete()}
      <div class="momenti">
        ${trenoCard(t1, 1, 'Regionale', 'Venezia Mestre', {
          pill: v.ritardo_min ? `<span class="pillola rossa">+${v.ritardo_min} min</span>` : '<span class="pillola verde">In orario</span>',
          arrivo: v.ritardo_min ? `<b class="tardi"><s>${ora(t1.arrivo)}</s>${piuMinuti(t1.arrivo, v.ritardo_min)}</b>` : '',
        })}
        ${cambioHtml(V)}
        ${avvisaHtml(V)}
        ${treniSuccessiviHtml(V)}
        ${trenoCard(t2, 2, 'Regionale Veloce', t2.capolinea || 'Bologna Centrale', {
          pill: mia && mia.stato === 'confermata' ? '<span class="pillola verde">In attesa del passeggero</span>' : '',
        })}
      </div>
      ${(() => {
        const arr = minuti(t2.arrivo) + V.ritFinale;
        const mA = arr - oraRoma();
        const kA = chiaveStazione(t2.a);
        return `<div class="card partenza-tc arrivo-tc arrivo-blu" style="margin-top:14px">
          <p class="muto">${ico('arrivo')}<span>Arrivo a ${esc(t2.a)}</span></p>
          <div class="riga-bin"><p class="grande-tc">${mA > 0 && mA <= 240 ? `Arrivo tra ${durataTesto(mA)}` : `Arrivo alle ${daMinuti(arr)}`}</p>${boxBin(binarioDi(t2.numero, t2.a))}</div>
        </div>
        ${kA ? `<button class="testa-st" data-stazione="${esc(kA)}">
          <span class="nome-ts"><small>Arrivo</small><b translate="no">${esc(t2.a)}</b>${ico('avanti')}</span>
          ${fotoStazione(kA, 'sfumata')}
        </button>` : ''}`;
      })()}

      ${sezioneBiglietto(V, `<div class="riga-big">
          <span class="ic-big">${ico('biglietto')}</span>
          <span class="t-big"><b>Biglietto regionale</b><span>Corsa semplice · ${esc(B.classe)}</span></span>
          <span class="prezzo-p">${euro(B.prezzo)}</span>
        </div>
        <div class="codice-b"><span>${viaggio.codice ? 'Codice biglietto' : 'Numero dei treni'}<b translate="no">${esc(viaggio.codice || `${t1.numero} + ${t2.numero}`)}</b></span><button id="copia-codice" aria-label="Copia">${ico('copia')}</button></div>`)}
      ${azioniViaggioHtml(V.s)}
      <p class="piccolo" style="text-align:left">Binari indicativi: i dati ufficiali non li contengono, vanno verificati sui monitor della stazione.</p>
      <button class="btn btn-distruttivo-tenue" id="rimuovi" style="margin-top:8px">${ico('cestino')}Rimuovi dai miei viaggi</button>`);

    schermo.querySelector('[data-torna]').addEventListener('click', () => vai('viaggi'));
    $('copia-codice').addEventListener('click', async () => {
      const t = viaggio.codice || `${t1.numero} ${t2.numero}`;
      try { await navigator.clipboard.writeText(t); toast('ok', 'Copiato', t); } catch (e) { window.prompt('Copia:', t); }
    });
    collegaSezioneBiglietto(V, 'viaggio');
    collegaStazioni(schermo);
    collegaAzioniViaggio(V.s, isoOggi(), viaggio.id);
    schermo.querySelectorAll('[data-fermate]').forEach((el) => {
      const apri = () => apriFermate(el.dataset.fermate);
      el.addEventListener('click', apri);
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); apri(); } });
    });
    $('rimuovi').addEventListener('click', async () => {
      const si = await chiediConferma({ icona: 'cestino', titolo: 'Rimuovere il viaggio?', testo: 'Gli avvisi su questo viaggio saranno interrotti. Il viaggio resta ricercabile dalla Home.', si: 'Rimuovi', classeSi: 'btn-distruttivo' });
      if (!si) return;
      rimuoviViaggio(viaggio.id);
      vai('viaggi');
    });
    const bAvvisa = $('avvisa');
    if (bAvvisa) bAvvisa.addEventListener('click', () => apriConferma());
    const bAnnulla = $('annulla');
    if (bAnnulla) bAnnulla.addEventListener('click', async () => {
      bAnnulla.disabled = true;
      if (leggiCoda()) { scriviCoda(null); notifica('info', 'Richiesta annullata', 'Non la manderemo al capotreno.'); ultimaFirma = ''; disegna(); return; }
      try {
        await chiama('annulla', { vid });
        notifica('info', 'Richiesta annullata', 'Il capotreno è stato informato dell\'annullamento.');
      } catch (e) { toast('errore', 'Non riesco ad annullare', e.rete ? 'Annullamento non possibile senza connessione. Riprovare tra poco.' : e.message); }
      aggiorna(true);
    });
    const bSms = $('apri-sms');
    if (bSms) bSms.addEventListener('click', apriSms);
    schermo.querySelectorAll('details[data-sez]').forEach((d) => d.addEventListener('toggle', () => { sezioniAperte[d.dataset.sez] = d.open; }));
  }

  function durataViaggio() {
    return durataTesto(minuti(D.viaggio.treni[1].arrivo) - minuti(D.viaggio.treni[0].partenza));
  }
  const sezioniAperte = {};
  const aperto = (k, def) => ((sezioniAperte[k] !== undefined ? sezioniAperte[k] : def) ? 'open' : '');
  function collegaSezioni() { schermo.querySelectorAll('details[data-sez]').forEach((d) => d.addEventListener('toggle', () => { sezioniAperte[d.dataset.sez] = d.open; })); }

  // I treni dopo: orari allineati (parte → arriva), treni, quanto dopo si arriva
  function altCards(V) {
    return `<div class="lista-alt">${V.alternative.map((x, i) => {
      const dopo = x.arrivo - V.s.arrivo;
      return `<button type="button" class="alt-card" data-alt="${i}" style="--i:${i}">
          <div class="riga-orari">
            <div class="t"><b>${daMinuti(x.partenza)}</b><span translate="no">${esc(x.da)}</span></div>
            <div class="linea-a"><span>${x.cambio ? `Cambio a ${esc(x.cambio)}` : 'Diretto'}</span><i></i><small>${durataTesto(x.arrivo - x.partenza)}</small></div>
            <div class="t dx"><b>${daMinuti(x.arrivo)}</b><span translate="no">${esc(V.a)}</span></div>
          </div>
          <div class="info-a"><span class="nome-a">${esc(x.nomi)}</span>${dopo > 0 ? `<span class="dopo-a">+${durataTesto(dopo)}</span>` : ''}</div>
          <div class="vai-a"><span>Il mio biglietto vale?</span>${ico('avanti')}</div>
        </button>`;
    }).join('')}</div>`;
  }
  function apriListaAlternative(V) {
    const { f, chiudi } = apriFoglio(`<div class="icona-foglio arancio">${ico('percorso')}</div>
      <h2>Treni alternativi</h2>
      <p class="testo-foglio">${V.persa && V.alternative[0] ? `Coincidenza persa: con il primo treno utile l'arrivo a ${esc(V.a)} è alle ${daMinuti(V.alternative[0].arrivo)}, ${V.ritFinale} min dopo.` : 'I treni dopo quello previsto, da usare solo in caso di necessità.'}</p>
      ${V.alternative.length ? altCards(V) : '<p class="muto">Nessun altro treno in questa giornata.</p>'}
      <button class="btn btn-secondario" data-chiudi>Chiudi</button>`);
    f.classList.add('foglio-alt');
    f.querySelector('[data-chiudi]').addEventListener('click', () => chiudi(false));
    f.querySelectorAll('[data-alt]').forEach((el) => el.addEventListener('click', () => {
      chiudi(false);
      setTimeout(() => apriAlternativa(V, Number(el.dataset.alt)), 220);
    }));
  }

  function richiestaHtml(mia, c, inRitardo, ctx) {
    const T1 = ctx ? ctx.t1 : D.viaggio.treni[0];
    const T2 = ctx ? ctx.t2 : D.viaggio.treni[1];
    const CAMBIO = ctx ? ctx.cambio : D.viaggio.cambio;
    const coda = leggiCoda();
    const attivi = ['inviata', 'vista', 'stiamo_chiedendo', 'nessuna_risposta'];
    if (coda && !(mia && attivi.includes(mia.stato))) {
      return `<div class="card" data-tour="avvisa"><h2>Richiesta al capotreno</h2>
        <div class="esito giallo">${ico('orologio')}<span>${coda.sms ? `SMS preparato (treno ${esc(coda.treno)} → ${esc(coda.coincidenza)}). Al ritorno della connessione la richiesta sarà visibile anche nell'app.` : 'Richiesta in attesa: connessione assente. Sarà inviata al capotreno al ritorno del segnale.'}</span></div>
        <p class="piccolo" style="margin:8px 0 12px">Preparata alle ${orario(coda.il)}. L'invio è più rapido con l'app aperta.</p>
        ${coda.sms ? '' : `<button class="btn btn-secondario" id="apri-sms">${ico('messaggio')}Invia anche un SMS</button>`}
        <button class="btn btn-distruttivo-tenue" id="annulla">Annulla la richiesta</button></div>`;
    }
    const finale = mia && ['confermata', 'rifiutata', 'non_serve_piu'].includes(mia.stato);
    if (!mia || (!finale && !attivi.includes(mia.stato))) {
      if (c === 'verde' && !inRitardo) {
        return `<div data-tour="avvisa"><button class="btn btn-primario" disabled>${ico('invia')}Avvisa il capotreno</button></div>`;
      }
      return `<div data-tour="avvisa"><button class="btn btn-primario" id="avvisa">${ico('invia')}Avvisa il capotreno</button>
        <p class="piccolo" style="text-align:center;margin-top:-2px">Il capotreno verifica con la stazione la possibilità di attesa del treno per ${esc(T2.a)}.</p></div>`;
    }
    const ordine = { inviata: 0, vista: 1, nessuna_risposta: 1, stiamo_chiedendo: 2, confermata: 3, rifiutata: 3, non_serve_piu: 3 };
    const n = ordine[mia.stato];
    const passi = [
      `Richiesta inviata al capotreno del treno delle ${ora(T1.partenza)}`,
      'Richiesta letta dal capotreno',
      `Verifica in corso con la stazione di ${CAMBIO}`,
      'Risposta',
    ];
    const li = passi
      .map((t, i) => {
        const cls = i < n ? 'fatto' : i === n ? (finale ? 'fatto' : 'ora') : '';
        return `<li class="${cls}">${esc(t)}${i === 0 ? ` <span class="piccolo">alle ${orario(mia.creata_il)}</span>` : ''}</li>`;
      })
      .join('');
    const t2 = T2;
    let esito = '';
    if (mia.stato === 'confermata') esito = `<div class="esito verde">${ico('spunta')}<span>Il treno delle ${ora(t2.partenza)} attenderà il passeggero${D.binari_certi ? `, al binario ${esc(t2.binario_partenza)}` : ''}.</span></div>`;
    if (mia.stato === 'rifiutata') esito = `<div class="esito rosso">${ico('x')}<span>Il treno delle ${ora(t2.partenza)} non può attendere: la coincidenza è persa.</span></div>
        <button type="button" class="btn btn-primario" data-vedi-alt style="margin-top:12px">${ico('percorso')}Vedi i treni successivi</button>`;
    if (mia.stato === 'non_serve_piu') esito = `<div class="esito verde">${ico('spunta')}<span>Ritardo recuperato: arrivo in tempo per la coincidenza.</span></div>`;
    if (mia.stato === 'nessuna_risposta') esito = `<div class="esito giallo">${ico('orologio')}<span>Nessuna risposta dopo ${stato.viaggio.minuti_timeout} minuti. La risposta può ancora arrivare.</span></div>
        <button type="button" class="btn btn-secondario" data-vedi-alt style="margin-top:12px">${ico('percorso')}Vedi i treni successivi</button>`;
    if (mia.stato === 'inviata') esito = '<p class="piccolo" style="margin:4px 0 0">In attesa di risposta. La risposta sarà notificata anche ad app chiusa.</p>';

    let html = `<div class="card" data-tour="avvisa"><h2>Richiesta al capotreno</h2><ol class="passi">${li}</ol>${esito}`;
    if (!finale) html += '<button class="btn btn-distruttivo-tenue" id="annulla" style="margin-top:14px">Annulla la richiesta</button>';
    html += '</div>';
    return html;
  }



  // ---------- Prove di ritardo (in un foglio, un solo bottone nella pagina del viaggio) ----------
  function apriProve() {
    const prove = tutteProve();
    const { f, chiudi } = apriFoglio(`
        <div class="icona-foglio">${ico('documento')}</div>
        <h2>Prove di ritardo</h2>
        <div style="text-align:left">${provaCorpo(prove)}</div>
        <button class="btn btn-terziario" data-chiudi>Chiudi</button>`);
    collegaProva(f, prove);
    f.querySelector('[data-chiudi]').addEventListener('click', () => chiudi(false));
  }

  // ---------- Fermate del treno: fatte (grigie), dove sei adesso, da fare ----------
  function oraRoma() {
    const p = new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
    return minuti(p.replace(':', '.'));
  }
  // Dove si trova un treno: fermate fatte, fermata/tratta attuale, fermate da fare
  function statoCorsa(numero, rit) {
    const fermate = (D.percorsi && D.percorsi[numero]) || [];
    const orari = fermate.map(([, o]) => minuti(o) + (minuti(o) > minuti(fermate[0][1]) ? rit : 0));
    const adesso = oraRoma();
    const inCorsa = fermate.length > 0 && adesso >= orari[0] - 10 && adesso <= orari[orari.length - 1] + 5;
    const quando = inCorsa ? adesso : minuti(D.ore_prova || '07:04');
    let ultima = -1;
    orari.forEach((o, i) => { if (o <= quando) ultima = i; });
    let dove;
    if (ultima < 0) dove = `Non è ancora partito. Parte da ${fermate[0][0]} alle ${ora(fermate[0][1])}.`;
    else if (ultima >= fermate.length - 1) dove = `È arrivato a ${fermate[fermate.length - 1][0]}.`;
    else if (orari[ultima] === quando) dove = `È fermo a ${fermate[ultima][0]}.`;
    else dove = `Tra ${fermate[ultima][0]} e ${fermate[ultima + 1][0]}.`;
    const tra = ultima >= 0 && ultima < fermate.length - 1 && orari[ultima] !== quando;
    const avanti = tra ? Math.max(0.08, Math.min(0.92, (quando - orari[ultima]) / Math.max(1, orari[ultima + 1] - orari[ultima]))) : 0;
    return { fermate, orari, inCorsa, quando, ultima, tra, avanti, dove, rit };
  }
  // La barra a sinistra si riempie fino a dove è arrivato il treno; le stazioni passate sono grigie.
  // extra(i) → { classe, sotto } : evidenze e pillole sotto il nome della stazione
  function lineaFermateHtml(st, extra) {
    const { fermate, orari, ultima, tra, avanti, rit } = st;
    return `<ol class="linea-f">${fermate.map(([n, o], i) => {
      const x = extra(i, n) || {};
      const cls = [i <= ultima ? 'fatta' : 'dafare', i === ultima ? (tra ? 'qui' : 'qui ferma') : '', x.classe || ''].join(' ');
      const orario2 = rit && i > 0 && i > ultima ? `<s>${ora(o)}</s> <b class="tardi">${daMinuti(orari[i])}</b>` : `<b>${ora(o)}</b>`;
      return `<li class="${cls}" style="--i:${i}"><span class="pallino"></span><span class="nome-f"><span>${esc(n)}</span>${x.sotto ? `<span class="sotto-f">${x.sotto}</span>` : ''}</span><span class="ora-f">${orario2}</span></li>${x.dopo ? `<li class="dopo-f ${i <= ultima ? 'fatta' : ''}">${x.dopo}</li>` : ''}${i === ultima && tra ? `<li class="treno-ora" style="--p:${Math.round(avanti * 100)}%" aria-label="Il treno è qui">${ico('treno')}</li>` : ''}`;
    }).join('')}</ol>`;
  }
  function apriFermate(numero) {
    const [t1, t2] = D.viaggio.treni;
    const primo = numero === t1.numero;
    const t = primo ? t1 : t2;
    const st = statoCorsa(numero, primo ? (stato.viaggio.ritardo_min || 0) : 0);
    const { fermate } = st;
    if (!fermate.length) return;
    const sali = fermate.findIndex(([n]) => n === t.da);
    const scendi = fermate.findIndex(([n]) => n === t.a);
    const lista = lineaFermateHtml(st, (i) => ({
      classe: i >= sali && i <= scendi ? 'mia' : '',
      sotto: i === sali ? '<span class="tag-f">Salita</span>' : i === scendi ? `<span class="tag-f">${primo ? 'Discesa e cambio' : 'Discesa'}</span>` : '',
    }));
    const { f, chiudi } = apriFoglio(`
        <h2 style="margin-bottom:2px">${primo ? 'Regionale' : 'Regionale Veloce'} ${esc(numero)}</h2>
        <p class="muto" style="margin:0 0 10px">${esc(fermate[0][0])} → ${esc(fermate[fermate.length - 1][0])}</p>
        <div class="dove-ora">${ico('treno')}<span><b>Dove si trova adesso</b>${esc(st.dove)}</span></div>
        ${st.inCorsa ? '' : `<p class="piccolo" style="margin:6px 0 0">Posizione di prova alle ${ora(D.ore_prova || '07:04')}: il treno vero adesso non è in viaggio.</p>`}
        <div class="scorri-f">${lista}</div>
        <p class="piccolo" style="text-align:left">Orario ufficiale Trenitalia (dati aperti GTFS), aggiornato al 14/12/2026</p>
        <button class="btn btn-terziario" data-chiudi>Chiudi</button>`);
    f.querySelector('[data-chiudi]').addEventListener('click', () => chiudi(false));
    collegaStazioni(f, () => chiudi(false));
    const qui = f.querySelector('.treno-ora') || f.querySelector('li.qui');
    if (qui) setTimeout(() => qui.scrollIntoView({ block: 'center', behavior: 'smooth' }), 250);
  }

  // ---------- Biglietteria in stazione: orari ben leggibili ----------
  function apriBiglietteria() {
    const B = D.biglietterie;
    const { f, chiudi } = apriFoglio(`
        <div class="icona-foglio">${ico('casa')}</div>
        <h2>${esc(B.nome)}</h2>
        <p class="muto" style="margin-bottom:14px">${esc(B.indirizzo)}</p>
        <div class="orari-b">
          <p class="giorni-b">${esc(B.giorni)}</p>
          ${B.fasce.map(([n, da, a], i) => `<div class="fascia" style="--i:${i}"><span>${esc(n)}</span><b>${esc(da)} – ${esc(a)}</b></div>`).join('')}
        </div>
        <p class="piccolo" style="text-align:left">Orari indicativi dal sito RFI: da confermare in stazione.</p>
        <button class="btn btn-terziario" data-chiudi>Chiudi</button>`);
    f.classList.add('sopra');
    f.querySelector('[data-chiudi]').addEventListener('click', () => chiudi(false));
  }

  // ---------- Alternativa scelta: il mio biglietto vale ancora? ----------
  function apriAlternativa(V, i) {
    const x = V.alternative[i];
    if (!x) return;
    const { f, chiudi } = apriFoglio(`
        <div class="icona-foglio">${ico('biglietto')}</div>
        <h2>Treno delle ${daMinuti(x.partenza)} per ${esc(V.a)}</h2>
        <p class="muto">${esc(x.nomi)}</p>
        <p class="etichetta-sezione" style="text-align:left;margin-top:4px">Tipo di biglietto</p>
        <div class="segmenti" role="group" aria-label="Tipo di biglietto">
          <button data-tipo="carta">Di carta</button>
          <button data-tipo="digitale">Digitale</button>
        </div>
        <div id="esito-alt" style="text-align:left"></div>
        <button class="btn btn-terziario" data-chiudi>Chiudi</button>`);
    const esitoAlt = f.querySelector('#esito-alt');
    function mostraEsito(tipo) {
      f.querySelectorAll('[data-tipo]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tipo === tipo)));
      const e = valeSuAltroTreno(V, tipo, x);
      esitoAlt.innerHTML = e.vale
        ? `<div class="esito-grande verde">${ico('spunta')}<b>Biglietto valido per questo treno</b><span>${e.testo}</span></div>`
        : `<div class="esito-grande arancio">${ico('biglietto')}<b>Occorre un nuovo biglietto</b><span>${e.testo}</span></div>
          <p class="muto">${COMPRA}</p>
          ${x.da === D.viaggio.cambio ? `<button class="btn btn-secondario" data-stazione>${ico('casa')}Orari della biglietteria</button>` : ''}`;
      const bS = esitoAlt.querySelector('[data-stazione]');
      if (bS) bS.addEventListener('click', apriBiglietteria);
    }
    f.querySelectorAll('[data-tipo]').forEach((b) => b.addEventListener('click', () => { vibra(6); scrivi('coinc_tipo_biglietto', b.dataset.tipo); mostraEsito(b.dataset.tipo); }));
    f.querySelector('[data-chiudi]').addEventListener('click', () => chiudi());
    mostraEsito(tipoBiglietto());
  }

  // ---------- Regole dei biglietti (nell'Account) ----------
  function paginaRegole() {
    const B = D.biglietto;
    mostra(`
      <button class="indietro" data-torna>${ico('indietro')}Account</button>
      <h1>Regole dei biglietti</h1>
      <p class="muto">Validità e rimborsi dei treni regionali, in breve.</p>
      <div class="card" style="margin-top:14px"><h2>Quanto vale il biglietto</h2>
        <ul class="elenco">${B.validita.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>
      <div class="card"><h2>Se il treno è in ritardo</h2>
        <ul class="elenco">${B.rimborso.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>
      <p class="piccolo">${esc(B.avvertenza)} Controllato il ${esc(B.controllato_il)}. <a href="${esc(B.link)}" target="_blank" rel="noopener">Pagina Trenitalia sui rimborsi</a></p>`);
    schermo.querySelector('[data-torna]').addEventListener('click', () => vai('account'));
  }

  // ---------- Prova del ritardo ----------
  const leggiProve = () => leggiJson('coinc_prove', []) || [];
  // Per i viaggi veri la prova nasce dal ritardo reale di ViaggiaTreno, e resta sul telefono
  const leggiProveVere = () => leggiJson('coinc_prove_vere', []) || [];
  const tutteProve = () => [...leggiProveVere(), ...leggiProve()].sort((x, y) => (x.data < y.data ? 1 : -1));
  function registraProve() {
    leggiViaggi().filter((v) => v.soluzione && v.data === isoOggi()).forEach(({ soluzione: s, data }) => {
      const V = contestoViaggio(s, data, false);
      // Conta il ritardo misurato all'arrivo: alla stazione del cambio, poi a destinazione
      const punti = [[V.t1, V.r1]];
      if (V.cambio) punti.push([V.ultimo, ritardoVivo(V.ultimo, V.a, 'arrivo', data)]);
      punti.forEach(([t, r], i) => {
        if (!r || !r.fatto || (r.rit < 5 && !(i === 0 && V.persa))) return;
        const persa = i === 0 && Boolean(V.cambio) && V.persa;
        const p = {
          data, treno: t.numero, stazione: t.a, orario_previsto: daMinuti(t.arrivo), orario_reale: daMinuti(t.arrivo + r.rit), ritardo_min: r.rit,
          coincidenza_persa: persa, destinazione: V.a, arrivo_previsto: daMinuti(s.arrivo), arrivo_reale: persa && V.alternative[0] ? daMinuti(V.alternative[0].arrivo) : null,
          creata_il: new Date().toISOString(), vera: true,
        };
        const l = leggiProveVere();
        const gia = l.find((x) => x.data === data && x.treno === p.treno && x.stazione === p.stazione);
        if (gia && gia.ritardo_min === p.ritardo_min && gia.coincidenza_persa === persa) return;
        scrivi('coinc_prove_vere', JSON.stringify([p, ...l.filter((x) => x !== gia)].slice(0, 30)));
      });
    });
  }
  let provaInVolo = false;
  async function controllaProva() {
    if (provaInVolo || !stato || !stato.viaggio) return;
    const mia = miaRichiesta(D.viaggio.treni[0].numero, D.viaggio.treni[1].numero);
    const persa = Boolean(mia && ['rifiutata', 'nessuna_risposta'].includes(mia.stato));
    const firma = `${new Date().toDateString()}|${stato.viaggio.ritardo_min}|${persa}`;
    const primaVolta = leggi('coinc_prove') === null;
    if (!primaVolta && (firma === leggi('coinc_prova_firma') || (!stato.viaggio.ritardo_min && !persa))) return;
    provaInVolo = true;
    try {
      const r = primaVolta && !stato.viaggio.ritardo_min && !persa
        ? await chiama('prove')
        : await chiama('prova', { vid });
      scrivi('coinc_prove', JSON.stringify(r.prove || []));
      scrivi('coinc_prova_firma', firma);
    } catch (e) { /* riprova al prossimo giro (es. tabella non ancora creata) */ }
    provaInVolo = false;
  }

  const dataIt = (d) => new Date(`${d}T12:00:00`).toLocaleDateString(LOC, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  function testoProva(p) {
    // Il testo da copiare resta in italiano: serve per Trenitalia
    const dataItaliana = new Date(`${p.data}T12:00:00`).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    let t = `Prova di ritardo (app Coincidenze, DE CIA)\nData: ${dataItaliana}\nTreno: ${p.treno}, arrivo a ${p.stazione}\nOrario previsto: ${p.orario_previsto}\n${p.vera ? 'Orario reale (ViaggiaTreno)' : 'Orario reale previsto dall\'app'}: ${p.orario_reale} (+${p.ritardo_min} min)`;
    if (p.coincidenza_persa) t += `\nCoincidenza persa a ${p.stazione}. Arrivo a ${p.destinazione}: previsto ${p.arrivo_previsto}${p.arrivo_reale ? `, con il treno successivo ${p.arrivo_reale}` : ''}`;
    t += `\nRegistrato il ${new Date(p.aggiornata_il || p.creata_il).toLocaleString('it-IT')}`;
    return t;
  }

  function provaCorpo(prove) {
    if (!prove.length) {
      return '<p class="muto" style="margin:0">Nessun ritardo registrato. In caso di ritardo l\'app salva automaticamente data, treno, orario previsto e orario reale, utili per un eventuale rimborso.</p>';
    }
    return `${prove.map((p, i) => `<div class="prova">
          <b>${esc(dataIt(p.data))}</b><br>
          Treno ${esc(p.treno)} a ${esc(p.stazione)}: previsto ${esc(p.orario_previsto)}, reale ${esc(p.orario_reale)} <span class="pillola rossa">+${esc(p.ritardo_min)} min</span>
          ${p.coincidenza_persa && p.arrivo_reale ? `<br>Coincidenza persa: a ${esc(p.destinazione)} alle ${esc(p.arrivo_reale)} invece che alle ${esc(p.arrivo_previsto)}` : ''}
          <div class="fila-bottoni" style="margin-top:10px"><button class="btn btn-secondario btn-piccolo" data-copia="${i}">Copia il testo</button>${navigator.share ? `<button class="btn btn-secondario btn-piccolo" data-condividi="${i}">Condividi</button>` : ''}</div>
        </div>`).join('')}
      <p class="piccolo" style="margin:8px 0 0">${prove.some((p) => !p.vera) ? 'Salvata in automatico. Nel prototipo il ritardo è quello impostato dalla Regia: per un rimborso vero fa fede il dato di Trenitalia.' : 'Salvata in automatico con il ritardo reale di ViaggiaTreno. Per il rimborso fa fede il dato dell\'impresa ferroviaria.'}</p>`;
  }

  function collegaProva(radice, prove) {
    radice.querySelectorAll('[data-copia]').forEach((b) => b.addEventListener('click', async () => {
      const t = testoProva(prove[Number(b.dataset.copia)]);
      try { await navigator.clipboard.writeText(t); toast('ok', 'Testo copiato', 'Il testo può essere incollato in una email o in un messaggio.'); }
      catch (e) { window.prompt('Copia questo testo:', t); }
    }));
    radice.querySelectorAll('[data-condividi]').forEach((b) => b.addEventListener('click', () => {
      navigator.share({ title: 'Prova di ritardo', text: testoProva(prove[Number(b.dataset.condividi)]) }).catch(() => {});
    }));
  }

  // Conferma prima di avvisare (il campo "nome" è stato tolto: basta un tocco)
  // ctx (facoltativo): il viaggio attuale { t1, t2, cambio }, con partenza come "7.44".
  // Senza ctx è il viaggio di prova (16955 → 3963).
  function apriConferma(ctx) {
    const c0 = ctx && ctx.t1 ? ctx : null;
    const t1 = c0 ? c0.t1 : D.viaggio.treni[0];
    const t2 = c0 ? c0.t2 : D.viaggio.treni[1];
    const cambioA = c0 ? c0.cambio : D.viaggio.cambio;
    const { f, chiudi } = apriFoglio(`
        <div class="icona-foglio">${ico('invia')}</div>
        <h2>Avvisare il capotreno?</h2>
        <p class="muto">Il capotreno del treno delle ${ora(t1.partenza)} riceve la richiesta di cambio a ${esc(cambioA)} per il treno delle ${ora(t2.partenza)} per ${esc(t2.a)} e verifica con la stazione la possibilità di attesa.</p>
        <label class="voce-switch" style="text-align:left;margin:0 0 12px;border-top:1px solid var(--linea);border-bottom:1px solid var(--linea)">${ico('assistenza')}<span class="testi-s"><b>Assistenza necessaria</b><span>Disabilità o mobilità ridotta: il capotreno ne è informato e attiva l\'assistenza.</span></span>
          <span class="switch"><input type="checkbox" role="switch" id="assist-c" ${pref().assistenza ? 'checked' : ''}><i></i></span></label>
        <button class="btn btn-conferma" id="conferma">${ico('spunta')}Sì, avvisa il capotreno</button>
        ${senzaRete ? `<div class="esito giallo" style="margin:4px 0 10px;text-align:left">${ico('wifi')}<span>Connessione assente: la richiesta sarà inviata al ritorno del segnale. In caso di urgenza è disponibile l'invio tramite SMS.</span></div>
        <button class="btn btn-secondario" id="sms-c">${ico('messaggio')}Invia SMS</button>` : ''}
        <button class="btn btn-terziario" id="chiudi">Non ora</button>`);
    f.querySelector('#chiudi').addEventListener('click', () => chiudi());
    const bSmsC = f.querySelector('#sms-c');
    if (bSmsC) bSmsC.addEventListener('click', () => { chiudi(false); setTimeout(apriSms, 230); });
    f.querySelector('#conferma').addEventListener('click', async (e) => {
      e.currentTarget.disabled = true;
      const extra = { assistenza: f.querySelector('#assist-c').checked, lingua: window.LINGUA.attuale, treno: t1.numero, coincidenza: t2.numero };
      try {
        await chiama('richiesta', { vid, ...extra });
        notifica('ok', 'Messaggio inviato', `Il capotreno del treno delle ${ora(t1.partenza)} ha ricevuto la richiesta.`);
      } catch (err) {
        if (err.rete) {
          scriviCoda({ il: new Date().toISOString(), ...extra });
          senzaRete = true;
          notifica('attenzione', 'Richiesta in coda', 'Connessione assente: l\'invio avverrà al ritorno del segnale.');
        } else toast('errore', 'Richiesta non inviata', err.message);
      }
      ultimaFirma = '';
      chiudi();
    });
  }

  // ---------- 3b. Capotreno ----------
  // Il capotreno, dopo l'accesso, collega il treno su cui si trova (nel prototipo il 16955).
  // Pagine: "Il mio treno" (il viaggio nel complesso), "A bordo" (richieste in tempo reale), "Profilo".
  const trenoCt = () => leggi('coinc_treno_ct') || '';
  const assistenza = (r) => r.assistenza === true || /^assistenza$/i.test(r.nome || '');
  const nomeRichiesta = (r, i) => (r.nome && !/^assistenza$/i.test(r.nome) ? r.nome : `Passeggero ${i + 1}`);

  // La coincidenza a cui si riferisce una richiesta (dall'app è sempre quella del viaggio di prova)
  const coincidenzaDi = (r) => r.coincidenza || D.viaggio.treni[1].numero;
  const COINC = () => D.coincidenze_monselice;
  // Le coincidenze con richieste: quelle dell'elenco, più i treni dei viaggi veri (dagli orari ufficiali)
  function coincidenzeCon(rich) {
    const altre = [...new Set(rich.map(coincidenzaDi))].filter((n) => !COINC().some((x) => x.numero === n));
    return [...COINC(), ...altre.map((n) => {
      const riga = TR ? TR.tabellone(D.viaggio.cambio, daIso(isoOggi()), 'partenze').find((x) => x.numero === n) : null;
      return riga ? { numero: n, tipo: riga.nome_categoria, partenza: daMinuti(riga.ora), verso: riga.verso } : { numero: n, tipo: 'Treno', partenza: '', verso: 'Coincidenza' };
    })];
  }
  const contaPer = (rich, numero) => {
    const l = rich.filter((r) => coincidenzaDi(r) === numero);
    return { tutte: l.length, assist: l.filter(assistenza).length };
  };
  let filtroBordo = 'tutte';

  function bottoneRichieste(rich) {
    const a = rich.filter(assistenza).length;
    const n = rich.length - a;
    return `<div class="bottone-diviso" data-tour="richieste-ct">
        <a href="#bordo" data-filtro="normali"><span class="n">${n}</span><span class="t">${ico('passeggero')}${n === 1 ? 'Richiesta' : 'Richieste'}</span><span class="vai">Apri →</span></a>
        <a href="#bordo" data-filtro="assistenza" class="assist"><span class="n">${a}</span><span class="t">${ico('assistenza')}Con assistenza</span><span class="vai">Apri →</span></a>
      </div>`;
  }

  function paginaTreno() {
    const n = trenoCt();
    const [t1] = D.viaggio.treni;
    if (!n) {
      mostra(`
        <h1>Treno in servizio</h1>
        <p class="muto">Inserire il numero del treno in servizio oggi: l\'app si collega alla corsa e mostra le richieste dei passeggeri.</p>
        <div data-tour="treno-ct">
          <form class="cerca" id="cerca-ct" role="search">
            ${ico('treno')}
            <input type="search" id="q-ct" inputmode="numeric" enterkeyhint="go" autocomplete="off" placeholder="Numero del treno" aria-label="Numero del treno">
            <button class="btn btn-primario" type="submit">Collega</button>
          </form>
          <div class="suggerimenti"><span class="piccolo" style="align-self:center">Esempi:</span><button type="button" data-prova="${esc(t1.numero)}">Treno ${esc(t1.numero)}</button></div>
        </div>
        ${ricercaCt && ricercaCt !== t1.numero ? `<div class="esito giallo" style="margin:14px 0 0">${ico('attenzione')}<span>Il treno ${esc(ricercaCt)} non è nel prototipo. Per la prova è disponibile il treno ${esc(t1.numero)}.</span></div>` : ''}`);
      const collega = async (q) => {
        const num = q.replace(/\D/g, '');
        if (!num) return;
        if (document.activeElement) document.activeElement.blur();
        if (num !== t1.numero) { ricercaCt = num; animaPagina = true; disegna(true); return; }
        ricercaCt = '';
        await mostraCaricamento(900, 'Mi collego al treno…');
        scrivi('coinc_treno_ct', num);
        notifica('ok', 'Treno collegato', `Treno ${num} collegato. Le richieste dei passeggeri compaiono in "A bordo".`);
        animaPagina = true;
        verso = 'scheda';
        disegna(true);
      };
      $('cerca-ct').addEventListener('submit', (e) => { e.preventDefault(); collega($('q-ct').value); });
      schermo.querySelectorAll('[data-prova]').forEach((b) => b.addEventListener('click', () => collega(b.dataset.prova)));
      return;
    }
    if (!stato) { schermo.innerHTML = ''; return; }
    const v = stato.viaggio;
    const rich = stato.richieste;
    const stCt = statoCorsa(t1.numero, v.ritardo_min || 0);
    const arrivo = v.ritardo_min ? piuMinuti(t1.arrivo, v.ritardo_min) : ora(t1.arrivo);
    mostra(`
      <h1>Treno ${esc(n)}</h1>
      <p class="muto">Regionale Mantova → Venezia Mestre · ${v.ritardo_min ? `<span class="pillola rossa">+${v.ritardo_min} min</span>` : '<span class="pillola verde">In orario</span>'}</p>
      ${bottoneRichieste(rich)}
      <p class="etichetta-sezione">La corsa di oggi</p>
      <div class="card" data-tour="treno-ct">
        <div class="dove-ora" style="margin-bottom:6px">${ico('treno')}<span><b>Posizione attuale</b>${esc(stCt.dove)}</span></div>
        ${stCt.inCorsa ? '' : `<p class="piccolo" style="margin:0 0 4px">Posizione di prova alle ${ora(D.ore_prova || '07:04')}.</p>`}
        ${lineaFermateHtml(stCt, (i, nome) => {
          const tipo = (D.corsa_capotreno.find(([n]) => n === nome) || [])[2];
          if (tipo === 'coincidenze') {
            return {
              classe: 'nodo forte',
              sotto: `<span class="tag-f pieno">${COINC().length} coincidenze · ${rich.length} ${rich.length === 1 ? 'richiesta' : 'richieste'}</span>`,
              dopo: `<details class="coinc-f" data-sez="ct-${esc(nome)}" ${aperto(`ct-${nome}`, true)}><summary>Coincidenze a ${esc(nome)} · arrivo ${esc(arrivo)}${ico('avanti')}</summary>
                <ul class="coinc-ct">${COINC().map((x) => {
                  const k = contaPer(rich, x.numero);
                  const margine = minuti(x.partenza) - minuti(arrivo);
                  return `<li>
                    <span class="ora-c">${esc(x.partenza)}</span>
                    <span class="dove-c"><b>${esc(x.verso)}</b><span>${esc(x.tipo)} ${esc(x.numero)}</span>
                      <span class="margine-c ${margine < 0 ? 'rosso' : margine < 5 ? 'giallo' : ''}">${margine < 0 ? 'Già partito all\'arrivo' : `${margine} min dopo l'arrivo`}</span></span>
                    <span class="conta-c">
                      <span class="conta ${k.tutte - k.assist ? '' : 'zero'}">${ico('passeggero')}${k.tutte - k.assist}</span>
                      <span class="conta assist ${k.assist ? '' : 'zero'}">${ico('assistenza')}${k.assist}</span>
                    </span></li>`;
                }).join('')}</ul>
                <p class="piccolo" style="margin:6px 0 0">Richieste (blu) e richieste con assistenza (viola) per ogni coincidenza.</p></details>`,
            };
          }
          if (tipo === 'nodo') return { classe: 'nodo', sotto: '<span class="tag-f">coincidenze</span>', dopo: `<details class="coinc-f" data-sez="ct-${esc(nome)}" ${aperto(`ct-${nome}`, false)}><summary>Coincidenze a ${esc(nome)}${ico('avanti')}</summary><p class="piccolo" style="margin:6px 0 0">Elenco non disponibile nel prototipo.</p></details>` };
          return {};
        })}
        <p class="piccolo" style="margin:8px 0 0">In evidenza le stazioni con coincidenze. Orari: ${esc(D.fonte)}.</p>
      </div>
      <button class="btn btn-terziario" id="cambia-treno">${ico('treno')}Cambia treno</button>`);
    $('cambia-treno').addEventListener('click', () => { scrivi('coinc_treno_ct', ''); animaPagina = true; disegna(true); });
    collegaSezioni();
    schermo.querySelectorAll('[data-filtro]').forEach((a) => a.addEventListener('click', () => { filtroBordo = a.dataset.filtro; }));
  }
  let ricercaCt = '';

  // Il messaggio del passeggero, nella sua lingua. Il capotreno può tradurlo
  // nella lingua della sua app: i numeri dei treni restano uguali.
  const tradotte = new Set();
  const MODELLI_RICHIESTA = {
    it: (tr, co, a) => `Sono sul treno ${tr} e devo prendere la coincidenza con il treno ${co} a ${D.viaggio.cambio}.${a ? ' Ho bisogno di assistenza (disabilità o difficoltà motorie).' : ''}`,
    en: (tr, co, a) => `I'm on train ${tr} and I need to catch the connection with train ${co} at ${D.viaggio.cambio}.${a ? ' I need assistance (disability or reduced mobility).' : ''}`,
    fr: (tr, co, a) => `Je suis dans le train ${tr} et je dois prendre la correspondance avec le train ${co} à ${D.viaggio.cambio}.${a ? ' J\'ai besoin d\'assistance (handicap ou mobilité réduite).' : ''}`,
    de: (tr, co, a) => `Ich bin im Zug ${tr} und muss in ${D.viaggio.cambio} den Anschluss an den Zug ${co} erreichen.${a ? ' Ich brauche Hilfe (Behinderung oder eingeschränkte Mobilität).' : ''}`,
    es: (tr, co, a) => `Estoy en el tren ${tr} y tengo que coger el enlace con el tren ${co} en ${D.viaggio.cambio}.${a ? ' Necesito asistencia (discapacidad o movilidad reducida).' : ''}`,
  };
  function testoRichiesta(r, lingua) {
    const f = MODELLI_RICHIESTA[lingua] || MODELLI_RICHIESTA.it;
    return f(r.treno || D.viaggio.treni[0].numero, coincidenzaDi(r), assistenza(r));
  }
  function messaggioHtml(r) {
    const originale = MODELLI_RICHIESTA[r.lingua] ? r.lingua : 'it';
    const mia = window.LINGUA.attuale;
    const tradotta = tradotte.has(r.id) && originale !== mia;
    const testo = testoRichiesta(r, tradotta ? mia : originale);
    return `<p class="messaggio-p"><span translate="no" lang="${tradotta ? mia : originale}">“${esc(testo)}”</span>${originale !== mia
      ? `<button data-traduci="${esc(r.id)}">${tradotta ? 'Mostra originale' : 'Traduci'}</button>` : ''}</p>`;
  }

  function paginaBordo() {
    const n = trenoCt();
    if (!n) {
      mostra(`<h1>A bordo</h1>
        <div class="vuoto"><div class="icona-vuoto">${ico('treno')}</div><p class="sottotitolo" style="margin:0 0 4px;color:var(--testo)">Nessun treno collegato</p><p class="muto">Occorre prima collegare il treno in servizio, in "Il mio treno".</p></div>
        <a class="btn btn-primario" href="#treno">${ico('treno')}Collega il treno</a>`);
      return;
    }
    const tutte = stato.richieste;
    const nAssist = tutte.filter(assistenza).length;
    const rich = filtroBordo === 'assistenza' ? tutte.filter(assistenza) : filtroBordo === 'normali' ? tutte.filter((r) => !assistenza(r)) : tutte;
    const conta = (l, s) => l.filter((r) => r.stato === s).length;
    let html = `<h1>A bordo</h1>
      <div class="segmenti" role="group" aria-label="Filtro" style="margin:8px 0 16px">
        <button type="button" data-f="tutte" aria-pressed="${filtroBordo === 'tutte'}">Tutte (${tutte.length})</button>
        <button type="button" data-f="normali" aria-pressed="${filtroBordo === 'normali'}">Richieste (${tutte.length - nAssist})</button>
        <button type="button" data-f="assistenza" aria-pressed="${filtroBordo === 'assistenza'}">Assistenza (${nAssist})</button>
      </div>`;
    if (!rich.length) {
      html += `<div class="vuoto" data-tour="richieste"><div class="icona-vuoto">${ico(filtroBordo === 'assistenza' ? 'assistenza' : 'passeggero')}</div><p class="sottotitolo" style="margin:0 0 4px;color:var(--testo)">Nessuna richiesta</p><p class="muto">Le richieste dei passeggeri compaiono qui, con una notifica per ciascuna.</p></div>`;
    }
    // Una scheda per ogni coincidenza che ha richieste; chi ha bisogno di assistenza in cima
    coincidenzeCon(rich).forEach((x) => {
      const l = rich.filter((r) => coincidenzaDi(r) === x.numero)
        .map((r) => [r, tutte.indexOf(r)])
        .sort((p, q) => Number(assistenza(q[0])) - Number(assistenza(p[0])) || p[1] - q[1]);
      if (!l.length) return;
      const rr = l.map((p) => p[0]);
      const nAs = rr.filter(assistenza).length;
      const nSms = rr.filter((r) => r.fonte === 'sms').length;
      const lingue = [...new Set(rr.map((r) => (r.lingua || 'it').toUpperCase()))];
      const nuove = rr.filter((r) => r.stato === 'inviata').length;
      const attesa = rr.filter((r) => r.stato === 'nessuna_risposta').length;
      const tipi = [
        ['passeggero', 'Attesa della coincidenza', rr.length - nAs, ''],
        ['assistenza', 'Attesa con assistenza', nAs, 'assist'],
      ];
      html += `<div class="card gruppo-ct" data-tour="richieste" style="--i:${x.numero.length}">
        <div class="testa-g"><span class="ora-c">${esc(x.partenza)}</span><span><b>${esc(x.verso)}</b><br><span class="piccolo">${esc(x.tipo)} ${esc(x.numero)}</span></span>
          ${nuove ? `<span class="pillola arancio">${nuove} ${nuove === 1 ? 'nuova' : 'nuove'}</span>` : attesa ? `<span class="pillola rossa">in attesa da molto</span>` : ''}</div>
        <div class="tipi-r">${tipi.map(([ic, t, n, cl]) => `<div class="tipo-r ${cl} ${n ? '' : 'zero'}"><span class="n-r">${n}</span><span class="t-r">${ico(ic)}${t}</span></div>`).join('')}</div>
        <p class="piccolo meta-r">${nSms ? `${nSms} via SMS · ` : ''}Lingue: ${lingue.join(', ')}</p>
        ${nAs ? `<p class="piccolo nota-sb">${ico('assistenza')}<span>Per i passeggeri con assistenza è opportuno avvisare anche la Sala Blu (numeri nel Profilo).</span></p>` : ''}
        <div class="risposte-g due" data-tour="risposte">
          <button class="btn btn-conferma" data-r="confermata" data-c="${esc(x.numero)}">${ico('spunta')}Attende</button>
          <button class="btn btn-distruttivo" data-r="rifiutata" data-c="${esc(x.numero)}">${ico('x')}Non attende</button>
        </div>
        <div class="piede-r"><span class="piccolo">La risposta è inviata a ${l.length === 1 ? '1 passeggero' : `${l.length} passeggeri`} di questa coincidenza.</span>
          <button class="link-altre" data-altre="${esc(x.numero)}">Altre risposte</button></div>
        <details class="msg-r" data-sez="msg-${esc(x.numero)}" ${aperto(`msg-${x.numero}`, false)}><summary>Messaggi dei passeggeri (${l.length})${ico('avanti')}</summary>
          <ul class="persone">${l.map(([r, i]) => `<li style="align-items:flex-start"><span class="chi" style="align-items:flex-start"><span class="avatar ${assistenza(r) ? 'assist' : ''}">${ico(assistenza(r) ? 'assistenza' : 'passeggero')}</span><span style="flex:1;min-width:0">${esc(nomeRichiesta(r, i))}<br><span class="piccolo">alle ${orario(r.creata_il)}${r.fonte === 'sms' ? ' · via SMS' : ''}</span>${messaggioHtml(r)}</span></span>${pillolaStato(r.stato)}</li>`).join('')}</ul>
        </details>
      </div>`;
    });
    mostra(html);
    collegaSezioni();

    schermo.querySelectorAll('[data-f]').forEach((b) => b.addEventListener('click', () => { filtroBordo = b.dataset.f; ultimaFirma = ''; disegna(true); }));
    schermo.querySelectorAll('[data-traduci]').forEach((b) => b.addEventListener('click', () => {
      const id = Number(b.dataset.traduci) || b.dataset.traduci;
      if (tradotte.has(id)) tradotte.delete(id); else tradotte.add(id);
      disegna();
    }));
    const messaggi = {
      stiamo_chiedendo: ['info', 'Risposta inviata', 'I passeggeri sono informati della verifica in corso con la stazione.'],
      confermata: ['ok', 'Conferma inviata', 'I passeggeri sono informati dell\'attesa del treno.'],
      rifiutata: ['info', 'Risposta inviata', 'I passeggeri sono informati e vedono i treni alternativi.'],
      non_serve_piu: ['ok', 'Risposta inviata', 'I passeggeri sono informati dell\'arrivo in tempo.'],
    };
    const rispondi = async (s, c, b) => {
      if (b) b.disabled = true;
      try {
        await chiama('rispondi', { stato: s, coincidenza: c });
        notifica(...messaggi[s]);
      } catch (err) { toast('errore', 'Risposta non inviata', err.rete ? 'Connessione assente. Riprovare tra poco.' : err.message); }
      aggiorna(true);
    };
    schermo.querySelectorAll('[data-r]').forEach((b) => b.addEventListener('click', () => rispondi(b.dataset.r, b.dataset.c, b)));
    // Risposte meno frequenti in un foglio dal basso, per non affollare la scheda
    schermo.querySelectorAll('[data-altre]').forEach((b) => b.addEventListener('click', () => {
      const c = b.dataset.altre;
      const { f, chiudi } = apriFoglio(`<h2>Altre risposte</h2>
        <p class="muto">Treno ${esc(c)}. La risposta è inviata a tutti i passeggeri di questa coincidenza.</p>
        <button class="btn btn-secondario" data-s="stiamo_chiedendo">${ico('orologio')}Verifica in corso con la stazione</button>
        <button class="btn btn-secondario" data-s="non_serve_piu">${ico('spunta')}Non serve più: ritardo recuperato</button>
        <button class="btn btn-terziario" data-chiudi>Annulla</button>`);
      f.querySelector('[data-chiudi]').addEventListener('click', () => chiudi(false));
      f.querySelectorAll('[data-s]').forEach((x) => x.addEventListener('click', () => { chiudi(false); rispondi(x.dataset.s, c); }));
    }));
  }

  function dettaglioRichiesta(r) {
    const treni = r.treno || r.coincidenza ? ` · treno ${esc(r.treno || '?')} → ${esc(r.coincidenza || '?')}` : '';
    return `${r.fonte === 'sms' ? ' · via SMS' : ''}${treni}`;
  }
  function etichetta(s) {
    return { inviata: 'nuova', vista: 'letta', stiamo_chiedendo: 'verifica in corso', nessuna_risposta: 'in attesa da molto' }[s] || s;
  }
  function pillolaStato(s) {
    const cls = { inviata: 'arancio', vista: '', stiamo_chiedendo: '', nessuna_risposta: 'rossa' }[s] || '';
    return `<span class="pillola ${cls}">${esc(etichetta(s))}</span>`;
  }

  // Quando il capotreno ha lo schermo aperto, le richieste nuove diventano "vista"
  async function segnaVista() {
    if (segnaVistaInCorso || document.hidden || !stato || bloccato()) return;
    if (!stato.richieste.some((r) => r.stato === 'inviata')) return;
    segnaVistaInCorso = true;
    try {
      await chiama('rispondi', { stato: 'vista' });
    } catch (e) { /* riprova al prossimo giro */ }
    segnaVistaInCorso = false;
  }

  // ---------- 4. Notifiche ----------
  function paginaNotifiche() {
    const lista = leggiNotifiche();
    const oggi = new Date().toDateString();
    const quando = (iso) => {
      const d = new Date(iso);
      return d.toDateString() === oggi ? orario(iso) : d.toLocaleDateString(LOC, { day: 'numeric', month: 'short' });
    };
    const ICONA_N = { ok: 'spunta', info: 'campana', attenzione: 'attenzione', errore: 'x' };
    mostra(`
      <button class="indietro" data-torna>${ico('indietro')}Indietro</button>
      <h1>Notifiche</h1>
      <p class="muto">Tutti gli avvisi del servizio: ritardi, risposte del capotreno, messaggi inviati.</p>
      ${pushHtml()}
      ${lista.length ? `
        <div class="card">
          ${lista.map((n) => `<div class="notifica ${n.tipo} ${n.letta ? '' : 'nuova'}">
              <span class="icona-n">${ico(ICONA_N[n.tipo] || 'campana')}</span>
              <div class="testo-n"><b>${esc(n.titolo)}</b>${n.testo ? `<p>${esc(n.testo)}</p>` : ''}</div>
              <span class="quando">${quando(n.il)}</span>
            </div>`).join('')}
        </div>
        <button class="btn btn-distruttivo-tenue" id="svuota">${ico('cestino')}Cancella tutte le notifiche</button>`
      : `<div class="vuoto"><div class="icona-vuoto">${ico('campana')}</div><p class="sottotitolo" style="margin:0 0 4px;color:var(--testo)">Nessuna notifica</p><p class="muto">Qui compaiono ritardi, risposte del capotreno e conferme delle operazioni.</p></div>`}`);
    schermo.querySelector('[data-torna]').addEventListener('click', () => { if (history.length > 1) history.back(); else vai(casa()); });
    // Aperta la pagina, le notifiche sono lette
    if (lista.some((n) => !n.letta)) salvaNotifiche(lista.map((n) => ({ ...n, letta: true })));
    const sv = $('svuota');
    if (sv) sv.addEventListener('click', async () => {
      const si = await chiediConferma({ icona: 'cestino', titolo: 'Cancellare le notifiche?', testo: 'Le notifiche di questo telefono spariscono dall\'elenco. Non si possono recuperare.', si: 'Cancella tutte', classeSi: 'btn-distruttivo' });
      if (!si) return;
      salvaNotifiche([]);
      ultimaFirma = '';
      disegna();
      toast('ok', 'Notifiche cancellate');
    });
    collegaNotifiche(sessione());
  }

  // ---------- 5. Account / Profilo ----------
  function voce(id, icona, testo, extra) {
    const href = id.startsWith('#') ? id : '';
    const dentro = `${ico(icona)}${testo}${extra || ''}<span class="freccia">${ico('avanti')}</span>`;
    return href ? `<li><a class="voce" href="${href}">${dentro}</a></li>` : `<li><button id="${id}">${dentro}</button></li>`;
  }
  const NOMI_TEMA = { chiaro: 'Chiara', scuro: 'Scura', auto: 'Automatica' };

  function paginaAccount() {
    const s = sessione();
    const acc = leggiJson('coinc_account', {}) || {};
    const ct = leggiJson('coinc_capotreno', {}) || {};
    const nome = s === 'viaggiatore' ? acc.nome || 'Passeggero' : 'Capotreno';
    const sotto = s === 'viaggiatore' ? acc.email || '' : `${ct.tipo === 'cid' ? 'CID' : 'Matricola'} ${ct.codice || ''}${trenoCt() ? ` · treno ${trenoCt()}` : ''}`;
    const p = pref();
    const valore = (t, no) => `<span class="valore-voce" ${no ? 'translate="no"' : ''}>${t}</span>`;
    mostra(`
      <h1>${s === 'capotreno' ? 'Profilo' : 'Account'}</h1>
      <div class="card profilo-testa" style="margin-top:12px">
        <span class="avatar-grande">${s === 'viaggiatore' ? esc((nome[0] || 'P').toUpperCase()) : ico('tesserino')}</span>
        <div><p class="sottotitolo" style="margin:0">${esc(nome)}</p><p class="muto" style="margin:0">${esc(sotto)}</p></div>
      </div>
      ${s === 'capotreno' ? numeriUtiliHtml() : ''}
      <p class="titolo-gruppo">Impostazioni</p>
      <div class="card" style="padding-top:4px;padding-bottom:4px"><ul class="voci">
        ${voce('lingua', 'lingua', 'Lingua', valore(window.LINGUA.nomi[window.LINGUA.attuale], true))}
        ${voce('aspetto', 'luna', 'Aspetto', valore(NOMI_TEMA[p.tema] || 'Automatica'))}
        ${voce('#accessibilita', 'occhio', 'Accessibilità')}
        ${voce('#privacy', 'scudo', 'Preferenze privacy')}
        ${voce('installa', 'home', 'Aggiungere l\'app alla schermata Home')}
      </ul></div>
      ${s === 'viaggiatore' ? `<p class="titolo-gruppo">Viaggi</p>
      <div class="card" style="padding-top:4px;padding-bottom:4px"><ul class="voci">
        ${voce('prove-acc', 'documento', 'Prove di ritardo')}
        ${voce('#regole', 'regole', 'Regole dei biglietti e rimborsi')}
      </ul></div>` : ''}
      <p class="titolo-gruppo">Aiuto</p>
      <div class="card" style="padding-top:4px;padding-bottom:4px"><ul class="voci">
        ${voce('#assistenza', 'assistenza', 'Assistenza e contatti')}
        ${voce('#reclami', 'documento', 'Reclami')}
        ${voce('#opinione', 'stella', 'Valutazione dell\'app')}
        ${voce('#faq', 'aiuto', 'Domande frequenti')}
        ${voce('rivedi-guida', 'percorso', 'Rivedi la guida')}
        ${voce('#info', 'info', 'Info sull\'app')}
        <li><button id="elimina" class="rossa">${ico('cestino')}Elimina account</button></li>
      </ul></div>
      <button class="btn btn-distruttivo" id="esci" style="margin-top:22px">${ico('esci')}Esci</button>
      <p class="piccolo" style="text-align:center">Prototipo DE CIA · dati di prova, nessun costo. <a href="#regia">Area del gruppo (regia)</a></p>`);
    $('esci').addEventListener('click', esci);
    if ($('prove-acc')) $('prove-acc').addEventListener('click', apriProve);
    $('rivedi-guida').addEventListener('click', rivediGuida);
    $('installa').addEventListener('click', istruzioniHome);
    $('lingua').addEventListener('click', sceltaLingua);
    $('aspetto').addEventListener('click', sceltaAspetto);
    $('elimina').addEventListener('click', eliminaAccount);
  }

  function rivediGuida() {
    const s = sessione();
    scrivi(`coinc_guida_${s}`, '');
    scrivi('coinc_guida_dettaglio', '');
    if (paginaCorrente === casa()) { ultimaFirma = ''; disegna(true); } else vai(casa());
  }

  // Numeri utili per il capotreno (da verificare con Trenitalia prima del test vero)
  function numeriUtiliHtml() {
    const n = [
      ['assistenza', 'Sala Blu RFI (assistenza disabili)', '800 90 60 60', '800906060'],
      ['treno', 'Call center Trenitalia', '89 20 21', '892021'],
      ['attenzione', 'Emergenze', '112', '112'],
    ];
    return `<p class="titolo-gruppo">Numeri utili</p>
      <div class="card numeri-utili" style="padding-top:4px;padding-bottom:4px"><ul>
        ${n.map(([i, t, v, tel]) => `<li><a href="tel:${tel}">${ico(i)}<span>${esc(t)}</span><span class="tel" translate="no">${esc(v)}</span></a></li>`).join('')}
        <li><a>${ico('telefono')}<span>Capostazione di ${esc(D.viaggio.cambio)}</span><span class="tel" style="color:var(--testo-3)">da inserire</span></a></li>
      </ul></div>
      <p class="piccolo" style="margin:6px 2px 0">Numeri pubblici da ricontrollare prima del test. Nel servizio reale saranno presenti i numeri interni.</p>`;
  }

  // ---------- Aspetto e accessibilità ----------
  const PREF_BASE = { tema: 'auto', testo: 'normale', grassetto: false, contrasto: false, 'forme-bottoni': false, 'meno-movimento': false, vibrazione: true, lampo: false, voce: false, assistenza: false };
  const pref = () => ({ ...PREF_BASE, ...(leggiJson('coinc_pref', {}) || {}) });
  const temaScuro = (p) => p.tema === 'scuro' || (p.tema === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  function applicaPref(p) {
    const h = document.documentElement;
    h.setAttribute('data-tema', p.tema);
    h.classList.toggle('testo-grande', p.testo === 'grande');
    h.classList.toggle('testo-molto-grande', p.testo === 'molto-grande');
    ['grassetto', 'contrasto', 'forme-bottoni', 'meno-movimento'].forEach((c) => h.classList.toggle(c, Boolean(p[c])));
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', temaScuro(p) ? '#0E131A' : '#F5F7FA');
  }
  function cambiaPref(k, v) {
    const p = pref();
    p[k] = v;
    scrivi('coinc_pref', JSON.stringify(p));
    applicaPref(p);
  }
  if (window.matchMedia) {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const cambio = () => applicaPref(pref());
    if (mq.addEventListener) mq.addEventListener('change', cambio); else if (mq.addListener) mq.addListener(cambio);
  }

  function scelteTemaHtml() {
    const t = pref().tema;
    return `<div class="scelte" role="group" aria-label="Aspetto">${['chiaro', 'scuro', 'auto'].map((k) => `
      <button type="button" class="scelta" data-tema="${k}" aria-pressed="${t === k}">
        <span class="anteprima ${k === 'chiaro' ? 'chiara' : k === 'scuro' ? 'scura' : 'auto'}"><i></i><i></i><i></i><i></i></span>${NOMI_TEMA[k]}</button>`).join('')}</div>
      <p class="piccolo" style="margin:10px 0 0">Automatica segue l'impostazione del telefono.</p>`;
  }
  function collegaTema(radice, dopo) {
    radice.querySelectorAll('[data-tema]').forEach((b) => b.addEventListener('click', () => {
      cambiaPref('tema', b.dataset.tema);
      radice.querySelectorAll('[data-tema]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      if (dopo) dopo();
    }));
  }
  function sceltaAspetto() {
    const { f, chiudi } = apriFoglio(`<div class="icona-foglio">${ico('luna')}</div><h2>Aspetto</h2>${scelteTemaHtml()}
      <button class="btn btn-primario" data-ok style="margin-top:16px">Fatto</button>`);
    collegaTema(f);
    f.querySelector('[data-ok]').addEventListener('click', () => chiudi());
  }

  function interruttore(k, icona, titolo, spiega, extra) {
    const p = pref();
    return `<label class="voce-switch">${ico(icona)}<span class="testi-s"><b>${titolo}</b>${spiega ? `<span>${spiega}</span>` : ''}</span>
      <span class="switch"><input type="checkbox" role="switch" data-pref="${k}" ${p[k] ? 'checked' : ''} ${extra || ''}><i></i></span></label>`;
  }

  function paginaAccessibilita() {
    const p = pref();
    const livelli = ['normale', 'grande', 'molto-grande'];
    const nomiTesto = { normale: 'Normale', grande: 'Grande', 'molto-grande': 'Molto grande' };
    mostra(`
      <button class="indietro" data-torna>${ico('indietro')}${sessione() === 'capotreno' ? 'Profilo' : 'Account'}</button>
      <h1>Accessibilità</h1>
      <p class="muto">Impostazioni per vista, udito e mobilità. Le scelte restano su questo telefono.</p>
      <p class="titolo-gruppo">Aspetto</p>
      <div class="card">${scelteTemaHtml()}</div>
      <p class="titolo-gruppo">Vista</p>
      <div class="card">
        <p style="margin:0 0 10px"><b>Dimensione del testo</b> · <span id="nome-testo">${nomiTesto[p.testo] || 'Normale'}</span></p>
        <div class="cursore-testo"><span style="font-size:14px">A</span><input type="range" id="testo" min="0" max="2" step="1" value="${Math.max(0, livelli.indexOf(p.testo))}" aria-label="Dimensione del testo"><span style="font-size:22px">A</span></div>
      </div>
      <div class="card" style="padding-top:4px;padding-bottom:4px">
        ${interruttore('grassetto', 'documento', 'Testo in grassetto', 'Tutte le scritte più marcate.')}
        ${interruttore('contrasto', 'occhio', 'Aumenta il contrasto', 'Testi grigi più scuri e bordi più visibili.')}
        ${interruttore('forme-bottoni', 'regole', 'Forme dei bottoni', 'I link e i bottoni leggeri diventano sottolineati.')}
      </div>
      <p class="titolo-gruppo">Movimento</p>
      <div class="card" style="padding-top:4px;padding-bottom:4px">
        ${interruttore('meno-movimento', 'treno', 'Riduci il movimento', 'Niente animazioni: le pagine cambiano senza scorrere.')}
      </div>
      <p class="titolo-gruppo">Udito e avvisi</p>
      <div class="card" style="padding-top:4px;padding-bottom:4px">
        ${interruttore('vibrazione', 'telefono', 'Vibrazione', 'Il telefono vibra quando arriva un avviso.')}
        ${interruttore('lampo', 'attenzione', 'Lampeggio per gli avvisi', 'Lo schermo lampeggia per ritardi e risposte importanti: utile se la suoneria non è udibile.')}
        ${interruttore('voce', 'messaggio', 'Lettura degli avvisi ad alta voce', 'Il telefono legge gli avvisi con la sua voce.', 'speechSynthesis' in window ? '' : 'disabled')}
      </div>
      ${sessione() === 'viaggiatore' ? `<p class="titolo-gruppo">Mobilità</p>
      <div class="card" style="padding-top:4px;padding-bottom:4px">
        ${interruttore('assistenza', 'assistenza', 'Assistenza per la mobilità', 'Nella richiesta al capotreno viene indicata la necessità di assistenza, che richiede più tempo per il cambio.')}
      </div>` : ''}
      <p class="piccolo">Funzionano anche le impostazioni di accessibilità del telefono: VoiceOver o TalkBack, dimensione del testo e riduzione del movimento.</p>`);
    schermo.querySelector('[data-torna]').addEventListener('click', () => vai('account'));
    collegaTema(schermo);
    const r = $('testo');
    r.addEventListener('input', () => {
      const l = livelli[Number(r.value)] || 'normale';
      cambiaPref('testo', l);
      $('nome-testo').textContent = nomiTesto[l];
    });
    r.addEventListener('change', () => r.blur());
    schermo.querySelectorAll('[data-pref]').forEach((c) => c.addEventListener('change', () => {
      cambiaPref(c.dataset.pref, c.checked);
      if (c.dataset.pref === 'voce' && c.checked) parla('Gli avvisi verranno letti ad alta voce.');
      if (c.dataset.pref === 'lampo' && c.checked) lampeggia();
      if (c.dataset.pref === 'vibrazione' && c.checked) vibra(30);
      c.blur();
    }));
  }

  function vibra(ms) { if (navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { /* niente */ } } }
  function lampeggia() {
    const l = document.createElement('div');
    l.className = 'lampo';
    document.body.appendChild(l);
    setTimeout(() => l.remove(), 600);
  }
  function parla(testo) {
    if (!('speechSynthesis' in window)) return;
    try {
      const u = new SpeechSynthesisUtterance(testo);
      u.lang = LOC;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch (e) { /* niente */ }
  }

  // ---------- Preferenze privacy ----------
  const PRIVACY = [
    ['statistiche', 'Statistiche anonime', 'Conteggio anonimo dell\'uso delle funzioni, per migliorare l\'app.'],
    ['personalizzazione', 'Personalizzazione', 'Memorizzazione dei viaggi abituali, proposti in Home.'],
    ['posizione', 'Posizione', 'Rilevamento del treno e dell\'arrivo in stazione, senza inserimento manuale.'],
    ['comunicazioni', 'Notizie dal progetto', 'Comunicazioni periodiche sulle novità del progetto DE CIA.'],
  ];
  const leggiPrivacy = () => leggiJson('coinc_privacy', null);
  function salvaPrivacy(v) { scrivi('coinc_privacy', JSON.stringify({ ...v, il: new Date().toISOString() })); }

  function paginaPrivacy() {
    const pv = leggiPrivacy() || {};
    const quando = pv.il ? new Date(pv.il).toLocaleString(LOC, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
    mostra(`
      <button class="indietro" data-torna>${ico('indietro')}${sessione() === 'capotreno' ? 'Profilo' : 'Account'}</button>
      <h1>Preferenze privacy</h1>
      <p class="muto">Scelta dei dati utilizzabili. I dati necessari servono al funzionamento dell\'app (seguire il viaggio, avvisare il capotreno). Gli altri sono facoltativi e modificabili in qualsiasi momento.</p>
      <div class="fila-bottoni" style="margin:14px 0 4px">
        <button class="btn btn-primario" id="tutti-si">Consenti tutti</button>
        <button class="btn btn-secondario" id="tutti-no">Rifiuta tutti</button>
      </div>
      <p class="titolo-gruppo">Gestisci i servizi</p>
      <div class="card" style="padding-top:4px;padding-bottom:4px">
        <label class="voce-switch">${ico('scudo')}<span class="testi-s"><b>Necessari</b><span>Accesso, viaggi salvati e richieste al capotreno. Sempre attivi.</span></span>
          <span class="switch"><input type="checkbox" role="switch" checked disabled aria-label="Necessari"><i></i></span></label>
        ${PRIVACY.map(([k, t, s]) => `<label class="voce-switch">${ico({ statistiche: 'regia', personalizzazione: 'utente', posizione: 'percorso', comunicazioni: 'messaggio' }[k])}<span class="testi-s"><b>${t}</b><span>${s}</span></span>
          <span class="switch"><input type="checkbox" role="switch" data-privacy="${k}" ${pv[k] ? 'checked' : ''}><i></i></span></label>`).join('')}
      </div>
      <p class="titolo-gruppo">ID utente</p>
      <div class="card">
        <div class="codice" style="display:flex;align-items:center;gap:10px"><span class="id-utente" translate="no" style="flex:1">${esc(vid)}</span>
          <button class="btn btn-secondario btn-piccolo" id="copia-id" style="margin:0;width:auto">${ico('copia')}Copia</button></div>
        <p class="piccolo" style="margin:10px 0 0">${quando ? `Consenso aggiornato il ${esc(quando)}.` : 'Nessuna scelta effettuata: sono utilizzati solo i dati necessari.'} Per richieste sui dati personali indicare questo ID.</p>
      </div>
      <p class="piccolo">Prototipo: oggi l'app non raccoglie statistiche, posizione o contatti. Le scelte servono a provare la pagina con gli utenti.</p>`);
    schermo.querySelector('[data-torna]').addEventListener('click', () => vai('account'));
    const tutti = (v) => {
      const o = {};
      PRIVACY.forEach(([k]) => { o[k] = v; });
      salvaPrivacy(o);
      toast('ok', v ? 'Tutti i consensi accettati' : 'Tutti i consensi rifiutati', 'La scelta è modificabile in qualsiasi momento.');
      ultimaFirma = '';
      disegna(true);
    };
    $('tutti-si').addEventListener('click', () => tutti(true));
    $('tutti-no').addEventListener('click', () => tutti(false));
    schermo.querySelectorAll('[data-privacy]').forEach((c) => c.addEventListener('change', () => {
      const o = leggiPrivacy() || {};
      o[c.dataset.privacy] = c.checked;
      salvaPrivacy(o);
      toast('ok', 'Preferenza salvata');
      c.blur();
      ultimaFirma = '';
      disegna(true);
    }));
    $('copia-id').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(vid); toast('ok', 'ID copiato'); } catch (e) { window.prompt('Copia:', vid); }
    });
  }

  // ---------- Aiuto: assistenza, reclami, opinione, info, domande ----------
  const tornaAccount = () => `<button class="indietro" data-torna>${ico('indietro')}${sessione() === 'capotreno' ? 'Profilo' : 'Account'}</button>`;
  function collegaTorna() { schermo.querySelector('[data-torna]').addEventListener('click', () => vai('account')); }

  // I messaggi arrivano al gruppo DE CIA con lo stesso sistema del modulo del sito (gratis)
  async function mandaContatto(tipo, tratta, messaggio, email) {
    const acc = leggiJson('coinc_account', {}) || {};
    const ct = leggiJson('coinc_capotreno', {}) || {};
    const r = await fetch('/api/contatto', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        messaggio: `${messaggio}\n\n(${sessione() === 'capotreno' ? `Capotreno, ${ct.tipo === 'cid' ? 'CID' : 'matricola'} ${ct.codice || '?'}` : 'Passeggero'} · ID ${vid} · lingua ${window.LINGUA.attuale})`,
        nome: sessione() === 'viaggiatore' ? acc.nome || '' : 'Capotreno',
        email: email || '',
        tratta: `App Coincidenze · ${tratta}`,
        tipo,
        consenso: true,
      }),
    }).catch(() => null);
    if (!r) throw new Error('Connessione assente. Riprovare tra poco.');
    let j = {};
    try { j = await r.json(); } catch (e) { /* niente */ }
    if (!r.ok || !j.ok) throw new Error(j.errore || `Errore ${r.status}`);
  }

  function campoEmail() {
    const acc = leggiJson('coinc_account', {}) || {};
    return `<div class="campo"><label for="email-c">Email per la risposta (facoltativa)</label>
      <input type="email" id="email-c" autocomplete="email" value="${esc(sessione() === 'viaggiatore' ? acc.email || '' : '')}"></div>`;
  }
  function inviato(titolo, testo) {
    mostra(`${tornaAccount()}
      <div class="vuoto"><div class="icona-vuoto" style="background:var(--verde-tenue);color:var(--verde-testo)">${ico('spunta')}</div>
        <p class="sottotitolo" style="margin:0 0 4px;color:var(--testo)">${titolo}</p><p class="muto">${testo}</p></div>
      <a class="btn btn-primario" href="#account">Torna all'account</a>`);
    collegaTorna();
  }
  function collegaInvio(idBottone, prepara, tipo, tratta, titoloOk, testoOk) {
    $(idBottone).addEventListener('click', async (e) => {
      const dati = prepara();
      if (!dati) return;
      const b = e.currentTarget;
      b.disabled = true;
      const email = ($('email-c') && $('email-c').value.trim()) || '';
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { erroreCampo($('email-c'), 'L\'email non sembra giusta.'); b.disabled = false; return; }
      try {
        if (document.activeElement) document.activeElement.blur();
        await Promise.all([mandaContatto(tipo, dati.tratta || tratta, dati.testo, email), mostraCaricamento(800, 'Invio…')]);
        notifica('ok', titoloOk, testoOk);
        inviato(titoloOk, testoOk);
      } catch (err) {
        toast('errore', 'Messaggio non inviato', err.message);
        b.disabled = false;
      }
    });
  }

  function paginaAssistenza() {
    mostra(`${tornaAccount()}
      <h1>Assistenza e contatti</h1>
      <p class="muto">Per problemi con l\'app o domande sul servizio è possibile scrivere al gruppo DE CIA.</p>
      <div class="card" style="margin-top:14px">
        <h2>Contatta il gruppo DE CIA</h2>
        <div class="campo"><label for="testo-c">Descrizione della richiesta</label><textarea id="testo-c" maxlength="2000" placeholder="Per esempio: il treno non compare"></textarea></div>
        ${campoEmail()}
        <button class="btn btn-primario" id="invia-c">${ico('invia')}Invia il messaggio</button>
      </div>
      <p class="titolo-gruppo">Altri contatti</p>
      <div class="card numeri-utili" style="padding-top:4px;padding-bottom:4px"><ul>
        <li><a href="tel:892021">${ico('treno')}<span>Informazioni Trenitalia</span><span class="tel" translate="no">89 20 21</span></a></li>
        <li><a href="tel:800906060">${ico('assistenza')}<span>Sala Blu RFI, assistenza per persone con disabilità</span><span class="tel" translate="no">800 90 60 60</span></a></li>
        <li><a href="#faq">${ico('aiuto')}<span>Domande frequenti</span><span class="freccia" style="margin-left:auto;color:var(--testo-3)">${ico('avanti')}</span></a></li>
      </ul></div>
      <p class="piccolo">Numeri pubblici da ricontrollare. In caso di emergenza: 112.</p>`);
    collegaTorna();
    collegaInvio('invia-c', () => {
      const t = $('testo-c');
      if (!erroreCampo(t, t.value.trim().length < 5 ? 'Inserire almeno qualche parola.' : '')) return null;
      return { testo: t.value.trim() };
    }, 'domanda', 'Assistenza', 'Messaggio inviato', 'La risposta arriverà appena possibile.');
  }

  const MOTIVI_RECLAMO = ['Il capotreno non ha risposto', 'Coincidenza persa', 'Informazioni sbagliate (orari, binari, ritardo)', 'L\'app non funzionava', 'Altro'];
  let voto = 0;
  function paginaModulo(tipo) {
    if (tipo === 'reclami') {
      mostra(`${tornaAccount()}
        <h1>Reclami</h1>
        <p class="muto">Descrizione del problema riscontrato. Ogni reclamo viene letto e serve a migliorare il servizio.</p>
        <div class="card" style="margin-top:14px">
          <div class="campo"><label for="motivo-c">Di cosa si tratta?</label>
            <select id="motivo-c"><option value="">Selezionare…</option>${MOTIVI_RECLAMO.map((m) => `<option>${esc(m)}</option>`).join('')}</select></div>
          <div class="campo"><label for="testo-c">Cosa è successo?</label><textarea id="testo-c" maxlength="3000" placeholder="Giorno, treno e cosa è successo"></textarea></div>
          ${campoEmail()}
          <button class="btn btn-primario" id="invia-c">${ico('invia')}Invia il reclamo</button>
        </div>
        <p class="piccolo">Il reclamo è inviato al gruppo DE CIA, non a Trenitalia. Per un reclamo ufficiale a Trenitalia è disponibile il modulo su trenitalia.com.</p>`);
      collegaTorna();
      collegaInvio('invia-c', () => {
        const m = $('motivo-c');
        const t = $('testo-c');
        if (!erroreCampo(m, m.value ? '' : 'Selezionare un motivo.')) return null;
        if (!erroreCampo(t, t.value.trim().length < 5 ? 'Inserire almeno qualche parola.' : '')) return null;
        return { testo: `Motivo: ${m.value}\n\n${t.value.trim()}`, tratta: `Reclamo: ${m.value}` };
      }, 'altro', 'Reclamo', 'Reclamo inviato', 'Grazie. In presenza di un indirizzo email seguirà una risposta.');
      return;
    }
    const nomiVoto = ['', 'Pessima', 'Così così', 'Buona', 'Molto buona', 'Ottima'];
    mostra(`${tornaAccount()}
      <h1>Valutazione dell\'app</h1>
      <p class="muto">Valutazione dell\'esperienza con l\'app. Richiede pochi secondi.</p>
      <div class="card" style="margin-top:14px;text-align:center">
        <div class="stelle" role="radiogroup" aria-label="Voto">${[1, 2, 3, 4, 5].map((n) => `<button type="button" role="radio" aria-checked="${voto === n}" aria-label="${n} su 5" data-voto="${n}" class="${n <= voto ? 'si' : ''}">${ico('stella')}</button>`).join('')}</div>
        <p class="sottotitolo" id="nome-voto" style="margin:0 0 12px;min-height:24px">${nomiVoto[voto] || 'Selezionare le stelle'}</p>
        <div class="campo" style="text-align:left"><label for="testo-c">Aspetti positivi e da migliorare (facoltativo)</label><textarea id="testo-c" maxlength="2000"></textarea></div>
        <button class="btn btn-primario" id="invia-c">${ico('invia')}Invia</button>
      </div>`);
    collegaTorna();
    schermo.querySelectorAll('[data-voto]').forEach((b) => b.addEventListener('click', () => {
      voto = Number(b.dataset.voto);
      schermo.querySelectorAll('[data-voto]').forEach((x) => {
        x.classList.toggle('si', Number(x.dataset.voto) <= voto);
        x.setAttribute('aria-checked', String(Number(x.dataset.voto) === voto));
      });
      $('nome-voto').textContent = nomiVoto[voto];
      vibra(8);
    }));
    collegaInvio('invia-c', () => {
      if (!voto) { toast('attenzione', 'Manca il voto', 'Selezionare le stelle per un voto da 1 a 5.'); return null; }
      const t = $('testo-c').value.trim();
      const r = { testo: `Voto: ${voto} su 5 (${nomiVoto[voto]})${t ? `\n\n${t}` : ''}`, tratta: `Opinione: ${voto}/5` };
      voto = 0;
      return r;
    }, 'testimonianza', 'Opinione', 'Grazie per la valutazione', 'Ci aiuta a migliorare l\'app.');
  }

  function paginaInfo() {
    mostra(`${tornaAccount()}
      <h1>Info sull'app</h1>
      <div class="card profilo-testa" style="margin-top:14px">
        <span class="avatar-grande" style="background:var(--blu);color:#fff">${ico('percorso')}</span>
        <div><p class="sottotitolo" style="margin:0">Coincidenze</p><p class="muto" style="margin:0">Prototipo 0.4 · dicembre 2026</p></div>
      </div>
      <div class="card">
        <h2>Cos'è</h2>
        <p class="muto" style="margin:0">Un prototipo del progetto DE CIA per non perdere la coincidenza: il passeggero avvisa il capotreno, il capotreno chiede alla stazione e la risposta torna al passeggero. Serve per i test con gli utenti: il viaggio di prova è Bevilacqua → Monselice → Ferrara.</p>
      </div>
      <div class="card">
        <h2>Da dove vengono i dati</h2>
        <ul class="elenco">
          <li>Orari: ${esc(D.fonte)}.</li>
          <li>Binari e tempi di cambio: la nostra ricerca a ${esc(D.viaggio.cambio)}.</li>
          <li>Ritardi: nel prototipo li imposta il gruppo dalla Regia.</li>
        </ul>
      </div>
      <div class="card">
        <h2>Riconoscimenti</h2>
        <ul class="elenco">
          <li>Carattere Inter, licenza SIL Open Font.</li>
          <li>Icone in stile Lucide, licenza ISC.</li>
          <li>Mappe © OpenStreetMap (ODbL), mostrate con Leaflet, licenza BSD.</li>
        </ul>
      </div>
      <a class="btn btn-terziario" href="#regia">${ico('regia')}Area del gruppo DE CIA (regia)</a>`);
    collegaTorna();
  }

  function paginaFaq() {
    const s = sessione();
    const domande = s === 'capotreno' ? [
      ['Come collego il mio treno?', 'In "Il mio treno" si inserisce il numero del treno in servizio e si seleziona "Collega". Nel prototipo è disponibile il treno 16955.'],
      ['Dove vedo le richieste dei passeggeri?', 'In "A bordo", con una notifica per ogni nuova richiesta.'],
      ['Cosa vuol dire l\'icona viola?', 'Passeggero con disabilità o mobilità ridotta: richiede più tempo per il cambio. Queste richieste sono conteggiate a parte.'],
      ['Un messaggio è in un\'altra lingua', 'Il comando "Traduci" sotto il messaggio lo traduce. I numeri dei treni restano invariati.'],
      ['Come rispondo ai passeggeri?', 'Dopo il contatto con il capostazione si seleziona una risposta, inviata a tutti i passeggeri della coincidenza.'],
    ] : [
      ['Come seguo il mio viaggio?', 'Dalla Home si inserisce il numero del treno (riportato sul biglietto e sui tabelloni) o il codice del biglietto, quindi "Salva il viaggio".'],
      ['Quando posso avvisare il capotreno?', 'In caso di ritardo si attiva il bottone "Avvisa il capotreno". È sufficiente un tocco.'],
      ['Cosa succede dopo che ho avvisato?', 'Il capotreno legge la richiesta e verifica con la stazione. Ogni passaggio è visibile nella pagina del viaggio e la risposta arriva con una notifica.'],
      ['Passeggeri con disabilità o difficoltà motorie', 'Nella richiesta al capotreno è possibile attivare "Assistenza necessaria", anche in modo permanente da Account, Accessibilità.'],
      ['E se non c\'è internet?', 'La richiesta resta in attesa e viene inviata al ritorno del segnale. È disponibile anche un SMS già compilato.'],
      ['Quando spetta un rimborso?', 'Nella pagina del viaggio, alla voce "Rimborso", sono indicate le condizioni e la prova del ritardo salvata dall\'app.'],
    ];
    mostra(`${tornaAccount()}
      <h1>Domande frequenti</h1>
      <div style="margin-top:14px">${domande.map(([q, a]) => `<details class="card apri"><summary><span class="titolo-icona">${ico('aiuto')}${esc(q)}</span><span class="chevron">${ico('avanti')}</span></summary><div class="corpo"><p class="muto" style="margin:0">${esc(a)}</p></div></details>`).join('')}</div>
      <a class="btn btn-secondario" href="#assistenza">${ico('messaggio')}Altre domande: contattare il gruppo DE CIA</a>`);
    collegaTorna();
  }

  async function eliminaAccount() {
    const si = await chiediConferma({ icona: 'cestino', titolo: 'Eliminare l\'account?', testo: 'Saranno cancellati da questo telefono account, viaggi salvati, notifiche e preferenze privacy. L\'operazione non è reversibile.', si: 'Elimina account', classeSi: 'btn-distruttivo' });
    if (!si) return;
    const tieni = ['coinc_lingua', 'coinc_pref'];
    try {
      Object.keys(localStorage).filter((k) => k.startsWith('coinc_') && !tieni.includes(k)).forEach((k) => localStorage.removeItem(k));
    } catch (e) { /* niente */ }
    Object.keys(memoria).filter((k) => !tieni.includes(k)).forEach((k) => { delete memoria[k]; });
    vid = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2)).replace(/[^A-Za-z0-9-]/g, '');
    scrivi('coinc_vid', vid);
    stato = null;
    vai('benvenuto');
    toast('ok', 'Account eliminato', 'I dati sono stati cancellati da questo telefono.');
  }

  // ---------- Il punto di domanda in alto a sinistra ----------
  function apriNuvola() {
    if ($('nuvola')) return chiudiNuvola();
    const velo = document.createElement('div');
    velo.className = 'velo';
    velo.id = 'velo';
    const n = document.createElement('div');
    n.className = 'nuvola';
    n.id = 'nuvola';
    n.setAttribute('role', 'dialog');
    n.innerHTML = `<p>Serve aiuto?</p>
      <button class="btn btn-primario" data-n="guida">${ico('percorso')}Come funziona l'app</button>
      <button class="btn btn-secondario" data-n="faq">${ico('aiuto')}Domande frequenti</button>
      <button class="btn btn-secondario" data-n="assistenza">${ico('messaggio')}Contattaci</button>`;
    document.body.append(velo, n);
    $('tasto-aiuto').setAttribute('aria-expanded', 'true');
    velo.addEventListener('click', chiudiNuvola);
    n.querySelectorAll('[data-n]').forEach((b) => b.addEventListener('click', () => {
      chiudiNuvola();
      if (b.dataset.n === 'guida') {
        const g = guidaDellaPagina();
        if (g) { scrivi(`coinc_guida_${g}`, ''); avviaGuida(g); } else rivediGuida();
      } else vai(b.dataset.n);
    }));
  }
  function chiudiNuvola() {
    ['nuvola', 'velo'].forEach((id) => { const e = $(id); if (e) e.remove(); });
    $('tasto-aiuto').setAttribute('aria-expanded', 'false');
  }

  // ---------- Rimborso (dal dettaglio del viaggio) ----------
  const MOTIVI_RIMBORSO = {
    disagi: ['Rinuncia per disagi annunciati (sciopero, lavori)',
      'In caso di rinuncia al viaggio per sciopero o disagio annunciato prima della partenza, il biglietto regionale è di norma rimborsato per intero. La richiesta va presentata prima della partenza, nel canale di acquisto.'],
    cancellato: ['Treno cancellato',
      'In caso di cancellazione del treno è possibile rinunciare al viaggio con rimborso integrale, oppure partire con il primo treno utile con lo stesso biglietto.'],
    ritardo: ['Treno in ritardo', D.biglietto.rimborso[0]],
    coincidenza: ['Coincidenza persa',
      `Se si perde la coincidenza per il ritardo del primo treno conta il ritardo all'arrivo a destinazione. Il viaggio può proseguire con il treno successivo, con lo stesso biglietto.`],
  };
  let motivoRimborso = '';
  // Il viaggio per cui si chiede il rimborso: quello aperto, salvato o ancora da salvare
  function contestoRimborso() {
    const da = leggi('coinc_rimborso_da') === 'soluzione' ? 'soluzione' : 'viaggio';
    const v = da === 'soluzione' ? leggiJson('coinc_soluzione', null) : viaggioAperto();
    if (!v) return null;
    if (v.soluzione) return { da, V: contestoViaggio(v.soluzione, v.data, false), codice: v.codice || null };
    return { da, V: contestoViaggio(viaggioProvaSoluzione(), isoOggi(), true), codice: v.codice || null };
  }
  let prezzoRimborso = null;
  function paginaRimborso() {
    const { da, V, codice: codiceB } = contestoRimborso();
    const treni = V.s.tratti.map((t) => t.numero).join(' + ');
    const rotta = `${V.t1.da} → ${V.a}`;
    const prova = tutteProve().find((p) => p.data === V.data && V.s.tratti.some((t) => t.numero === p.treno));
    const prezzo = V.prova ? BV().prezzo : prezzoRimborso;
    const esito = esitoRimborso(V, prezzo);
    const m = MOTIVI_RIMBORSO[motivoRimborso];
    const perRitardo = motivoRimborso === 'ritardo' || motivoRimborso === 'coincidenza';
    mostra(`
      <button class="indietro" data-torna>${ico('indietro')}Viaggio</button>
      <h1>Rimborso</h1>
      <div class="riepilogo card" style="margin-top:12px">
        <h2>Viaggio</h2>
        <div class="riga-b" style="border:0;padding-top:0">${ico('percorso')}<span translate="no">${esc(rotta)}</span><span class="val">${esc(daIso(V.data).toLocaleDateString(LOC, { day: 'numeric', month: 'short' }))}</span></div>
        <div class="riga-b">${ico('treno')}Treni<span class="val" translate="no">${esc(treni)}</span></div>
        ${codiceB ? `<div class="riga-b">${ico('documento')}Codice<span class="val" translate="no">${esc(codiceB)}</span></div>` : ''}
        <div class="riga-b">${ico('orologio')}Ritardo all'arrivo<span class="val">${V.ritFinale ? `+${V.ritFinale} min` : 'nessuno'}</span></div>
        <div class="riga-b">${ico('biglietto')}Prezzo del biglietto${V.prova ? `<span class="val">${euro(prezzo)}</span>` : `<span class="val prezzo-r"><input type="text" inputmode="decimal" id="prezzo-r" aria-label="Prezzo del biglietto in euro" placeholder="0,00" value="${prezzo ? prezzo.toFixed(2).replace('.', ',') : ''}"> €</span>`}</div>
      </div>
      <p class="titolo-gruppo">Richiesta</p>
      <div class="card">
        <div class="campo" style="margin:0"><label for="motivo-r">Motivo della richiesta di rimborso</label>
          <select id="motivo-r"><option value="">Selezionare…</option>${Object.entries(MOTIVI_RIMBORSO).map(([k, [t]]) => `<option value="${k}" ${k === motivoRimborso ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>
        ${m ? `<div class="esito blu" style="margin:14px 0 0">${ico('info')}<span>${esc(m[1])}</span></div>
          ${perRitardo ? `<div class="esito ${esito.si ? 'verde' : 'giallo'}" style="margin:10px 0 0">${ico(esito.si ? 'spunta' : 'attenzione')}<span><b>Esito:</b> <span>${esc(esito.perche)}</span></span></div>
          <p class="piccolo" style="margin:10px 0 0">${prova ? 'La prova del ritardo salvata dall\'app è allegata.' : 'Nessuna prova del ritardo registrata per questo viaggio.'}</p>` : ''}` : ''}
        <button class="btn btn-primario" id="prepara-r" style="margin:14px 0 0" ${m ? '' : 'disabled'}>${ico('rimborso')}Prepara la richiesta</button>
      </div>
      <p class="titolo-gruppo">Condizioni</p>
      <div class="card">
        <ul class="elenco">${D.biglietto.rimborso.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
        <p class="piccolo" style="margin:0">${esc(D.biglietto.avvertenza)}</p>
      </div>`);
    schermo.querySelector('[data-torna]').addEventListener('click', () => vai(da));
    const pz = $('prezzo-r');
    if (pz) pz.addEventListener('change', () => {
      const n = parseFloat(pz.value.replace(',', '.'));
      prezzoRimborso = n > 0 && n < 1000 ? n : null;
      ultimaFirma = '';
      disegna(true);
    });
    $('motivo-r').addEventListener('change', (e) => { motivoRimborso = e.target.value; e.target.blur(); ultimaFirma = ''; disegna(true); });
    $('prepara-r').addEventListener('click', () => {
      const giorno = daIso(V.data).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
      let testo = `Richiesta di rimborso\nViaggio: ${rotta}, ${giorno}\nTreni: ${treni}${codiceB ? `\nBiglietto: ${codiceB}` : ''}${prezzo ? `\nPrezzo: ${prezzo.toFixed(2).replace('.', ',')} €` : ''}\nMotivo: ${m[0]}`;
      if (prova && perRitardo) testo += `\n\n${testoProva(prova)}`;
      const { f, chiudi } = apriFoglio(`<div class="icona-foglio">${ico('rimborso')}</div><h2>Richiesta pronta</h2>
        <p class="muto">Nel prototipo la richiesta non viene inviata. Il testo va copiato nel modulo di rimborso dell'impresa ferroviaria, oppure mostrato in biglietteria.</p>
        <p class="piccolo" translate="no" style="white-space:pre-wrap;padding:10px 12px;border-radius:12px;background:var(--sfondo);color:var(--testo-2)">${esc(testo)}</p>
        <button class="btn btn-primario" data-copia-r>${ico('copia')}Copia il testo</button>
        <button class="btn btn-terziario" data-chiudi>Chiudi</button>`);
      f.querySelector('[data-copia-r]').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(testo); toast('ok', 'Testo copiato'); } catch (e) { window.prompt('Copia:', testo); }
      });
      f.querySelector('[data-chiudi]').addEventListener('click', () => chiudi());
    });
  }



  function sceltaLingua() {
    const L = window.LINGUA.attuale;
    const voce = (cod, nome) => `<li><button data-l="${cod}" translate="no">${nome}${L === cod ? `<span class="freccia" style="color:var(--blu)">${ico('spunta')}</span>` : ''}</button></li>`;
    const { f, chiudi } = apriFoglio(`<div class="icona-foglio">${ico('lingua')}</div><h2>Lingua</h2>
      <ul class="voci" style="margin-bottom:12px">${Object.entries(window.LINGUA.nomi).map(([c, n]) => voce(c, n)).join('')}</ul>
      <button class="btn btn-terziario" data-chiudi>Annulla</button>`);
    f.querySelectorAll('[data-l]').forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.l === L) { chiudi(); return; }
      window.LINGUA.imposta(b.dataset.l);
    }));
    f.querySelector('[data-chiudi]').addEventListener('click', () => chiudi());
  }

  function istruzioniHome() {
    let testo;
    if (eStandalone()) testo = '<p class="muto">L\'app è già sulla schermata Home: è già in uso da lì.</p>';
    else if (eIOS()) testo = '<ol class="elenco"><li>Toccare il tasto <b>Condividi</b> (il quadrato con la freccia in su).</li><li>Scorrere e toccare <b>Aggiungi alla schermata Home</b>.</li><li>Toccare <b>Aggiungi</b>.</li><li>Riaprire l\'app dall\'icona: su iPhone le notifiche funzionano solo in questo modo.</li></ol>';
    else testo = '<ol class="elenco"><li>Toccare i tre puntini in alto a destra di Chrome.</li><li>Toccare <b>Aggiungi a schermata Home</b> (o <b>Installa app</b>).</li><li>Confermare.</li></ol>';
    const { f, chiudi } = apriFoglio(`<div class="icona-foglio">${ico('home')}</div><h2>Aggiungere l'app alla schermata Home</h2>${testo}<button class="btn btn-primario" data-ok>Chiudi</button>`);
    f.querySelector('[data-ok]').addEventListener('click', () => chiudi());
  }

  // ---------- Regia (solo per il gruppo) ----------
  function paginaRegia() {
    const v = stato.viaggio;
    const scelte = [0, 2, 4, 6, 8, 12];
    mostra(`
      <h1>Regia</h1>
      <p class="muto">Solo per i test. Le scelte effettuate qui sono visibili subito a passeggeri e capotreno; i passeggeri ricevono una notifica.</p>
      <div class="card">
        <h2>Ritardo previsto a ${esc(D.viaggio.cambio)}</h2>
        <div class="griglia">${scelte.map((s) => `<button class="btn btn-secondario ${s === v.ritardo_min ? 'scelto' : ''}" data-ritardo="${s}">${s} min</button>`).join('')}</div>
        <div class="riga"><input type="number" id="ritardo" min="0" max="180" inputmode="numeric" placeholder="Altro" aria-label="Altro ritardo in minuti"><button class="btn btn-secondario" id="imposta" style="margin:0">Imposta</button></div>
        <p class="piccolo" style="margin-top:10px">Margine reale adesso: <b>${v.margine_reale} min</b> (verde da 3 in su, giallo 0-2, rosso sotto 0).</p>
      </div>
      <div class="card">
        <h2>Impostazioni della prova</h2>
        <div class="campo"><label for="attr">Minuti per andare dal binario 6 al binario 1</label>
          <input type="number" id="attr" min="0" max="30" value="${v.minuti_attraversamento}"><p class="aiuto">Ipotesi: 4. Stefano lo misura a Monselice.</p></div>
        <div class="campo"><label for="timeout">Dopo quanti minuti senza risposta mostrare le alternative</label>
          <input type="number" id="timeout" min="1" max="60" value="${v.minuti_timeout}"></div>
        <button class="btn btn-primario" id="salva">Salva le impostazioni</button>
      </div>
      <div class="card">
        <h2>Richieste attive: ${stato.richieste.length}</h2>
        ${stato.richieste.map((r, i) => `<p class="piccolo" style="margin:0 0 4px">${esc(nomeRichiesta(r, i))}${assistenza(r) ? ' · con assistenza' : ''} · ${esc(etichetta(r.stato))}${dettaglioRichiesta(r)}${r.lingua && r.lingua !== 'it' ? ` · ${r.lingua.toUpperCase()}` : ''}</p>`).join('')}
        <button class="btn btn-distruttivo" id="azzera" style="margin-top:10px">${ico('cestino')}Ricomincia la prova da capo</button>
        <p class="piccolo">Cancella tutte le richieste e rimette il ritardo a 0.</p>
      </div>
      <div class="card">
        <h2>È arrivato un SMS?</h2>
        <p class="muto">Inserire qui i dati del messaggio: la richiesta entra nella lista del capotreno insieme a quelle dell'app.</p>
        <div class="riga">
          <div class="campo"><label for="sms-r-treno">Treno su cui è</label><input type="text" id="sms-r-treno" inputmode="numeric" maxlength="6"></div>
          <div class="campo"><label for="sms-r-coinc">Treno da prendere</label><input type="text" id="sms-r-coinc" inputmode="numeric" maxlength="6"></div>
        </div>
        <div class="campo"><label for="sms-r-codice">Codice (le 6 lettere e cifre alla fine dell'SMS)</label>
          <input type="text" id="sms-r-codice" maxlength="6" autocapitalize="characters"></div>
        <div class="campo"><label for="sms-r-nome">Nome o numero di chi scrive (facoltativo)</label>
          <input type="text" id="sms-r-nome" maxlength="60"></div>
        <div class="campo"><label for="sms-r-lingua">Lingua dell'SMS</label>
          <select id="sms-r-lingua">${Object.entries(window.LINGUA.nomi).map(([c, n]) => `<option value="${c}" translate="no">${n}</option>`).join('')}</select></div>
        <label class="voce-switch" style="margin:0 0 10px">${ico('assistenza')}<span class="testi-s"><b>Ha bisogno di assistenza</b><span>Disabilità o difficoltà motorie</span></span>
          <span class="switch"><input type="checkbox" role="switch" id="sms-r-assist"><i></i></span></label>
        <button class="btn btn-primario" id="sms-r-aggiungi">Aggiungi la richiesta</button>
        <p class="piccolo" style="margin:0">Numero che riceve gli SMS: ${stato.sms_numero ? esc(stato.sms_numero) : 'non ancora impostato (vedi la guida, parte E)'}.</p>
      </div>
      <p class="piccolo">Notifiche push: ${stato.notifiche.pronte ? 'configurate' : 'non ancora configurate (mancano le chiavi su Vercel, vedi la guida)'}.</p>
      <a class="btn btn-terziario" href="#${casa()}">${ico('indietro')}${sessione() ? 'Torna all\'app' : 'Torna alla scelta del ruolo'}</a>`);

    const imposta = async (corpo, messaggio) => {
      try {
        const r = await chiama('regia', corpo);
        toast('ok', messaggio, r.notifiche_inviate !== undefined ? `Notifiche push inviate: ${r.notifiche_inviate}.` : '');
      } catch (e) { toast('errore', 'Non riuscito', e.rete ? 'Non c\'è rete.' : e.message); }
      if (document.activeElement) document.activeElement.blur();
      aggiorna(true);
    };
    schermo.querySelectorAll('[data-ritardo]').forEach((b) =>
      b.addEventListener('click', () => imposta({ ritardo_min: Number(b.dataset.ritardo) }, `Ritardo impostato: ${b.dataset.ritardo} min`))
    );
    $('imposta').addEventListener('click', () => {
      const n = Number($('ritardo').value);
      if (Number.isInteger(n) && n >= 0) imposta({ ritardo_min: n }, `Ritardo impostato: ${n} min`);
    });
    $('salva').addEventListener('click', () =>
      imposta({ minuti_attraversamento: Number($('attr').value), minuti_timeout: Number($('timeout').value) }, 'Impostazioni salvate')
    );
    $('azzera').addEventListener('click', async () => {
      const si = await chiediConferma({ icona: 'cestino', titolo: 'Ricominciare la prova?', testo: 'Cancella tutte le richieste e rimette il ritardo a 0 per tutti.', si: 'Ricomincia da capo', classeSi: 'btn-distruttivo' });
      if (si) imposta({ azzera: true }, 'Prova ricominciata');
    });
    $('sms-r-aggiungi').addEventListener('click', async (e) => {
      const val = (id) => $(id).value.trim();
      const b = e.currentTarget;
      b.disabled = true;
      try {
        const r = await chiama('sms-regia', { treno: val('sms-r-treno'), coincidenza: val('sms-r-coinc'), codice: val('sms-r-codice'), nome: val('sms-r-nome'), lingua: $('sms-r-lingua').value, assistenza: $('sms-r-assist').checked });
        toast('ok', r.gia_presente ? 'Già presente' : 'Richiesta aggiunta', r.gia_presente ? 'Questa persona aveva già mandato la richiesta: nessun doppione.' : 'Il capotreno la vede nella lista.');
        ['sms-r-treno', 'sms-r-coinc', 'sms-r-codice', 'sms-r-nome'].forEach((id) => { $(id).value = ''; });
        $('sms-r-assist').checked = false;
      } catch (err) { toast('errore', 'Non aggiunta', err.message); }
      b.disabled = false;
      if (document.activeElement) document.activeElement.blur();
      setTimeout(() => aggiorna(true), 1500);
    });
  }

  // ---------- Guida del primo utilizzo ----------
  const PASSI_GUIDA = {
    viaggiatore: [
      { sel: '[data-tour="cerca"]', titolo: 'Aggiungi un treno', testo: 'Scrivere il numero del treno, oppure scegliere partenza, destinazione e orario e toccare "Trova treni". Poi salvare il viaggio con "Aggiungi viaggio".' },
      { sel: '[data-tour="tab-viaggi"]', titolo: 'I miei viaggi', testo: 'Elenco dei viaggi salvati. Quello in corso è in alto, con il ritardo reale. Sotto, i prossimi.' },
      { sel: '[data-tour="campanella"]', titolo: 'Le notifiche', testo: 'Ritardi, risposte del capotreno e conferme restano disponibili qui.' },
      { sel: '[data-tour="tab-account"]', titolo: 'Account', testo: 'Lingua, aspetto chiaro o scuro, accessibilità, privacy, regole dei biglietti e aiuto.' },
      { sel: '#tasto-aiuto', titolo: 'Serve aiuto?', testo: 'Il punto di domanda in alto a sinistra apre l\'aiuto sul funzionamento dell\'app.' },
    ],
    dettaglio: [
      { sel: '[data-tour="margine"]', titolo: 'Minuti per il cambio', testo: 'Minuti reali per la coincidenza a Monselice. Verde: sufficiente. Giallo: ridotto. Rosso: a rischio.' },
      { sel: '[data-tour="avvisa"]', titolo: 'Avvisa il capotreno', testo: 'In caso di ritardo il bottone si attiva: il capotreno viene informato del cambio e verifica con la stazione la possibilità di attesa.' },
      { sel: '[data-tour="sezioni"]', titolo: 'Informazioni sul viaggio', testo: 'Validità del biglietto, rimborso, prove di ritardo e treni alternativi.' },
    ],
    capotreno: [
      { sel: '[data-tour="treno-ct"]', titolo: 'Treno in corso', testo: 'Inserendo il numero del treno in servizio l\'app mostra fermate, ritardo e passeggeri in coincidenza.' },
      { sel: '[data-tour="tab-bordo"]', titolo: 'A bordo', testo: 'Qui arrivano in tempo reale le richieste dei passeggeri. Chi ha bisogno di assistenza ha un\'icona viola ed è contato a parte.' },
      { sel: '[data-tour="campanella"]', titolo: 'Le notifiche', testo: 'Nuove richieste e ritardi restano disponibili qui, in alto a destra.' },
      { sel: '[data-tour="tab-account"]', titolo: 'Profilo', testo: 'Numeri utili, aspetto, accessibilità e uscita.' },
      { sel: '#tasto-aiuto', titolo: 'Serve aiuto?', testo: 'Il punto di domanda in alto a sinistra apre l\'aiuto.' },
    ],
  };

  // Quale guida mostrare in questa pagina (null = nessuna)
  function guidaDellaPagina() {
    const s = sessione();
    if (s === 'viaggiatore' && paginaCorrente === 'home') return 'viaggiatore';
    if (s === 'viaggiatore' && paginaCorrente === 'viaggio') return 'dettaglio';
    if (s === 'capotreno' && paginaCorrente === 'treno') return 'capotreno';
    return null;
  }
  function forseGuida() {
    const g = guidaDellaPagina();
    if (!g || caricamentoVisibile || bloccato() || leggi(`coinc_guida_${g}`) === '1') return;
    if (g !== 'viaggiatore' && !stato) return;
    setTimeout(() => {
      if (!caricamentoVisibile && !bloccato() && guidaDellaPagina() === g && leggi(`coinc_guida_${g}`) !== '1') avviaGuida(g);
    }, 350);
  }

  function avviaGuida(ruolo) {
    const passi = PASSI_GUIDA[ruolo].filter((p) => document.querySelector(p.sel));
    if (!passi.length) return;
    guidaAttiva = true;
    $('toast-zona').innerHTML = '';
    const g = document.createElement('div');
    g.className = 'guida';
    g.setAttribute('role', 'dialog');
    g.setAttribute('aria-modal', 'true');
    g.innerHTML = '<div class="faro"></div><div class="fumetto"></div>';
    document.body.appendChild(g);
    const faro = g.querySelector('.faro');
    const fumetto = g.querySelector('.fumetto');
    let i = 0;
    const fine = () => {
      scrivi(`coinc_guida_${ruolo}`, '1');
      g.remove();
      guidaAttiva = false;
      window.removeEventListener('resize', posiziona);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      ultimaFirma = '';
      disegna();
    };
    function posiziona() {
      const el = document.querySelector(passi[i].sel);
      if (!el) return;
      const r = el.getBoundingClientRect();
      const pad = 6;
      const alto = Math.min(r.height + pad * 2, window.innerHeight * 0.55);
      faro.style.top = `${r.top - pad}px`;
      faro.style.left = `${r.left - pad}px`;
      faro.style.width = `${r.width + pad * 2}px`;
      faro.style.height = `${alto}px`;
      const h = fumetto.offsetHeight;
      const sotto = window.innerHeight - (r.top - pad + alto);
      let top = sotto > h + 24 ? r.top - pad + alto + 14 : r.top - pad - h - 14;
      top = Math.max(12, Math.min(top, window.innerHeight - h - 12));
      fumetto.style.top = `${top}px`;
    }
    function mostraPasso() {
      const p = passi[i];
      const ultimo = i === passi.length - 1;
      fumetto.innerHTML = `
        <p class="passo">Passo ${i + 1} di ${passi.length}</p>
        <h2>${esc(p.titolo)}</h2>
        <p>${esc(p.testo)}</p>
        <div class="comandi">
          <div class="puntini">${passi.map((_, k) => `<i class="${k === i ? 'si' : ''}"></i>`).join('')}</div>
          <div style="display:flex;gap:4px">
            ${ultimo ? '' : '<button class="btn btn-terziario btn-piccolo" data-salta>Salta</button>'}
            <button class="btn btn-primario btn-piccolo" data-avanti>${ultimo ? 'Inizia' : 'Avanti'}</button>
          </div>
        </div>`;
      const el = document.querySelector(p.sel);
      if (el && !p.sel.includes('tab-') && !p.sel.includes('campanella') && !p.sel.includes('aiuto')) {
        const r = el.getBoundingClientRect();
        const y = window.scrollY + r.top - Math.max(90, (window.innerHeight - Math.min(r.height, window.innerHeight * 0.55)) / 2 - 80);
        window.scrollTo(0, Math.max(0, y));
      }
      posiziona();
      fumetto.querySelector('[data-avanti]').addEventListener('click', () => { if (ultimo) fine(); else { i += 1; mostraPasso(); } });
      const s = fumetto.querySelector('[data-salta]');
      if (s) s.addEventListener('click', fine);
      fumetto.querySelector('[data-avanti]').focus();
    }
    window.addEventListener('resize', posiziona);
    mostraPasso();
  }

  // ---------- Notifiche push (fuori dall'app) ----------
  const eIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const eStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const pushSupportato = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

  function pushHtml() {
    const box = (testo, bottone) => `<div class="card tinta"><h2>Avvisi anche ad app chiusa</h2><p class="muto">${testo}</p>${bottone || ''}</div>`;
    if (!stato || !stato.notifiche || !stato.notifiche.pronte) return '';
    if (pushSupportato() && Notification.permission === 'granted' && leggi('coinc_push') === '1') {
      return `<div class="esito verde" style="margin:0 0 14px">${ico('spunta')}<span>Notifiche attive su questo telefono. <a href="#" id="prova-notifica">Invia una notifica di prova</a></span></div>`;
    }
    if (!pushSupportato()) {
      if (eIOS() && !eStandalone()) return box('Su iPhone occorre prima aggiungere l\'app alla schermata Home: tasto <b>Condividi</b>, poi <b>Aggiungi alla schermata Home</b>. Quindi riaprire l\'app dall\'icona.');
      return '<p class="piccolo">Questo browser non può ricevere notifiche ad app chiusa.</p>';
    }
    if (Notification.permission === 'denied') return box('Le notifiche sono bloccate per questo sito. Si riattivano dalle impostazioni del browser.');
    return box('Ritardi e risposte del capotreno vengono notificati anche ad app chiusa.', `<button class="btn btn-primario" id="attiva-notifiche">${ico('campana')}Attiva le notifiche</button>`);
  }

  function collegaNotifiche(ruolo) {
    const b = $('attiva-notifiche');
    if (b) b.addEventListener('click', async () => {
      b.disabled = true;
      try {
        const ok = await iscrivi(ruolo, true);
        if (ok) toast('ok', 'Notifiche attivate', 'Notifica di prova inviata.');
        else toast('errore', 'Notifiche non attivate', 'Serve il permesso del telefono.');
      } catch (e) {
        toast('errore', 'Notifiche non attivate', e.message);
      }
      ultimaFirma = '';
      aggiorna(true);
    });
    const p = $('prova-notifica');
    if (p) p.addEventListener('click', async (e) => {
      e.preventDefault();
      try {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        if (!sub) { scrivi('coinc_push', '0'); return aggiorna(true); }
        await iscrivi(ruolo, false);
        await chiama('push-prova', { endpoint: sub.endpoint });
        toast('ok', 'Prova inviata', 'Tra pochi secondi arriva la notifica.');
      } catch (err) { toast('errore', 'Prova non inviata', err.message); }
    });
  }

  function chiaveInByte(b64) {
    const pad = '='.repeat((4 - (b64.length % 4)) % 4);
    const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(raw, (c) => c.charCodeAt(0));
  }

  async function iscrivi(ruolo, chiediPermesso) {
    if (!pushSupportato() || !stato || !stato.notifiche.chiave) return false;
    if (Notification.permission !== 'granted') {
      if (!chiediPermesso) return false;
      const p = await Notification.requestPermission();
      if (p !== 'granted') return false;
    }
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chiaveInByte(stato.notifiche.chiave) });
    }
    await chiama('push-iscrivi', { subscription: sub.toJSON(), ruolo, vid });
    scrivi('coinc_push', '1');
    if (chiediPermesso) await chiama('push-prova', { endpoint: sub.endpoint }).catch(() => {});
    return true;
  }

  // Se il ruolo cambia, il telefono riceve le notifiche giuste
  function aggiornaIscrizione(ruolo) {
    if (leggi('coinc_push') === '1') iscrivi(ruolo, false).catch(() => {});
  }

  // ---------- Avvisi del viaggio sul banner del telefono (anche ad app chiusa) ----------
  // L'app chiede il permesso; poi il server (tabella app_promemoria, migrazione 008)
  // manda i promemoria all'ora giusta: prima della partenza, del cambio e dell'arrivo.
  // Il riquadro fisso della schermata di blocco (Attività in tempo reale) è solo per le app
  // dell'App Store: un'app web può mostrare i banner delle notifiche.
  const T = (x) => (window.LINGUA && window.LINGUA.t ? window.LINGUA.t(x) : x);
  // Istante di un orario (minuti dalla mezzanotte, ora italiana) in un giorno
  function istanteRoma(iso, min) {
    const [y, m, g] = iso.split('-').map(Number);
    const ipotesi = Date.UTC(y, m - 1, g, 0, min);
    const v = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date(ipotesi)).map((x) => [x.type, x.value]));
    const vista = Date.UTC(+v.year, +v.month - 1, +v.day, +v.hour, +v.minute);
    return new Date(ipotesi - (vista - ipotesi));
  }
  function avvisiDelViaggio(s, data) {
    const l = [];
    const primo = s.tratti[0];
    const bP = binarioDi(primo.numero, primo.da);
    l.push({ chiave: 'partenza', min: primo.partenza - 10, titolo: `Treno in partenza da ${primo.da}`,
      testo: `Il ${primo.categoria} ${primo.numero} per ${primo.capolinea} parte alle ${daMinuti(primo.partenza)}${bP ? `, binario ${bP}` : ''}.` });
    s.cambi.forEach((c, i) => {
      const dopo = s.tratti[i + 1];
      const b = binarioDi(dopo.numero, c.stazione);
      l.push({ chiave: `cambio-${i}`, min: s.tratti[i].arrivo - 5, titolo: 'Prepararsi a cambiare treno',
        testo: `Cambio al ${dopo.categoria} ${dopo.numero} a ${c.stazione} tra circa 5 minuti${b ? `, binario ${b}` : ''}. Ci sono ${c.minuti} minuti per il cambio.` });
    });
    const u = s.tratti[s.tratti.length - 1];
    const bA = binarioDi(u.numero, u.a);
    l.push({ chiave: 'arrivo', min: u.arrivo - 5, titolo: `In arrivo a ${u.a}`, testo: `Arrivo a ${u.a} tra circa 5 minuti${bA ? `, binario ${bA}` : ''}.` });
    return l.map((a) => ({ chiave: a.chiave, invia_alle: istanteRoma(data, a.min).toISOString(), titolo: T(a.titolo), testo: T(a.testo), link: '/app/#viaggio' }));
  }
  async function iscrizioneAttuale() {
    if (!pushSupportato()) return null;
    const reg = await navigator.serviceWorker.ready;
    return reg.pushManager.getSubscription();
  }
  async function programmaAvvisi(s, data, idv) {
    const sub = await iscrizioneAttuale();
    if (!sub) return false;
    await chiama('promemoria', { endpoint: sub.endpoint, vid, viaggio: idv, avvisi: avvisiDelViaggio(s, data) });
    scrivi(`coinc_avvisi_${idv}`, '1');
    return true;
  }
  function togliAvvisi(idv) {
    if (leggi(`coinc_avvisi_${idv}`) !== '1') return;
    scrivi(`coinc_avvisi_${idv}`, '');
    iscrizioneAttuale().then((sub) => sub && chiama('promemoria', { endpoint: sub.endpoint, viaggio: idv, togli: true })).catch(() => {});
  }
  // Subito dopo "Aggiungi viaggio": se il permesso c'è già si programmano gli avvisi,
  // altrimenti si spiega a cosa servono e si chiede il permesso
  function dopoAggiunta(s, data, idv) {
    if (!s) return;
    if (pushSupportato() && Notification.permission === 'granted' && leggi('coinc_push') === '1') {
      programmaAvvisi(s, data, idv).catch(() => {});
      return;
    }
    if (leggi('coinc_avvisi_non_ora') === '1') return;
    setTimeout(() => apriAvvisi(s, data, idv, true), 700);
  }
  function apriAvvisi(s, data, idv, primaVolta) {
    if (!s) return;
    const avvisi = avvisiDelViaggio(s, data);
    const es = avvisi.find((a) => a.chiave.startsWith('cambio')) || avvisi[0];
    const attivi = avvisiAttivi(idv);
    let parte;
    if (!pushSupportato() && eIOS() && !eStandalone()) {
      parte = `<div class="card tinta passi-ios"><p><b>Su iPhone gli avvisi arrivano solo con l'app sulla schermata Home:</b></p>
          <ol><li>In Safari toccare il tasto Condividi (il quadrato con la freccia).</li>
          <li>Scegliere Aggiungi alla schermata Home, poi Aggiungi.</li>
          <li>Aprire l'app dalla nuova icona e accedere di nuovo.</li>
          <li>Aggiungere di nuovo il viaggio.</li></ol></div>`;
    } else if (!pushSupportato()) parte = '<p class="muto">Questo browser non può mostrare avvisi ad app chiusa.</p>';
    else if (Notification.permission === 'denied') parte = '<div class="esito giallo">' + ico('attenzione') + '<span>Le notifiche sono bloccate. Si riattivano da Impostazioni del telefono, poi Notifiche, poi Coincidenze.</span></div>';
    else if (attivi) parte = `<div class="esito verde">${ico('spunta')}<span>Avvisi attivi per questo viaggio.</span></div>`;
    else parte = '';
    const puoAttivare = pushSupportato() && Notification.permission !== 'denied' && !attivi;
    const { f, chiudi } = apriFoglio(`
        <div class="anteprima-banner" aria-hidden="true">
          <span class="icona-app">${ico('percorso')}</span>
          <span class="testo-banner" translate="no"><span class="riga1"><b>Coincidenze</b><small>${esc(T('adesso'))}</small></span><b>${esc(es.titolo)}</b><span>${esc(es.testo)}</span></span>
        </div>
        <h2 style="margin-top:14px">Avvisi sul telefono</h2>
        <p class="muto">Con il permesso del telefono l'app manda un avviso sul banner, anche ad app chiusa e con lo schermo bloccato:</p>
        <ul class="elenco-avvisi">
          <li>${ico('partenza')}<span>10 minuti prima della partenza</span></li>
          ${s.cambi.length ? `<li>${ico('scambia')}<span>5 minuti prima del cambio, con il binario</span></li>` : ''}
          <li>${ico('arrivo')}<span>5 minuti prima dell'arrivo</span></li>
        </ul>
        ${parte}
        ${puoAttivare ? `<button class="btn btn-primario" id="av-attiva">${ico('campana')}Attiva gli avvisi</button>` : ''}
        ${attivi ? `<button class="btn btn-secondario" id="av-prova">${ico('campana')}Prova l'avviso del cambio</button>` : ''}
        <button class="btn btn-terziario" id="av-chiudi">${primaVolta && puoAttivare ? 'Non ora' : 'Chiudi'}</button>
        <p class="piccolo" style="text-align:left">Il riquadro fisso sulla schermata di blocco (Attività in tempo reale) è disponibile solo per le app scaricate dall'App Store. Per un'app web sono possibili i banner delle notifiche.</p>`);
    f.querySelector('#av-chiudi').addEventListener('click', () => {
      if (primaVolta && puoAttivare) scrivi('coinc_avvisi_non_ora', '1');
      chiudi(false);
    });
    const att = f.querySelector('#av-attiva');
    if (att) att.addEventListener('click', async () => {
      att.disabled = true;
      scrivi('coinc_avvisi_non_ora', '');
      try {
        if (!stato || !stato.notifiche || !stato.notifiche.pronte) await aggiorna(true);
        if (!stato || !stato.notifiche || !stato.notifiche.pronte) throw new Error('Avvisi non disponibili: serve la connessione a internet.');
        const ok = await iscrivi('viaggiatore', true);
        if (!ok) { toast('errore', 'Avvisi non attivati', 'Serve il permesso del telefono.'); chiudi(); return; }
        try { await programmaAvvisi(s, data, idv); } catch (e) {
          toast('errore', 'Promemoria non programmati', e.message);
          chiudi(); return;
        }
        notifica('ok', 'Avvisi attivati', 'Gli avvisi di partenza, cambio e arrivo arriveranno sul banner del telefono.');
        vibra(20);
        chiudi(false);
        setTimeout(() => { ultimaFirma = ''; disegna(); apriAvvisi(s, data, idv); }, 260);
      } catch (e) {
        toast('errore', 'Avvisi non attivati', e.message);
        att.disabled = false;
      }
    });
    const pr = f.querySelector('#av-prova');
    if (pr) pr.addEventListener('click', async () => {
      pr.disabled = true;
      try {
        const sub = await iscrizioneAttuale();
        if (!sub) throw new Error('Avvisi non attivi su questo telefono.');
        toast('info', 'Avviso in arrivo tra pochi secondi', 'Bloccare subito il telefono per vederlo sul banner.');
        await chiama('push-prova', { endpoint: sub.endpoint, titolo: es.titolo, testo: es.testo, attesa: 8 });
      } catch (e) { toast('errore', 'Prova non inviata', e.message); }
      pr.disabled = false;
    });
  }

  // ---------- Fai spesso questa tratta? Notifiche nei giorni e all'orario scelti ----------
  // Si programmano gli avvisi delle prossime 4 settimane (tabella app_promemoria) e si rinnovano
  // da soli quando si apre l'app. All'ora scelta il server aggiunge se il treno è in orario.
  const GIORNI_SETT = [['L', 'Lunedì'], ['M', 'Martedì'], ['M', 'Mercoledì'], ['G', 'Giovedì'], ['V', 'Venerdì'], ['S', 'Sabato'], ['D', 'Domenica']];
  const leggiAbituali = () => leggiJson('coinc_abituali', {}) || {};
  const salvaAbituali = (x) => scrivi('coinc_abituali', JSON.stringify(x));
  const giornoSett = (d) => (d.getDay() + 6) % 7; // 0 = lunedì
  const nomeGiornoBreve = (g) => new Date(2024, 0, 1 + g).toLocaleDateString(LOC, { weekday: 'short' });
  const giorniTesto = (l) => (l.length === 7 ? T('Tutti i giorni') : l.map(nomeGiornoBreve).join(', '));
  // Le prossime 4 settimane: i giorni scelti in cui i treni circolano davvero
  function dateAbituali(tratti, giorni) {
    const g = daIso(isoOggi());
    const out = [];
    for (let i = 0; i < 28; i += 1) {
      const d = new Date(g.getFullYear(), g.getMonth(), g.getDate() + i, 12);
      if (!giorni.includes(giornoSett(d)) || !TR || !TR.inOrario(d)) continue;
      const treni = TR.treniDelGiorno(d).map((c) => c.n);
      if (tratti.every((t) => treni.includes(t.numero))) out.push(isoDi(d));
    }
    return out;
  }
  async function programmaAbituale(id, ab) {
    const sub = await iscrizioneAttuale();
    if (!sub) return 0;
    const p = ab.tratti[0];
    const u = ab.tratti[ab.tratti.length - 1];
    const avvisi = dateAbituali(ab.tratti, ab.giorni).map((data) => ({
      chiave: `abit-${data}`,
      invia_alle: istanteRoma(data, minuti(ab.ora)).toISOString(),
      titolo: `${p.categoria} ${p.numero} · ${p.da} → ${u.a}`,
      testo: T(`Partenza da ${p.da} alle ${daMinuti(p.partenza)}.`),
      link: '/app/#viaggi',
    }));
    const r = await chiama('promemoria', { endpoint: sub.endpoint, vid, viaggio: `abit:${p.numero}:${window.LINGUA.attuale}:${id}`, avvisi });
    const l = leggiAbituali();
    l[id] = { ...ab, il: isoOggi() };
    salvaAbituali(l);
    return r.programmati || 0;
  }
  function togliAbituale(id) {
    const l = leggiAbituali();
    const ab = l[id];
    if (!ab) return;
    delete l[id];
    salvaAbituali(l);
    iscrizioneAttuale().then((sub) => sub && chiama('promemoria', { endpoint: sub.endpoint, viaggio: `abit:${ab.tratti[0].numero}:${window.LINGUA.attuale}:${id}`, togli: true })).catch(() => {});
  }
  function rinnovaAbituali() {
    if (!pushSupportato() || Notification.permission !== 'granted') return;
    const limite = new Date(); limite.setDate(limite.getDate() - 6);
    Object.entries(leggiAbituali()).filter(([, ab]) => ab.il < isoDi(limite)).forEach(([id, ab]) => programmaAbituale(id, ab).catch(() => {}));
  }
  function apriAbituale(s, data, idv) {
    const prima = leggiAbituali()[s.id];
    const p = s.tratti[0];
    const u = s.tratti[s.tratti.length - 1];
    let giorni = prima ? [...prima.giorni] : [0, 1, 2, 3, 4].filter((g) => dateAbituali(s.tratti, [g]).length);
    const serveHome = !pushSupportato() && eIOS() && !eStandalone();
    const bloccate = pushSupportato() && Notification.permission === 'denied';
    const ferma = serveHome || !pushSupportato() || bloccate;
    const { f, chiudi } = apriFoglio(`
        <h2 style="margin-bottom:2px">Fai spesso questa tratta?</h2>
        <p class="muto" style="margin:0 0 6px"><span translate="no">${esc(p.da)} → ${esc(u.a)}</span> · ${daMinuti(s.partenza)}</p>
        ${serveHome ? `<div class="card tinta passi-ios"><p><b>Su iPhone gli avvisi arrivano solo con l'app sulla schermata Home:</b></p>
          <ol><li>In Safari toccare il tasto Condividi (il quadrato con la freccia).</li>
          <li>Scegliere Aggiungi alla schermata Home, poi Aggiungi.</li>
          <li>Aprire l'app dalla nuova icona e accedere di nuovo.</li></ol></div>` : !pushSupportato() ? '<p class="muto">Questo browser non può mostrare avvisi ad app chiusa.</p>'
          : bloccate ? `<div class="esito giallo">${ico('attenzione')}<span>Le notifiche sono bloccate. Si riattivano da Impostazioni del telefono, poi Notifiche, poi Coincidenze.</span></div>` : ''}
        <label class="voce-switch riga-ab">${ico('campana')}<span class="testi-s"><b>Attiva le notifiche</b><span>L'app scrive se il treno è in orario.</span></span>
          <span class="switch"><input type="checkbox" role="switch" id="ab-si" checked><i></i></span></label>
        <div id="ab-scelte">
          <p class="etichetta-sezione">Nei giorni</p>
          <div class="giorni-ab" role="group" aria-label="Giorni della settimana">${GIORNI_SETT.map(([l, n], g) => `<button type="button" data-g="${g}" aria-label="${n}" aria-pressed="${giorni.includes(g)}"><span translate="no">${esc(LOC === 'it-IT' ? l : nomeGiornoBreve(g).slice(0, 2))}</span></button>`).join('')}</div>
          <p class="piccolo" id="ab-nota" style="text-align:left;margin:8px 0 0" hidden></p>
          <p class="etichetta-sezione">A quest'ora</p>
          <label class="ora-ab">${ico('orologio')}<input type="time" id="ab-ora" aria-label="Orario della notifica" value="${prima ? prima.ora : hhmm(Math.max(0, s.partenza - 30))}"></label>
        </div>
        <div class="due-bottoni"><button class="btn btn-secondario" data-chiudi>Annulla</button><button class="btn btn-primario" id="ab-ok" ${ferma && !prima ? 'disabled' : ''}>Conferma</button></div>`);
    const si = f.querySelector('#ab-si');
    const nota = () => {
      const senza = giorni.filter((g) => !dateAbituali(s.tratti, [g]).length);
      const n = f.querySelector('#ab-nota');
      n.hidden = !senza.length;
      n.textContent = 'Nei giorni in cui il treno non circola la notifica non arriva.';
    };
    nota();
    si.addEventListener('change', () => { f.querySelector('#ab-scelte').classList.toggle('spente', !si.checked); });
    f.querySelectorAll('[data-g]').forEach((b) => b.addEventListener('click', () => {
      const g = +b.dataset.g;
      giorni = giorni.includes(g) ? giorni.filter((x) => x !== g) : [...giorni, g].sort();
      b.setAttribute('aria-pressed', String(giorni.includes(g)));
      vibra(4);
      nota();
    }));
    f.querySelector('[data-chiudi]').addEventListener('click', () => chiudi(false));
    f.querySelector('#ab-ok').addEventListener('click', async (e) => {
      const b = e.currentTarget;
      if (!si.checked) { togliAbituale(s.id); toast('ok', 'Notifiche disattivate'); chiudi(); return; }
      if (!giorni.length) { toast('info', 'Scegliere almeno un giorno'); return; }
      if (ferma) { chiudi(false); return; }
      b.disabled = true;
      try {
        if (!stato || !stato.notifiche || !stato.notifiche.pronte) await aggiorna(true);
        if (!stato || !stato.notifiche || !stato.notifiche.pronte) throw new Error('Avvisi non disponibili: serve la connessione a internet.');
        if (!(await iscrivi('viaggiatore', leggi('coinc_push') !== '1'))) { toast('errore', 'Avvisi non attivati', 'Serve il permesso del telefono.'); b.disabled = false; return; }
        const ab = { tratti: s.tratti.map((t) => ({ categoria: t.categoria, numero: t.numero, da: t.da, a: t.a, partenza: t.partenza, arrivo: t.arrivo })), giorni, ora: f.querySelector('#ab-ora').value || hhmm(s.partenza - 30) };
        const n = await programmaAbituale(s.id, ab);
        // Con il permesso già dato si attivano anche gli avvisi del viaggio salvato (partenza, cambio, arrivo)
        if (leggiViaggi().some((v) => v.id === idv)) programmaAvvisi(s, data, idv).catch(() => {});
        notifica(n ? 'ok' : 'attenzione', n ? 'Notifiche attivate' : 'Nessuna notifica in programma', n ? `Arrivano alle ${ora(ab.ora)}, nei giorni scelti.` : 'Nei giorni scelti il treno non circola.');
        vibra(20);
        chiudi();
      } catch (err) { toast('errore', 'Avvisi non attivati', err.message); b.disabled = false; }
    });
  }

  // ---------- Avvio ----------
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/app/sw.js', { scope: '/app/' }).catch(() => {});
  }
  $('treno-caricamento').innerHTML = CORSA;
  $('marchio').innerHTML = ico('percorso');
  $('tasto-aiuto').innerHTML = ico('aiuto');
  $('tasto-aiuto').setAttribute('aria-haspopup', 'dialog');
  $('tasto-aiuto').addEventListener('click', apriNuvola);
  applicaPref(pref());
  $('logo').addEventListener('click', (e) => { e.preventDefault(); vai(casa()); });
  window.addEventListener('scroll', () => {
    $('barra').classList.toggle('ombra', window.scrollY > 4);
    $('barra').classList.toggle('titolo-fisso', window.scrollY > 44);
  }, { passive: true });
  $('tasto-indietro').addEventListener('click', () => { const t = schermo.querySelector('[data-torna]'); if (t) t.click(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) aggiorna(true); });
  window.addEventListener('online', () => aggiorna(true));
  window.addEventListener('offline', () => { senzaRete = true; ultimaFirma = ''; disegna(); });

  stato = statoDiRiserva();
  if (!stato.salvato_il) stato = null;
  paginaCorrente = rottaValida(location.hash.slice(1));
  history.replaceState(null, '', `#${paginaCorrente}`);
  const servonoDati = ['viaggio', 'bordo', 'regia'].includes(paginaCorrente);
  const inizio = Date.now();
  $('scritta-caricamento').textContent = servonoDati ? testoCaricamento(paginaCorrente) : 'Un attimo…';
  disegna(true);
  aggiorna(true).finally(() => {
    if (!stato) { stato = statoDiRiserva(); disegna(true); }
    setTimeout(nascondiCaricamento, Math.max(0, 700 - (Date.now() - inizio)));
  });
  setTimeout(rinnovaAbituali, 5000);
  setInterval(() => { if (!document.hidden) aggiorna(false); }, OGNI_MS);
})();
