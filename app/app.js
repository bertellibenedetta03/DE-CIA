// DE CIA · Prototipo dell'app fiuu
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
    persone: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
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
    // Marchio definitivo (Figma "Marchio FIUU", pagina Linee guida): riempie tutta l'altezza; spostato un po' a sinistra per il centro ottico
    logo: '<path transform="translate(1.81 0) scale(0.03125)" fill="#1C1B19" stroke="none" d="M544.2 380.5C546.1 362.9 561.9 350.3 579.5 352.2C597.1 354.1 609.7 369.9 607.8 387.5L575.4 682.5C575.4 682.5 575.4 682.5 575.4 682.5C573.1 703.1 564.3 722.3 550.2 737.5C536.1 752.6 517.5 762.7 497.1 766.4C476.8 770.1 455.8 767.1 437.3 757.9C418.8 748.7 403.7 733.8 394.4 715.4C394.4 715.4 394.3 715.4 394.3 715.3L316.6 561.6C313.5 555.5 308.5 550.5 302.3 547.4C296.2 544.4 289.3 543.3 282.5 544.5C275.7 545.7 269.6 549 264.8 554C260.1 559 257.1 565.3 256.3 572.1L235.8 739.9C233.6 757.4 217.7 769.9 200.1 767.8C182.6 765.6 170.1 749.7 172.2 732.1L192.7 564.3C192.7 564.3 192.7 564.3 192.7 564.3C195.3 543.9 204.3 524.8 218.4 509.9C232.6 495 251.2 485 271.5 481.5C291.7 477.9 312.6 481 331 490.2C349.4 499.4 364.3 514.3 373.6 532.6C373.6 532.6 373.6 532.6 373.7 532.7L451.4 686.4L451.7 687C454.9 692.9 459.8 697.7 465.7 700.6C471.9 703.7 478.9 704.7 485.7 703.5C492.5 702.2 498.7 698.8 503.4 693.8C508.1 688.8 511 682.3 511.8 675.5L544.2 380.5ZM288 160C358.7 160 416 217.3 416 288C416 358.7 358.7 416 288 416C217.3 416 160 358.7 160 288C160 217.3 217.3 160 288 160ZM288 224C252.7 224 224 252.7 224 288C224 323.3 252.7 352 288 352C323.3 352 352 323.3 352 288C352 252.7 323.3 224 288 224ZM576 0C593.7 0 608 14.3 608 32C608 49.7 593.7 64 576 64L160 64C134.5 64 110.1 74.1 92.1 92.1C74.1 110.1 64 134.5 64 160L64 288C64 305.7 49.7 320 32 320C14.3 320 0 305.7 0 288L0 160C0 117.6 16.9 76.9 46.9 46.9C76.9 16.9 117.6 0 160 0L576 0Z"/>',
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
    tazza: '<path d="M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5Z"/><path d="M17 11h1.5a2.5 2.5 0 0 1 0 5H17M8 3v2M12 3v2"/>',
    bagno: '<circle cx="7" cy="4" r="1.6"/><circle cx="17" cy="4" r="1.6"/><path d="M12 3v18M5 9h4v6H8v5H6v-5H5ZM17 8.5l-3 7h2v4.5h2v-4.5h2Z"/>',
    acqua: '<path d="M9 2h6M10 2v4l-2 3v11a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V9l-2-3V2M8 13h8"/>',
    accesso: '<circle cx="11" cy="4" r="1.8"/><path d="M11 8v6h5l2.5 5M11 10.5h4"/><path d="M8.5 11.5a5 5 0 1 0 6 7"/>',
    salva: '<path d="M7 3h10a2 2 0 0 1 2 2v16l-7-4.5L5 21V5a2 2 0 0 1 2-2Z"/>',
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
      <path d="M2 3h38v14H2a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" fill="#6E95EF"/>
      <path d="M43 3h38v14H43z" fill="#6E95EF"/>
      <path d="M84 3h30c8 0 14 6 16 12v1a1 1 0 0 1-1 1H84z" fill="#6E95EF"/>
      <g fill="#fff"><rect x="5" y="6" width="7" height="4" rx="1"/><rect x="15" y="6" width="7" height="4" rx="1"/><rect x="25" y="6" width="7" height="4" rx="1"/>
      <rect x="47" y="6" width="7" height="4" rx="1"/><rect x="57" y="6" width="7" height="4" rx="1"/><rect x="67" y="6" width="7" height="4" rx="1"/>
      <rect x="88" y="6" width="7" height="4" rx="1"/><rect x="98" y="6" width="7" height="4" rx="1"/><path d="M110 6h4c4 0 8 2 10 5h-14z"/></g>
      <rect x="1" y="12" width="128" height="1.6" fill="#1F2125"/>
      <g fill="var(--testo)"><circle cx="9" cy="19" r="2.4"/><circle cx="33" cy="19" r="2.4"/><circle cx="50" cy="19" r="2.4"/><circle cx="74" cy="19" r="2.4"/><circle cx="91" cy="19" r="2.4"/><circle cx="118" cy="19" r="2.4"/></g>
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
  // Schermata iniziale con il nome dell'app: resta almeno 1,5 secondi, poi sfuma
  function togliAvvio(alTermine) {
    const a = $('avvio');
    if (!a) return;
    const resta = Math.max(0, (alTermine ? 700 : 1500) - (performance.now() - (window.__avvio || 0)));
    setTimeout(() => {
      a.classList.add('via');
      setTimeout(() => { a.remove(); applicaPref(pref()); if (alTermine) alTermine(); else { avvisoPrivacy(); forseArriva(); forseGuida(); } }, 350);
    }, resta);
  }
  // Il treno dell'ingresso arriva solo quando si vede: finiti schermata iniziale, avviso privacy e caricamento
  const INGRESSI = { benvenuto: 'profilo', 'accesso-viaggiatore': 'accesso', 'accesso-capotreno': 'accesso' };
  function forseArriva() {
    if (INGRESSI[paginaCorrente] && !$('avvio') && !caricamentoVisibile && !bloccato()) window.INGRESSO.arriva();
  }
  // Accesso riuscito: il treno riparte, poi si apre l'app
  async function partiEdEntra(scritta, ruolo, prima) {
    await window.INGRESSO.parti(scritta);
    if (prima) prima();
    entra(ruolo);
    window.INGRESSO.scopri(forseGuida);
  }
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
      forseArriva();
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
      const firma = JSON.stringify([paginaCorrente, stato.viaggio, stato.richieste, stato.gia_risposte, stato.risposte, stato.mia, stato.notifiche, stato.sms_numero, leggi('coinc_coda'), leggi('coinc_prove')]);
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
  // conX: una X sempre visibile in alto a destra, per i fogli lunghi
  // Tutte le schede a comparsa funzionano allo stesso modo: tasto "Chiudi" in fondo
  // (sempre visibile), scorrimento verso il basso, tocco fuori dalla scheda.
  const CHIUDI = '<button type="button" class="btn btn-chiudi" data-chiudi>Chiudi</button>';
  function apriFoglio(html) {
    foglioAperto = true;
    document.documentElement.classList.add('con-foglio');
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
      // La pagina sotto si può ridisegnare subito: se si aspettasse la fine dell'animazione,
      // la pagina nuova (per esempio il rimborso) comparirebbe solo alla risposta del server
      foglioAperto = Boolean(document.querySelector('.foglio:not(.chiude)'));
      document.documentElement.classList.toggle('con-foglio', foglioAperto);
      setTimeout(() => {
        f.remove();
        forseArriva();
        if (ridisegna !== false) { ultimaFirma = ''; disegna(); aggiorna(true); }
      }, 200);
    };
    const tastoChiudi = () => { const b = f.querySelector('[data-chiudi]'); if (b) b.click(); else chiudi(); };
    f.addEventListener('click', (e) => { if (e.target === f) tastoChiudi(); });
    fermaPaginaSotto(f);
    trascinaPerChiudere(f, tastoChiudi);
    return { f, chiudi };
  }
  // Con una scheda aperta il dito scorre solo la scheda: se sotto il dito non c'è niente che può
  // scorrere in quella direzione, il gesto si ferma qui e non muove la pagina sotto (serve su iPhone)
  function fermaPaginaSotto(f) {
    let da = null;
    f.addEventListener('touchstart', (e) => { da = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
    f.addEventListener('touchmove', (e) => {
      if (!da || e.touches.length !== 1 || !e.cancelable) return;
      if (e.target.closest('input[type="range"], .leaflet-container')) return;
      const dx = da.x - e.touches[0].clientX;
      const dy = da.y - e.touches[0].clientY;
      const lato = Math.abs(dx) > Math.abs(dy);
      for (let x = e.target; x && x !== f; x = x.parentElement) {
        const st = getComputedStyle(x);
        if (lato && x.scrollWidth > x.clientWidth + 1 && /auto|scroll/.test(st.overflowX)) return;
        if (!lato && x.scrollHeight > x.clientHeight + 1 && /auto|scroll/.test(st.overflowY)
          && (dy > 0 ? x.scrollTop + x.clientHeight < x.scrollHeight - 1 : x.scrollTop > 0)) return;
      }
      e.preventDefault();
    }, { passive: false });
  }
  // Si trascina la scheda verso il basso. Dentro un elenco che scorre, solo quando è già in cima
  function trascinaPerChiudere(f, chiudi) {
    const card = f.querySelector('.card');
    let t0 = null;
    let dy = 0;
    const inCima = (el) => {
      for (let x = el; x && x !== f; x = x.parentElement) if (x.scrollTop > 0) return false;
      return true;
    };
    f.addEventListener('touchstart', (e) => {
      const t = e.touches[0];
      t0 = e.touches.length === 1 && card.contains(e.target) && !e.target.closest('input[type="range"]') && (e.target.closest('.maniglia') || inCima(e.target))
        ? { x: t.clientX, y: t.clientY, ora: e.timeStamp, attivo: false } : null;
      dy = 0;
    }, { passive: true });
    f.addEventListener('touchmove', (e) => {
      if (!t0) return;
      const t = e.touches[0];
      dy = t.clientY - t0.y;
      if (!t0.attivo) {
        const dx = Math.abs(t.clientX - t0.x);
        if (Math.abs(dy) < 6 && dx < 6) return;
        if (dy <= 0 || dx > dy) { t0 = null; return; }
        t0.attivo = true;
        f.classList.add('trascina');
      }
      if (e.cancelable) e.preventDefault();
      card.style.transform = `translateY(${Math.max(0, dy)}px)`;
    }, { passive: false });
    const fine = (e) => {
      if (!t0 || !t0.attivo) { t0 = null; return; }
      const veloce = dy > 30 && dy / Math.max(1, e.timeStamp - t0.ora) > 0.5;
      t0 = null;
      f.classList.remove('trascina');
      if (e.type === 'touchend' && (dy > 90 || veloce)) { f.classList.add('via'); card.style.transform = 'translateY(100%)'; chiudi(); } else card.style.transform = '';
    };
    f.addEventListener('touchend', fine);
    f.addEventListener('touchcancel', fine);
  }

  function chiediConferma({ icona, titolo, testo, si, classeSi }) {
    return new Promise((ok) => {
      const { f, chiudi } = apriFoglio(`
        <div class="icona-foglio ${classeSi === 'btn-distruttivo' ? 'rossa' : ''}">${ico(icona)}</div>
        <h2>${esc(titolo)}</h2>
        <p class="muto">${esc(testo)}</p>
        <button class="btn ${classeSi}" data-si>${esc(si)}</button>
        ${CHIUDI}`);
      f.querySelector('[data-si]').addEventListener('click', () => { chiudi(false); ok(true); });
      f.querySelector('[data-chiudi]').addEventListener('click', () => { chiudi(false); ok(false); });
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
        ${CHIUDI}`);
    const tr = f.querySelector('#sms-treno');
    const co = f.querySelector('#sms-coinc');
    const vaiSms = f.querySelector('#sms-vai');
    const pulisci = (x) => x.value.replace(/[^0-9]/g, '').slice(0, 6);
    const prepara = () => {
      // L'SMS parte nella lingua di chi scrive
      const testo = (S[`testo_${window.LINGUA.attuale}`] || S.testo)(pulisci(tr) || '…', pulisci(co) || '…', codice);
      f.querySelector('#sms-anteprima').textContent = testo;
      if (vaiSms) vaiSms.href = linkSms(numero, testo);
    };
    tr.addEventListener('input', prepara);
    co.addEventListener('input', prepara);
    prepara();
    f.querySelector('[data-chiudi]').addEventListener('click', () => chiudi());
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
    if (!s) return h === 'privacy' ? h : 'benvenuto'; // la privacy si legge anche prima di entrare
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
    if (prima === 'viaggi') schedaViaggi = 'viaggi'; // la prossima volta si riparte dai viaggi
    paginaCorrente = r;
    animaPagina = true;
    verso = profondita(r) > profondita(prima) ? 'avanti' : profondita(r) < profondita(prima) ? 'indietro-p' : 'scheda';
    if (navigator.vibrate && verso === 'scheda' && pref().vibrazione) vibra(4);
    window.scrollTo(0, 0);
    if (riapriPerso && r !== 'rimborso' && r !== riapriPerso.da && !(r === 'viaggi' && schedaViaggi === 'prove')) riapriPerso = null;
    // L'animazione di caricamento compare quando si apre un viaggio o quando si entra
    // o si esce dall'app; le altre pagine scorrono come in un'app, senza attese
    if ((r === 'viaggio' && prima !== 'rimborso') || (SCHEDE_FUORI.includes(prima) !== SCHEDE_FUORI.includes(r) && ![r, prima].some((x) => ['regia', 'privacy'].includes(x)))) mostraCaricamento(r === 'viaggio' ? 900 : 650, testoCaricamento(r));
    ultimaFirma = '';
    disegna(true);
    aggiorna(true);
  });
  function testoCaricamento(r) {
    return { viaggio: 'Caricamento del viaggio…', treno: 'Caricamento del treno…', bordo: 'Caricamento del treno…', regia: 'Apro la regia…' }[r] || 'Un attimo…';
  }

  function cornice() {
    const s = sessione();
    window.INGRESSO.mostra(INGRESSI[paginaCorrente] || '');
    coloreBarra();
    forseArriva();
    const conSchede = Boolean(s) && CON_SCHEDE.includes(paginaCorrente);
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
        ? [{ id: 'treno', nome: 'Il mio treno', icona: 'treno' }, { id: 'bordo', nome: 'A bordo', icona: 'persone' }, { id: 'account', nome: 'Profilo', icona: 'utente' }]
        : [{ id: 'home', nome: 'Home', icona: 'casa' }, { id: 'viaggi', nome: 'I miei viaggi', icona: 'biglietto' }, { id: 'account', nome: 'Account', icona: 'utente' }];
      const attiva = ['viaggio', 'rimborso'].includes(paginaCorrente) ? 'viaggi' : SOTTO_ACCOUNT.includes(paginaCorrente) ? 'account'
        : ['soluzioni', 'soluzione'].includes(paginaCorrente) ? 'home'
          : PAGINE_STAZIONI.includes(paginaCorrente) ? (s === 'capotreno' ? 'treno' : 'home') : paginaCorrente;
      nav.innerHTML = `<div class="dentro">${schede.map((t) => `<a class="tab ${t.id === attiva ? 'attiva' : ''}" href="#${t.id}" data-tour="tab-${t.id}" ${t.id === attiva ? 'aria-current="page"' : ''}>${ico(t.icona)}<span>${t.nome}</span>${t.id === 'bordo' ? '<span data-badge-bordo></span>' : ''}</a>`).join('')}</div>`;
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
    // In Home il nome dell'app, sempre visibile (si scrive in dati.js, voce nome_app)
    const inHome = paginaCorrente === 'home';
    const tt = inHome ? D.nome_app : t && t.dataset.titolo;
    $('barra').classList.toggle('con-nome', inHome);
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
        <div class="icona-eroe">${ico('logo')}</div>
        <h1 class="nome-app" translate="no">${esc(D.nome_app)}</h1>
      </div>
      <div class="ruoli" role="group" aria-label="Profilo di accesso">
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
      <p class="piede-i"><a href="#privacy">Leggi la privacy</a><a href="#regia">Area del gruppo DE CIA (regia)</a></p>`);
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

  // ---------- Accesso con Google ----------
  // Accesso vero, senza server: si va sulla pagina di Google e si torna su /app/ con un
  // "id_token" dopo il #. Google lo consegna solo agli indirizzi registrati; "stato" e "nonce",
  // creati qui e usati una volta sola, garantiscono che la risposta sia per questa richiesta.
  // Serve solo a leggere nome ed email, che restano sul telefono. Se un giorno il server dovrà
  // fidarsi di questo accesso, dovrà controllare lui la firma del token.
  const googleAttivo = () => Boolean(D.google && D.google.client_id && D.google.siti.includes(location.origin));
  const LOGO_GOOGLE = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
  const casuale = () => Array.from(crypto.getRandomValues(new Uint8Array(24))).map((b) => b.toString(16).padStart(2, '0')).join('');
  function vaiAGoogle() {
    if (navigator.onLine === false) { toast('errore', 'Connessione assente', 'L\'accesso con Google richiede internet.'); return; }
    const attesa = { stato: casuale(), nonce: casuale(), il: Date.now() };
    scrivi('coinc_google_attesa', JSON.stringify(attesa));
    location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
      client_id: D.google.client_id,
      redirect_uri: `${location.origin}/app/`,
      response_type: 'id_token',
      scope: 'openid email profile',
      state: attesa.stato,
      nonce: attesa.nonce,
      prompt: 'select_account',
      hl: window.LINGUA.attuale,
    })}`);
  }
  // Al ritorno da Google. Dà null se l'app non è stata aperta da lì, altrimenti l'esito da mostrare.
  function ritornoDaGoogle() {
    const p = new URLSearchParams(location.hash.slice(1));
    if (!p.has('state') || !(p.has('id_token') || p.has('error'))) return null;
    history.replaceState(null, '', location.pathname); // il token non resta nell'indirizzo
    const attesa = leggiJson('coinc_google_attesa', null);
    scrivi('coinc_google_attesa', '');
    // Pagina di ritorno aperta due volte (capita su iPhone): se si è già dentro va bene così
    if (!attesa && sessione()) return null;
    const errore = ['errore', 'Accesso con Google non riuscito', 'Riprovare, oppure usare email e password.'];
    if (!attesa || attesa.stato !== p.get('state') || Date.now() - attesa.il > 15 * 60000) return errore;
    if (p.get('error') === 'access_denied') return ['info', 'Accesso con Google annullato'];
    try {
      const parte = p.get('id_token').split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const d = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(parte), (c) => c.charCodeAt(0))));
      const giusto = d.aud === D.google.client_id && d.nonce === attesa.nonce
        && ['https://accounts.google.com', 'accounts.google.com'].includes(d.iss) && emailValida(d.email || '');
      if (!giusto) return errore;
      const email = d.email.toLowerCase();
      const nome = String(d.given_name || d.name || email.split('@')[0]).trim().slice(0, 40);
      const prima = leggiJson('coinc_account', null);
      // Se su questo telefono c'era già l'account con la stessa email, la sua password resta valida
      const resto = prima && prima.email === email ? prima : { creato_il: new Date().toISOString() };
      scrivi('coinc_account', JSON.stringify({ ...resto, nome, email, google: true }));
      scrivi('coinc_sessione', 'viaggiatore');
      scrivi('coinc_ruolo', 'viaggiatore');
      return ['ok', 'Accesso eseguito', `Accesso effettuato come ${nome}.`];
    } catch (e) { return errore; }
  }

  let modoAccesso = 'crea';
  function paginaAccessoViaggiatore() {
    const crea = modoAccesso === 'crea';
    const account = leggiJson('coinc_account', null);
    mostra(`
      ${barraIndietro()}
      <h1>${crea ? 'Creazione dell\'account' : 'Accesso'}</h1>
      <p class="muto">${crea ? 'L\'account consente di seguire le richieste e ricevere gli avvisi sul viaggio.' : 'Accesso con email e password dell\'account.'}</p>
      ${googleAttivo() ? `<button type="button" class="btn btn-google" id="con-google">${LOGO_GOOGLE}<span>Continua con Google</span></button>
      <p class="oppure"><span>oppure</span></p>` : ''}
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
    if ($('con-google')) $('con-google').addEventListener('click', vaiAGoogle);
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
        await partiEdEntra('Creazione dell\'account…', 'viaggiatore', () => scrivi('coinc_account', JSON.stringify({ nome, email, impronta: imp, creato_il: new Date().toISOString() })));
        notifica('ok', 'Account creato', 'Per iniziare, cercare il treno nella Home.');
      } else {
        if (!account || account.email !== email) {
          erroreCampo(emailEl, 'Nessun account con questa email su questo telefono. Selezionare "Nuovo account".');
          return;
        }
        if (!account.impronta) { erroreCampo(emailEl, 'Questo account usa Google: toccare "Continua con Google".'); return; }
        if (account.impronta !== imp) { erroreCampo(pwEl, 'Password non corretta.'); return; }
        document.activeElement.blur();
        await partiEdEntra('Accesso in corso…', 'viaggiatore');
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
      await partiEdEntra('Controllo il codice…', 'capotreno', () => scrivi('coinc_capotreno', JSON.stringify({ tipo: modoCapotreno, codice: v, il: new Date().toISOString() })));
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
  // Prossimi viaggi: scheda neutra. Sopra ogni viaggio "Condividi" ed "Elimina";
  // gli stessi due tasti compaiono scorrendo la scheda verso sinistra.
  let vaiCarta = ''; // arrivando dai risultati: il viaggio da mostrare e mettere in evidenza
  function cardViaggio(v) {
    const id = esc(v.id);
    return `<div class="voce-v${vaiCarta === v.id ? ' trovata' : ''}" data-carta="${id}">
        <div class="testa-sv">
          <b>${esc(giornoTitolo(solDelViaggio(v).data))}</b>
          <button type="button" data-condividi="${id}">${ico('condividi')}Condividi</button>
          <button type="button" class="rosso" data-elimina="${id}">${ico('cestino')}Elimina</button>
        </div>
        <div class="scorri-v" data-scorri="${id}">
          <div class="sotto-v">
            <button type="button" class="condividi-v" data-condividi="${id}" aria-label="Condividi il viaggio">${ico('condividi')}</button>
            <button type="button" class="elimina-v" data-elimina="${id}" data-subito aria-label="Elimina il viaggio">${ico('cestino')}</button>
          </div>
          <div class="davanti-v">${viaggioInCorso(v) ? cardInCorso(v) : cardProssimo(v)}</div>
        </div>
      </div>`;
  }
  // Il cambio da fare, in evidenza nella scheda, con il colore del margine
  function cambioInScheda(v) {
    const { s, data, prova } = solDelViaggio(v);
    if (!s.cambi.length) return '';
    const V = contestoViaggio(prova ? viaggioProvaSoluzione() : s, data, Boolean(prova));
    return s.cambi.map((c, i) => {
      const cl = i ? 'verde' : V.colore;
      const destra = !i && V.persa ? 'Coincidenza persa' : `${i ? c.minuti : V.minuti} min`;
      return `<span class="cambio-v ${cl}">${ico('scambia')}<b>Cambio a ${esc(c.stazione)}</b><em>${destra}</em></span>`;
    }).join('');
  }
  function cardProssimo(v) {
    const { s } = solDelViaggio(v);
    const u = s.tratti[s.tratti.length - 1];
    return `<button class="riga-pv" data-apri="${esc(v.id)}">
        <span class="testo-pv">
          <b><span>${daMinuti(s.partenza)}</span> <span translate="no">${esc(s.tratti[0].da)}</span></b>
          <b><span>${daMinuti(s.arrivo)}</span> <span translate="no">${esc(u.a)}</span></b></span>
        <span class="lato-pv">${s.tratti.map(sigla).join('')}</span>
        ${ico('avanti')}
        ${cambioInScheda(v)}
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
    return `<div class="gruppo-v2"><button class="card-viaggio2" data-apri="${esc(v.id)}">
        <span class="testa-v2 sv-${cl}" ${prova ? '' : `data-sv data-data="${esc(data)}" data-p="${s.partenza}" data-a="${s.arrivo + Math.max(0, ritardoArrivo(s, data))}"`}>
          <b class="stato-v2">${esc(testo)}</b>
        </span>
        <span class="corpo-v2">
          <span class="sigle-v2">${s.tratti.map(sigla).join('')}</span>
          <span class="riga-v2"><b>${daMinuti(s.partenza)}</b><span class="st-v2" translate="no">${esc(p.da)}</span>${ritHtml(ritardi[0])}</span>
          ${cambioInScheda(v) || `<span class="dur-v2">${ico('giu')}${durataTesto(s.durata)}</span>`}
          <span class="riga-v2"><b>${daMinuti(s.arrivo)}</b><span class="st-v2" translate="no">${esc(u.a)}</span>${ritHtml(ritardi[1])}</span>
        </span>
      </button></div>`;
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
    schermo.querySelectorAll('[data-apri]').forEach((b) => b.addEventListener('click', () => {
      scrivi('coinc_viaggio_aperto', b.dataset.apri);
      vai('viaggio');
    }));
    schermo.querySelectorAll('[data-scorri]').forEach(collegaScorri);
    schermo.querySelectorAll('[data-elimina]').forEach((b) => b.addEventListener('click', async () => {
      vibra(15);
      if (b.dataset.subito === undefined && !(await confermaRimozione())) return;
      rimuoviViaggio(b.dataset.elimina);
      ultimaFirma = '';
      disegna(true);
    }));
    schermo.querySelectorAll('[data-condividi]').forEach((b) => b.addEventListener('click', () => {
      const v = leggiViaggi().find((x) => x.id === b.dataset.condividi);
      if (!v) return;
      vibra(6);
      const { s, data } = solDelViaggio(v);
      condividiViaggio(s, data);
    }));
  }
  const confermaRimozione = () => chiediConferma({ icona: 'cestino', titolo: 'Eliminare il viaggio?', testo: 'Il viaggio sarà tolto da "I miei viaggi" e i suoi avvisi saranno interrotti.', si: 'Elimina', classeSi: 'btn-distruttivo' });
  function rimuoviViaggio(id) {
    salvaViaggi(leggiViaggi().filter((x) => x.id !== id));
    togliAvvisi(id);
    toast('ok', 'Viaggio rimosso');
  }
  // Scorrere la scheda verso sinistra scopre i tasti Condividi ed Elimina
  const LARGO_TASTI = 160;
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
      base = el.classList.contains('aperto') ? -LARGO_TASTI : 0;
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
      metti(Math.max(-LARGO_TASTI - 24, Math.min(0, base + dx)), false);
    });
    const fine = (e) => {
      if (dito !== e.pointerId) return;
      dito = null;
      if (!attivo) return;
      attivo = false;
      const apri = base + dx < -LARGO_TASTI / 2;
      el.classList.toggle('aperto', apri);
      metti(apri ? -LARGO_TASTI : 0, true);
      if (apri) vibra(6);
    };
    davanti.addEventListener('pointerup', fine);
    davanti.addEventListener('pointercancel', fine);
    // Dopo lo scorrimento, o con i tasti scoperti, il tocco non apre il viaggio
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
  function saluto() {
    const h = Math.floor(oraRoma() / 60);
    return h >= 5 && h < 13 ? 'Buongiorno' : h >= 13 && h < 18 ? 'Buon pomeriggio' : 'Buonasera';
  }
  function paginaHome() {
    const acc = leggiJson('coinc_account', {}) || {};
    const recenti = leggiRecenti();
    mostra(`
      <p class="saluto">${saluto()}${acc.nome ? `, ${esc(acc.nome)}` : ''}</p>
      <p class="sotto-saluto">Aggiungi un treno</p>
      <div data-tour="cerca">
        ${pianificaHtml(leggiRicercaTreni())}
      </div>
      ${recenti.length ? `<p class="etichetta-sezione">Ricerche recenti</p>
      <div class="recenti">${recenti.map((x, i) => `
        <button class="riga-cg" data-recente="${i}">
          ${fotoStazione(chiaveStazione(x.da), 'mini')}
          <span class="t-cg"><span class="rotta-r"><span translate="no">${esc(x.da)}</span>${ico('frecciadx')}<span translate="no">${esc(x.a)}</span></span></span>
          <span class="freccia">${ico('avanti')}</span>
        </button>`).join('')}</div>` : ''}
      <p class="etichetta-sezione">Lo sapevi che</p>
      <div class="sapevi" role="list">${LO_SAPEVI.map(([i, t], k) => `<div class="sapevi-c" role="listitem" style="--i:${k}"><span>${ico(i)}</span><p>${esc(t)}</p></div>`).join('')}</div>`);
    collegaPianifica();
    collegaRecenti();
  }

  // ---------- Posizione e stazioni preferite ----------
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

  function collegaRecenti() {
    schermo.querySelectorAll('[data-recente]').forEach((b) => b.addEventListener('click', () => {
      const x = leggiRecenti()[+b.dataset.recente];
      if (!x) return;
      salvaRicercaTreni({ ...leggiRicercaTreni(), da: x.da, a: x.a, arrivo: false, data: isoOggi(), ora: oraAdesso() });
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
  const SEGNO_TRENO = '<svg class="segno-fs" viewBox="0 0 26 16" aria-hidden="true"><path d="M7 15 13.2 3.6C14.3 1.7 15.9 1 18 1h7.5l-1.6 3h-5.6c-1 0-1.6.4-2.1 1.3L10.6 15Z" fill="currentColor"/><path d="M1 15 7.2 3.6C8.3 1.7 9.9 1 12 1h1.6l-1.6 3h-.1c-1 0-1.6.4-2.1 1.3L4.6 15Z" fill="currentColor" opacity="0.55"/></svg>';
  const siglaDa = (categoria, numero) => `<span class="sigla-t" translate="no">${SEGNO_TRENO}${esc(categoria)} ${esc(numero)}</span>`;
  const sigla = (t) => siglaDa(t.categoria, t.numero);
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
  // Con la parola "Binario" dentro lo stesso rettangolo del numero
  const boxBinario = (b) => (b ? `<span class="bin bin-p"><small>Binario</small><b translate="no">${esc(b)}</b></span>` : '');
  const boxBin = (b) => (b ? `<span class="bin" role="img" aria-label="Binario ${esc(b)}"><b translate="no">${esc(b)}</b></span>` : '');

  function leggiRicercaTreni() {
    const base = { da: 'Bevilacqua', a: 'Ferrara', data: isoOggi(), ora: oraAdesso(), arrivo: false };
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
  const leggiRecenti = () => (leggiJson('coinc_ricerche_recenti', []) || []).filter((x) => !x.treno);
  // Le ultime tratte cercate
  function aggiungiRecente(r) {
    const l = leggiRecenti().filter((x) => x.da !== r.da || x.a !== r.a);
    l.unshift({ da: r.da, a: r.a });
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
    const campo = (id, icona, etichetta, valore, freccia) => `
        <button type="button" class="campo-p ${id === 'p-quando' ? 'contorno' : ''}" id="${id}">
          <span class="ic-p">${ico(icona)}</span>
          <span class="testo-p"><small>${etichetta}</small><b ${id === 'p-quando' ? '' : 'translate="no"'}>${esc(valore)}</b></span>
          ${freccia ? `<span class="freccia">${ico('avanti')}</span>` : ''}
        </button>`;
    return `<div class="pianifica">
        <div class="coppia-p">
          ${campo('p-da', 'partenza', 'Partenza', r.da)}
          <div class="tasti-p">
            <button type="button" class="tondo-p" id="p-scambia" aria-label="Inverti partenza e arrivo">${ico('scambia')}</button>
          </div>
          ${campo('p-a', 'arrivo', 'Destinazione', r.a)}
        </div>
        ${campo('p-quando', 'orologio', 'Quando', quandoTesto(r), true)}
        <button type="button" class="btn btn-primario" id="p-trova">${ico('frecciadx')}Trova treni</button>
      </div>`;
  }

  function collegaPianifica() {
    const r = leggiRicercaTreni();
    const salva = (x) => { salvaRicercaTreni(x); ultimaFirma = ''; disegna(true); };
    $('p-scambia').addEventListener('click', () => { vibra(6); salva({ ...r, da: r.a, a: r.da }); });
    $('p-da').addEventListener('click', () => scegliStazione('da'));
    $('p-a').addEventListener('click', () => scegliStazione('a'));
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
        ${CHIUDI}`);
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
        <button type="button" class="btn btn-primario" id="q-ok">Conferma</button>
        ${CHIUDI}`);
    f.querySelector('[data-chiudi]').addEventListener('click', () => chiudi(false));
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
        .filter((x) => x.arrivo > adesso);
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
        <button class="chip-p chip-quando" id="ris-quando">${ico('orologio')}<span>${esc(quandoTesto(r))}</span>${ico('giu')}</button>
      </div>
      ${tutte.length && inizio > 0 ? `<button class="altri-t centro" id="prima">${ico('su')}Prima</button>` : ''}
      <div class="lista-sol">${corpo}</div>
      ${tutte.length && inizio + N < tutte.length ? `<button class="altri-t centro" id="dopo">${ico('giu')}Dopo</button>` : ''}
      <p class="piccolo" style="text-align:left;margin-top:14px">Orario ufficiale Trenitalia (dati aperti). Indice di tranquillità: calcolato dall'app con i cambi e i minuti per cambiare, non con i ritardi reali.</p>`);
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
    // Una sola anteprima aperta alla volta
    schermo.querySelectorAll('[data-sol]').forEach((b) => b.addEventListener('click', () => {
      const apri = b.getAttribute('aria-expanded') !== 'true';
      solAperta = apri ? idSoluzione(soluzioniViste[+b.dataset.sol], r.data) : '';
      vibra(4);
      schermo.querySelectorAll('[data-sol]').forEach((x) => {
        const si = apri && x === b;
        x.setAttribute('aria-expanded', String(si));
        $(x.getAttribute('aria-controls')).hidden = !si;
      });
      if (apri) $(b.getAttribute('aria-controls')).querySelector('[data-aggiungi]').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }));
    schermo.querySelectorAll('[data-aggiungi]').forEach((b) => b.addEventListener('click', () => aggiungiSoluzione(soluzioniViste[+b.dataset.aggiungi], r.data)));
    schermo.querySelectorAll('[data-gia]').forEach((b) => b.addEventListener('click', () => { schedaViaggi = 'viaggi'; vaiCarta = b.dataset.gia; vai('viaggi'); }));
  }

  function cardSoluzione(s, i, data, salvati) {
    const prova = eProva(s);
    const gia = salvati.find((v) => v.id === idSoluzione(s, data)) || (prova && salvati.find((v) => v.id === ID_VIAGGIO));
    const ind = indiceTranquillita(s);
    const cambio = s.cambi[0];
    const fermate = s.tratti.reduce((n, t) => n + t.intermedie, 0);
    const metrica = (v, t) => `<span class="met"><b>${v}</b><small>${t}</small></span>`;
    const corpo = `<span class="orari-sol"><b>${daMinuti(s.partenza)}</b>${ico('frecciadx')}<b>${daMinuti(s.arrivo)}</b><span class="dur-sol">${durataTesto(s.durata)}</span>${gia ? '' : ico('giu')}</span>
        <span class="treni-sol">${s.tratti.map(sigla).join('')}</span>
        <span class="via-sol">${cambio ? `via ${esc(cambio.stazione)}` : 'Diretto'}</span>
        <span class="indice-sol ${coloreIndice(ind)}">
          <span class="voto"><b>${ind}%</b><small>indice di tranquillità</small></span>
          <span class="metriche">${cambio ? metrica(`${cambio.minuti} min`, 'Cambio') : metrica('0', 'Cambi')}${metrica(String(fermate), 'Fermate')}</span>
        </span>`;
    // Già salvato: si riconosce dalla fascia e porta a "I miei viaggi"
    if (gia) {
      return `<button type="button" class="card-sol salvata" data-gia="${esc(gia.id)}" style="--i:${i}">
        <span class="fascia-sal">${ico('spunta')}<b>Salvato</b><span>I miei viaggi</span>${ico('avanti')}</span>
        <span class="capo-sol">${corpo}</span>
      </button>`;
    }
    const aperta = solAperta === idSoluzione(s, data);
    return `<div class="card-sol" style="--i:${i}">
        <button type="button" class="capo-sol" data-sol="${i}" aria-expanded="${aperta}" aria-controls="ante-${i}">${corpo}</button>
        <div class="ante-sol" id="ante-${i}" ${aperta ? '' : 'hidden'}>${anteprimaHtml(s)}
          <button type="button" class="btn btn-primario" data-aggiungi="${i}">${ico('salva')}Aggiungi ai miei viaggi</button></div>
      </div>`;
  }
  // L'anteprima a tendina di un treno non salvato: solo partenza, cambi e arrivo
  let solAperta = '';
  function anteprimaHtml(s) {
    const u = s.tratti[s.tratti.length - 1];
    const riga = (ora1, nome) => `<li><b class="ora-an">${daMinuti(ora1)}</b><span><b translate="no">${esc(nome)}</b></span></li>`;
    const cambi = s.cambi.map((c, i) => `<li class="cambio-an"><b class="ora-an">${daMinuti(s.tratti[i].arrivo)}</b><span><b>Cambio a ${esc(c.stazione)}</b><small>${c.minuti} min, riparte alle ${daMinuti(s.tratti[i + 1].partenza)}</small></span></li>`).join('');
    const prenota = s.tratti.find((t) => !t.regionale);
    return `<ol class="tappe-an">${riga(s.partenza, s.tratti[0].da)}${cambi}${riga(s.arrivo, u.a)}</ol>${prenota ? `<p class="nota-tc">${ico('info')}<span>${esc(prenota.nome_categoria)}: serve un biglietto con prenotazione del posto. Il biglietto regionale non è valido.</span></p>` : ''}`;
  }
  // Salva il viaggio scelto e apre la sua pagina
  function aggiungiSoluzione(s, data, codice) {
    vibra(20);
    if (eProva(s)) { salvaViaggio(codice || null); vai('viaggio'); dopoAggiunta(s, data, ID_VIAGGIO); return; }
    const id = idSoluzione(s, data);
    const l = leggiViaggi().filter((v) => v.id !== id);
    l.unshift({ id, soluzione: s, data, aggiunto_il: new Date().toISOString() });
    salvaViaggi(l);
    scrivi('coinc_viaggio_aperto', id);
    notifica('ok', 'Viaggio salvato', 'Il viaggio è disponibile in "I miei viaggi".');
    vai('viaggio');
    dopoAggiunta(s, data, id);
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
            else if (['home', 'viaggi', 'viaggio', 'soluzione'].includes(paginaCorrente) || (paginaCorrente === 'rimborso' && !/INPUT|SELECT/.test((document.activeElement || {}).tagName))) { ultimaFirma = ''; disegna(); }
          }, 120);
        });
    });
  }
  // Ogni 20 secondi: nuovi dati e minuti che scorrono nella pagina del viaggio
  function rinfrescaVivo() {
    if (alNuovoVivo) { alNuovoVivo(); return; }
    if (paginaCorrente === 'viaggio' || paginaCorrente === 'soluzione') { ultimaFirma = ''; disegna(); return; }
    if (!['home', 'viaggi', 'rimborso'].includes(paginaCorrente)) return;
    leggiViaggi().filter((v) => v.soluzione && viaggioInCorso(v)).forEach((v) => caricaVivo(v.soluzione.tratti, v.data));
    // Prove chieste: si controllano anche a viaggio finito o tolto dall'elenco
    leggiAttese().filter((x) => !x.prova && x.data === isoOggi() && oraRoma() >= x.soluzione.partenza).forEach((x) => caricaVivo(x.soluzione.tratti, x.data));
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
  const ritHtml = (r) => (!r ? '' : `<span class="rit-v2 ${r.soppresso || r.rit > 0 ? 'rosso' : 'verde'}">${r.soppresso ? 'Soppresso' : r.rit <= 0 ? 'In orario' : `+${r.rit} min`}</span>`);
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
    V.alternative = prova ? alternativeProva(V) : alternativeVere(V);
    const dopo = V.persa ? successivoProva(V) : null;
    V.ritFinale = dopo ? dopo.arrivo - ultimo.arrivo : Math.max(0, prova ? 0 : ritardoArrivo(s, data));
    return V;
  }
  // Viaggio di prova: i treni scritti in dati.js; con un ritardo lungo (dalla Regia) quelli dopo, dall'orario vero
  function alternativeProva(V) {
    const l = D.alternative.map((x) => ({
      partenza: minuti(x.partenza), arrivo: minuti(x.arrivo), nomi: x.treni, cambio: x.cambio, da: D.viaggio.cambio, regionale: true,
    })).filter((x) => x.partenza >= V.t1.arrivo + V.rit1);
    return l.length ? l : alternativeVere(V, true);
  }
  // I treni dopo quello previsto: dalla stazione del cambio, o dalla partenza se il viaggio è diretto
  function alternativeVere({ s, data, t1, t2, cambio, rit1, piedi, a }, daSubito) {
    const giorno = daIso(data);
    if (!TR || !TR.inOrario(giorno)) return [];
    const da = cambio ? cambio.stazione : t1.da;
    const previsto = cambio ? t2.partenza : t1.partenza;
    const pronto = Math.max(cambio ? t1.arrivo + rit1 + piedi : 0, data === isoOggi() && !daSubito ? oraRoma() : 0);
    return TR.giornata(da, a, giorno, { cambioMin: 5 })
      .filter((x) => x.partenza > previsto && x.partenza >= pronto && x.arrivo > s.arrivo)
      .slice(0, 8)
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
    // In anticipo o in orario: solo l'orario reale. Con un ritardo: orario reale con "+N min" accanto e, sotto, quello previsto barrato con la sua etichetta
    const ritardo = V.rit1 > 0 || V.rit2 > 0;
    const lato = (nome, orario, rit, b) => `<div class="lato-c"><small>${nome}</small><span class="ora-lc"><b>${daMinuti(orario + rit)}</b>${rit > 0 ? `<span class="rit-lc">+${rit} min</span>` : ''}</span>${ritardo ? `<span class="prev-lc">${rit > 0 ? `<span>Previsto</span> <s>${daMinuti(orario)}</s>` : '&nbsp;'}</span>` : ''}${b ? `<span class="bin-lc">${boxBinario(b)}</span>` : ''}</div>`;
    // Treno già in viaggio ma ViaggiaTreno non risponde: i minuti non tengono conto del ritardo
    const senzaDati = !V.prova && !V.r1 && V.data === isoOggi() && oraRoma() > t1.partenza + 2;
    return `<div class="momento cambio ${c}" role="status" data-tour="margine">
          <div class="testa-m"><span class="segno">${ico('scambia')}</span>${k ? `<button type="button" class="quale" data-stazione="${esc(k)}">Cambio a ${esc(cambio.stazione)}</button>` : `<p class="quale">Cambio a ${esc(cambio.stazione)}</p>`}<span class="semaforo" role="img" aria-label="${esc(V.frase)}">${sem}</span></div>
          <div class="grande">${Math.max(0, V.minuti)} min</div>
          <p class="stato-c">${esc(V.frase)}</p>
          <div class="lati-c">${lato('Arrivo', t1.arrivo, V.rit1, V.bA)}${ico('frecciadx')}${lato('Partenza', t2.partenza, V.rit2, V.bP)}</div>
          ${senzaDati ? '<p class="nota-c">Ritardo reale non disponibile: minuti da orario.</p>' : ''}
        </div>`;
  }
  // "Avvisa il capotreno" si può toccare con il margine ridotto (giallo) e con la coincidenza a rischio o persa per il ritardo,
  // finché il secondo treno non è partito. Altrimenti è spento: qui la riga che spiega perché
  function avvisaSpento(V) {
    if (V.soppresso) return 'Non disponibile: treno soppresso.';
    if (!V.prova && V.t2 && oraRoma() > V.t2.partenza + V.rit2) return 'Il treno in coincidenza è già partito.';
    return V.rischio || V.colore === 'giallo' ? '' : 'Si attiva quando il margine per il cambio è ridotto.';
  }
  // "Avvisa il capotreno", subito sotto il cambio
  function avvisaHtml(V) {
    const oggi = V.prova || (V.data === isoOggi() && statoViaggio(V.data, V.s.partenza, V.s.arrivo, ritardoArrivo(V.s, V.data))[0] !== 'arrivato');
    if (!oggi) {
      return `<div class="momento-azione"><div data-tour="avvisa"><button class="btn btn-primario" disabled>${ico('invia')}Avvisa il capotreno</button>
        <p class="piccolo" style="text-align:center">Disponibile il giorno del viaggio.</p></div>${persoHtml(V)}</div>`;
    }
    return `<div class="momento-azione">${richiestaHtml(V.mia, avvisaSpento(V), V.prova ? undefined : ctxAvviso(V.s), (msg) => persoHtml(V, msg))}</div>`;
  }
  // "Hai perso il treno?": compare solo con la coincidenza a rischio o persa (o il treno soppresso)
  // e quando il capotreno non risponde. Sta nella card della richiesta, sotto il messaggio (msg)
  function persoHtml(V, msg) {
    if (!V.rischio && !V.persa && !(V.mia && V.mia.stato === 'nessuna_risposta')) return msg || '';
    return `<div class="perso" data-tour="sezioni">${msg || ''}<button type="button" class="btn btn-primario" id="apri-perso">Hai perso il treno?${ico('avanti')}</button></div>`;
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
        ${CHIUDI}`);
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

  // Il viaggio è una sola scheda: riassunto in alto, poi le tappe unite dal tratteggio
  const tappa = (html) => (html ? `<div class="tappa-v">${html}</div>` : '');
  const testaStazione = (k, nome, cosa) => tappa(k ? `
        <button class="testa-st" data-stazione="${esc(k)}">
          <span class="nome-ts"><small>${cosa}</small><b translate="no">${esc(nome)}</b>${ico('avanti')}</span>
          ${fotoStazione(k, 'sfumata')}
        </button>` : '');
  // In alto: le due stazioni, poi giorno, durata e cambi (il prezzo sta solo in rimborsi e prove)
  function riassuntoHtml(s, data, V, sotto) {
    const da = s.tratti[0].da;
    const a = s.tratti[s.tratti.length - 1].a;
    const voci = [esc(giornoTitolo(data)), durataTesto(s.durata), s.cambi.length ? (s.cambi.length === 1 ? '1 cambio' : `${s.cambi.length} cambi`) : 'Diretto', ...(V.soppresso ? ['Soppresso'] : [])];
    return `<div class="testa-viaggio centro">
          <h1 class="rotta-v" data-titolo="${esc(da)} → ${esc(a)}"><span translate="no">${esc(da)}</span><span class="freccia-rotta">${ico('frecciadx')}</span><span translate="no">${esc(a)}</span></h1>
          <p class="muto">${voci.map((c) => `<span>${c}</span>`).join(' · ')}</p>
          ${sotto || ''}
        </div>`;
  }

  // La scheda di un treno: sigla e direzione, poi una barra che unisce partenza e arrivo
  function schedaTreno(x) {
    const ferma = (nome, min, rit, b) => `<div class="stop-tc"><span class="nome-tc" translate="no">${esc(nome)}</span><span class="ora-tc"><b>${daMinuti(min)}</b>${rit || ''}</span>${b ? `<span class="bin-tc">${boxBinario(b)}</span>` : ''}</div>`;
    return `<div class="card tratto-c">
          <div class="riga-tc">${x.sigla}<span class="durata-tc">${durataTesto(x.durata)}</span></div>
          <p class="verso-tc"><span class="cerchio-v">${ico('frecciadx')}</span><span>per ${esc(x.verso)}</span></p>
          <div class="rotaia">
            ${ferma(x.da, x.partenza, x.ritDa, x.binDa)}
            ${ferma(x.a, x.arrivo, x.ritA, x.binA)}
          </div>
          ${x.sotto || ''}
          <button type="button" class="apri-fermate" ${x.apri}><span>Posizione e fermate del treno</span>${ico('avanti')}</button>
        </div>`;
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
    caricaVivo(s.tratti, data);
    const V = contestoViaggio(s, data, false);
    const trattoHtml = (t, i) => schedaTreno({
      sigla: sigla(t), verso: t.capolinea, durata: t.arrivo - t.partenza,
      da: t.da, a: t.a, partenza: t.partenza, arrivo: t.arrivo,
      ritDa: ritHtml(ritardoVivo(t, t.da, 'partenza', data)), ritA: ritHtml(ritardoVivo(t, t.a, 'arrivo', data)),
      binDa: binario(t, t.da, 'partenza', data), binA: binario(t, t.a, 'arrivo', data),
      apri: `data-tratto="${i}"`,
      sotto: `${t.regionale ? '' : `<p class="nota-tc">${ico('info')}<span>${esc(t.nome_categoria)}: serve un biglietto con prenotazione del posto. Il biglietto regionale non è valido.</span></p>`}${pillaStatHtml(t, i)}`,
    });
    let corpo = tappa(trattoHtml(primo, 0));
    s.cambi.forEach((c, i) => { corpo += (i === 0 ? tappa(cambioHtml(V) + avvisaHtml(V)) : '') + tappa(trattoHtml(s.tratti[i + 1], i + 1)); });
    if (!s.cambi.length) corpo += tappa(persoHtml(V));
    const nelViaggio = paginaCorrente === 'viaggio';
    const idAvvisi = giaSalvato ? giaSalvato.id : prova ? ID_VIAGGIO : id;
    mostra(`
      <button class="indietro" data-torna>${ico('indietro')}${nelViaggio ? 'I miei viaggi' : 'Risultati'}</button>
      ${riassuntoHtml(s, data, V, giaSalvato && !nelViaggio ? `<button type="button" class="gia-salvato" id="apri-salvato">${ico('spunta')}<span>Viaggio salvato</span>${ico('avanti')}</button>` : '')}
      <div class="viaggio-unico biglietto-v">
        ${testaStazione(kDa, primo.da, 'Partenza')}
        ${corpo}
        ${testaStazione(kA, ultimo.a, 'Arrivo')}
      </div>
      ${azioniViaggioHtml(s)}
      <p class="piccolo" style="text-align:left">Orario ufficiale Trenitalia (dati aperti). Ritardi, posizione e binari del giorno da ViaggiaTreno; negli altri giorni i binari sono indicativi e vanno verificati sui monitor della stazione.</p>
      ${nelViaggio
        ? `<div class="fondo-azione"><button class="btn btn-distruttivo-tenue" id="rimuovi-sol">${ico('cestino')}Rimuovi dai miei viaggi</button></div>`
        : giaSalvato ? '' : `<div class="barra-azione"><button class="btn btn-primario" id="aggiungi-sol">${ico('salva')}Aggiungi ai miei viaggi</button></div>`}`);
    collegaAzioniViaggio(s, data, idAvvisi);
    collegaPerso(V, nelViaggio ? 'viaggio' : 'soluzione');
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
    if (agg) agg.addEventListener('click', () => aggiungiSoluzione(s, data, sel.codice));
    const ap = $('apri-salvato');
    if (ap) ap.addEventListener('click', () => { scrivi('coinc_viaggio_aperto', giaSalvato.id); vai('viaggio'); });
    const rim = $('rimuovi-sol');
    if (rim) rim.addEventListener('click', async () => {
      const si = await confermaRimozione();
      if (!si) return;
      rimuoviViaggio(sel.salvato.id);
      vai('viaggi');
    });
  }

  // ---------- Azioni del viaggio: notifiche sulla tratta abituale, condividi ----------
  const hhmm = (m) => `${String(Math.floor(((m % 1440) + 1440) % 1440 / 60)).padStart(2, '0')}:${String(((m % 60) + 60) % 60).padStart(2, '0')}`;
  // Il viaggio di prova (16955 + 3963) di un giorno, come soluzione degli orari
  function soluzioneProva(data) {
    if (!TR || !TR.inOrario(daIso(data))) return null;
    return TR.giornata(D.viaggio.treni[0].da, D.viaggio.treni[1].a, daIso(data), { cambioMin: 3 }).find(eProva) || null;
  }
  const avvisiAttivi = (idv) => leggi(`coinc_avvisi_${idv}`) === '1' && pushSupportato() && Notification.permission === 'granted';
  function azioniViaggioHtml(s) {
    const ab = s && leggiAbituali()[s.id];
    return `<button class="card avvisi-az ${ab ? 'attivi' : ''}" data-az="abituale">
        <span class="ic-az">${ico('campana')}</span>
        <span class="t-az"><b>Fai spesso questa tratta?</b><small>${ab ? `<span>Notifiche attive:</span> <span translate="no">${esc(giorniTesto(ab.giorni))} · ${ora(ab.ora)}</span>` : 'Attiva le notifiche e scegli giorni e orario'}</small></span>
        ${ico('avanti')}
      </button>`;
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
    schermo.querySelectorAll('[data-az="abituale"]').forEach((b) => b.addEventListener('click', () => { vibra(6); apriAbituale(s, data, idv); }));
  }
  async function condividiViaggio(s, data) {
    const rotta = `${s.tratti[0].da} → ${s.tratti[s.tratti.length - 1].a}`;
    const testo = `${rotta}, ${giornoTesto(data)}\n${righeViaggio(s).join('\n')}`;
    if (navigator.share) { try { await navigator.share({ title: rotta, text: testo }); } catch (e) { /* annullato */ } return; }
    try { await navigator.clipboard.writeText(testo); toast('ok', 'Copiato', 'Il viaggio è stato copiato negli appunti.'); } catch (e) { window.prompt('Copia:', testo); }
  }

  // Fermate di un treno qualsiasi (dagli orari della tratta), con le stazioni di salita e discesa
  // e, se il treno è di oggi, la posizione in questo momento (si aggiorna da sola)
  // L'elenco scorre sempre un poco, anche se corto: in cima e in fondo si vede lo spazio vuoto che sfuma
  function spazioFermate(f) {
    const el = f.querySelector('.scorri-f');
    el.style.maxHeight = 'none';
    el.style.maxHeight = `${Math.min(Math.round(window.innerHeight * 0.5), el.scrollHeight - 48)}px`;
  }
  function apriFermateTratto(t, data) {
    const { f, chiudi } = apriFoglio(`
        <h2 style="margin-bottom:2px" translate="no">${esc(t.nome_categoria)} ${esc(t.numero)}</h2>
        <p class="muto" style="margin:0 0 10px"><span translate="no">${esc(t.origine)}</span> → <span translate="no">${esc(t.capolinea)}</span></p>
        <div id="posizione-f"></div>
        <div class="scorri-f barra-f"></div>
        <p class="piccolo" style="text-align:left" id="fonte-f"></p>
        ${CHIUDI}`);
    const disegnaF = () => {
      if (!f.isConnected) { alNuovoVivo = null; return; }
      caricaVivo([t], data);
      const st = posizioneTreno(t, data);
      f.querySelector('#posizione-f').innerHTML = `<div class="dove-ora">${ico('treno')}<span>${st.ultimo ? `<b>Ultimo rilevamento</b><span><span translate="no">${esc(st.ultimo[0])}</span> <span>alle ${esc(st.ultimo[1])}</span></span>` : `<b>Adesso</b><span>${esc(st.dove)}</span>`}</span>${ritHtml(st.ritardo)}</div>`;
      f.querySelector('.scorri-f').innerHTML = lineaFermateHtml(st, (i) => {
        const x = t.fermate[i];
        return { classe: `${x.mia ? 'mia' : ''} ${x.salita || x.discesa ? 'serve-f' : ''}`, sotto: x.salita ? TAG_SALITA : x.discesa ? tagDiscesa('Discesa') : '' };
      });
      spazioFermate(f);
      f.querySelector('#fonte-f').textContent = st.reale ? 'Posizione e ritardo reali da ViaggiaTreno.' : 'Posizione stimata dall\'orario ufficiale Trenitalia (dati aperti).';
    };
    disegnaF();
    alNuovoVivo = disegnaF;
    f.querySelector('[data-chiudi]').addEventListener('click', () => chiudi(false));
    const qui = f.querySelector('li.qui') || f.querySelector('li.mia');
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
    const nomi = t.fermate.map((x) => x.nome);
    const dove = d && d.soppresso ? 'Treno soppresso'
      : doveTesto(nomi, oggi ? ultima : -1, fermo, partenze[0], tra ? arrivi[ultima + 1] - adesso : 0);
    const orari = t.fermate.map((x, i) => (x.salita ? partenze[i] : arrivi[i]));
    // Dove e quando il treno è stato visto l'ultima volta (ViaggiaTreno); se manca, l'ultima fermata fatta
    let ultimo = null;
    if (reale && !d.soppresso) {
      if (d.ultimo) ultimo = [nomi.find((x) => stessaStazione(x, d.ultimo[0])) || d.ultimo[0], d.ultimo[1]];
      else if (ultima >= 0) ultimo = [nomi[ultima], daMinuti(dati[ultima] && dati[ultima][2] != null ? partenze[ultima] : arrivi[ultima])];
    }
    return { ultimo, fermate, orari, ultima, tra, avanti, rit: reale && rit > 0 ? rit : 0, dove, reale, ritardo: d && d.soppresso ? { soppresso: true } : reale ? { rit } : null };
  }

  // ---------- Pagina della stazione: foto, orari, servizi e mappa ----------
  const suIphone = () => /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
  // Link che aprono proprio l'app Mappe del telefono (su iPhone "maps://", altrove Google Maps).
  function linkMappe(s) {
    const nome = encodeURIComponent(`Stazione di ${s.nome}`);
    const ll = `${s.lat},${s.lon}`;
    return suIphone()
      ? { vedi: `maps://?q=${nome}&ll=${ll}&z=17`, altra: `https://www.google.com/maps/search/?api=1&query=${s.lat}%2C${s.lon}`, nomeAltra: 'Google Maps' }
      : { vedi: `https://www.google.com/maps/search/?api=1&query=${s.lat}%2C${s.lon}`, altra: `https://maps.apple.com/?q=${nome}&ll=${ll}&z=17`, nomeAltra: 'Mappe Apple' };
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
    const m = linkMappe(s);
    // Primo e ultimo treno di oggi, dall'orario ufficiale (la giornata va dalle 3 alle 3)
    const oggi = new Date();
    const passaggi = TR && TR.inOrario(oggi)
      ? ['partenze', 'arrivi'].flatMap((x) => TR.tabellone(s.nome, oggi, x)).map((x) => x.ora).filter((o) => o >= 180 && o < 1620).sort((x, y) => x - y) : [];
    const servizio = ([icona, nome, stato2, orari]) => `<li class="${stato2}">
        <span class="ic-sv">${ico(icona)}</span>
        <span class="t-sv"><b>${esc(nome)}</b>${orari.map((o) => (Array.isArray(o) ? `<span class="fascia-sv"><span>${esc(o[0])}</span><span translate="no">${esc(o[1])}</span></span>` : `<small>${esc(o)}</small>`)).join('')}</span>
      </li>`;
    mostra(`
      <button class="indietro" data-torna hidden>${ico('indietro')}Indietro</button>
      <div class="eroe-st">
        ${fotoStazione(k, 'grande')}
        <div class="nome-eroe"><small>${esc(s.ruolo)}</small><h1 translate="no">${esc(s.nome)}</h1></div>
      </div>
      ${s.foto_crediti ? `<a class="crediti-foto" href="${esc(s.foto_link || '#')}" target="_blank" rel="noopener">${esc(s.foto_crediti)}</a>` : ''}
      <p class="etichetta-sezione">Orari della stazione</p>
      <div class="card orari-st">
        <p>${ico('orologio')}<span>Aperta dal primo all'ultimo treno del giorno.</span></p>
        ${passaggi.length ? `<div class="primo-ultimo"><span><small>Primo treno di oggi</small><b>${daMinuti(passaggi[0])}</b></span><span><small>Ultimo treno di oggi</small><b>${daMinuti(passaggi[passaggi.length - 1])}</b></span></div>` : ''}
      </div>
      <p class="etichetta-sezione">Servizi</p>
      <ul class="card servizi-st">${s.servizi.map(servizio).join('')}</ul>
      <p class="piccolo" style="text-align:left">${esc(s.fonte_servizi)}</p>
      <p class="etichetta-sezione">Dove si trova</p>
      <div class="mappa-st">
        ${mappaHtml(s)}
        <a class="apri-mappe" href="${esc(m.vedi)}"${bersaglio(m.vedi)}>${ico('esterno')}Apri in Mappe</a>
      </div>
      <p class="luogo-st">${ico('posizione')}<span translate="no">${esc(s.luogo)}</span><a href="${esc(m.altra)}" target="_blank" rel="noopener">${m.nomeAltra}</a></p>`);
    schermo.querySelector('[data-torna]').addEventListener('click', () => { if (history.length > 1) history.back(); else vai(casa()); });
    attivaMappe(schermo);
  }

  // ---------- I miei viaggi: due schede, i viaggi e le prove di ritardo ----------
  let schedaViaggi = 'viaggi';
  function apriProve() { schedaViaggi = 'prove'; $('toast-zona').innerHTML = ''; vai('viaggi'); }
  function schedeViaggi() {
    const n = tutteProve().length;
    return `<div class="segmenti schede-v" role="group" aria-label="I miei viaggi">
        <button type="button" data-scheda-v="viaggi" aria-pressed="${schedaViaggi !== 'prove'}"><span>Prossimi viaggi</span></button>
        <button type="button" data-scheda-v="prove" aria-pressed="${schedaViaggi === 'prove'}"><span>Prove di ritardo</span>${n ? `<em>${n}</em>` : ''}</button>
      </div>`;
  }
  function collegaSchedeViaggi() {
    schermo.querySelectorAll('[data-scheda-v]').forEach((b) => b.addEventListener('click', () => {
      if (schedaViaggi === b.dataset.schedaV) return;
      riapriPerso = null;
      schedaViaggi = b.dataset.schedaV; vibra(4); ultimaFirma = ''; disegna(true); window.scrollTo(0, 0);
      schermo.querySelector(`[data-scheda-v="${schedaViaggi}"]`).focus({ preventScroll: true });
    }));
  }
  function paginaProve() {
    const prove = tutteProve();
    // Scelte già fatte per viaggi senza ritardo: la prova arriva solo se il treno tarda
    const attese = leggiAttese().filter((x) => !provaDi({ data: x.data, s: x.soluzione }));
    mostra(`
      <h1>I miei viaggi</h1>
      ${schedeViaggi()}
      ${attese.map(({ soluzione: v, data }) => `<div class="card attesa-p">
          <span class="pillola">${ico('orologio')}In attesa</span>
          <b>${esc(dataIt(data))}</b>
          <p translate="no">${daMinuti(v.partenza)} ${esc(v.tratti[0].da)} → ${daMinuti(v.arrivo)} ${esc(v.tratti[v.tratti.length - 1].a)}</p>
          <p class="piccolo">La prova si salva da sola se il ritardo dà diritto all'indennizzo: basta aprire l'app il giorno del viaggio.</p>
        </div>`).join('')}
      ${provaCorpo(prove)}
      ${prove.length || attese.length ? '' : `<div class="vuoto"><div class="icona-vuoto">${ico('documento')}</div><p class="sottotitolo" style="margin:0 0 4px;color:var(--testo)">Nessuna prova salvata</p><p class="muto">Quando l'indennizzo è previsto, la prova si salva dalla pagina del viaggio: "Hai perso il treno?", poi "Rimborso".</p></div>`}`);
    collegaSchedeViaggi();
    collegaSezioni();
    collegaProva(schermo, prove);
  }
  function paginaViaggi() {
    if (schedaViaggi === 'prove') { paginaProve(); return; }
    const chiave = (v) => { const { s, data } = solDelViaggio(v); return `${data} ${String(s.partenza).padStart(4, '0')}`; };
    // I viaggi conclusi non si mostrano: interessano solo quello in corso e i prossimi
    const l = leggiViaggi().filter((v) => !viaggioFinito(v)).sort((a, b) => (chiave(a) < chiave(b) ? -1 : 1));
    const inCorso = l.filter(viaggioInCorso);
    const prossimi = l.filter((v) => !viaggioInCorso(v));
    mostra(`
      <h1>I miei viaggi</h1>
      ${schedeViaggi()}
      ${l.length
        ? `${inCorso.length ? `<h2 class="titolo-v2 ora-v2"><i></i>Viaggio in corso</h2>${inCorso.map(cardViaggio).join('')}` : ''}
           ${prossimi.length ? `${inCorso.length ? '<h2 class="titolo-v2 dopo-v2">In programma</h2>' : ''}${prossimi.map(cardViaggio).join('')}` : ''}
           <a class="btn btn-secondario" href="#home">${ico('cerca')}Aggiungi un viaggio</a>`
        : `<div class="vuoto"><div class="icona-vuoto">${ico('biglietto')}</div><p class="sottotitolo" style="margin:0 0 4px;color:var(--testo)">Nessun viaggio in programma</p><p class="muto">I viaggi si aggiungono dalla Home, scegliendo partenza e destinazione.</p></div>
           <a class="btn btn-primario" href="#home">${ico('cerca')}Cerca un viaggio</a>`}`);
    collegaSchedeViaggi();
    collegaCard();
    if (vaiCarta) {
      const id = vaiCarta;
      setTimeout(() => { const c = schermo.querySelector(`[data-carta="${CSS.escape(id)}"]`); if (c) c.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 350);
      setTimeout(() => { if (vaiCarta === id) vaiCarta = ''; }, 2500);
    }
  }

  // ---------- Il biglietto del viaggio: prezzo, validità, rimborso ----------
  const minuti = (hm) => { const [h, m] = String(hm).replace('.', ':').split(':').map(Number); return h * 60 + m; };
  const daMinuti = (t) => `${Math.floor(t / 60) % 24}.${String(t % 60).padStart(2, '0')}`;
  const euro = (n) => n.toLocaleString(LOC, { style: 'currency', currency: 'EUR' });
  const BV = () => D.biglietto_viaggio;
  // Il biglietto di carta vale 4 ore dalla convalida (se convalidato poco prima della partenza)
  const valeFino = (V) => V.s.partenza + BV().ore_validita * 60;
  // Il prezzo del biglietto: quello corretto dal passeggero, altrimenti quello calcolato dalle tariffe (dati.js)
  const chiavePrezzo = (data, numeri) => `${data}-${numeri.join('-')}`;
  const soloRegionali = (tratti) => tratti.every((t) => !/^(Freccia|Intercity|Euro|Espresso)/.test(t.nome_categoria || t.nome || ''));
  function prezzoBiglietto(da, a, data, tratti) {
    const mio = (leggiJson('coinc_prezzi', {}) || {})[chiavePrezzo(data, tratti.map((t) => t.numero))];
    if (mio) return { euro: mio, corretto: true };
    // Frecce e Intercity hanno prezzi che cambiano ogni giorno: lo scrive il passeggero
    if (!tratti.length || !soloRegionali(tratti)) return null;
    const x = D.tariffe.tratte.find((t) => t.tra.includes(da) && t.tra.includes(a) && da !== a);
    return x ? { euro: x.prezzo, stima: true } : null;
  }
  const prezzoDi = (V) => prezzoBiglietto(V.t1.da, V.a, V.data, V.s.tratti);
  function correggiPrezzo(V, n) {
    const l = leggiJson('coinc_prezzi', {}) || {};
    const k = chiavePrezzo(V.data, V.s.tratti.map((t) => t.numero));
    delete l[k];
    if (n) l[k] = n;
    scrivi('coinc_prezzi', JSON.stringify(Object.fromEntries(Object.entries(l).slice(-60))));
  }
  // Indennizzo per ritardo: conta il ritardo alla destinazione scritta sul biglietto.
  // r: minuti di ritardo a destinazione; p: prezzo o null; aperto: il ritardo può ancora crescere.
  // Restituisce { stato: 'si' | 'no' | 'prezzo' | 'rinuncia', titolo, perche, poi, salva }: salva dice se la prova serve
  function indennizzo({ r, p, regionali, soppresso, fermo, aperto: puoCrescere }) {
    const regole = D.indennizzo[regionali ? 'regionali' : 'nazionali'];
    const no = (perche, soglia) => ({ stato: 'no', titolo: 'Indennizzo non previsto', perche, salva: false,
      poi: puoCrescere && soglia ? `Se il ritardo arriva a ${soglia} minuti, qui compare l'opzione per salvare la prova.` : '' });
    const ritardo = r ? `Ritardo all'arrivo: ${r} min.` : 'Per ora nessun ritardo all\'arrivo.';
    const minima = Math.min(...regole.map((x) => x.minuti));
    const regola = p ? regole.find((x) => r >= x.minuti && p >= x.prezzo_minimo) : null;
    if (regola) {
      const quanto = Math.round(p * regola.quota * 100) / 100;
      if (quanto < D.indennizzo.importo_minimo) return no(`${ritardo} L'indennizzo sarebbe di ${euro(quanto)}: sotto i ${D.indennizzo.importo_minimo} € non viene pagato.`);
      return { stato: 'si', titolo: `Indennizzo previsto: ${euro(quanto)}`, quanto, salva: true, poi: '', perche: `${ritardo} Spetta il ${regola.quota * 100}% del prezzo del biglietto (${euro(p)}).` };
    }
    if (soppresso) return { stato: 'rinuncia', titolo: 'Rimborso in caso di rinuncia', perche: 'Treno soppresso: se si rinuncia al viaggio spetta il rimborso integrale del biglietto.', poi: '', salva: true };
    if (fermo) return { stato: 'rinuncia', titolo: 'Rimborso in caso di rinuncia', perche: 'Coincidenza persa e nessun altro treno in giornata: se si rinuncia al viaggio spetta il rimborso integrale del biglietto.', poi: '', salva: true };
    if (!p) {
      return r >= minima ? { stato: 'prezzo', titolo: 'Indennizzo da verificare', perche: `${ritardo} Per sapere se l'indennizzo spetta occorre il prezzo del biglietto.`, poi: '', salva: true }
        : no(`${ritardo} L'indennizzo parte da ${minima} minuti.`, minima);
    }
    const possibili = regole.filter((x) => p >= x.prezzo_minimo && p * x.quota >= D.indennizzo.importo_minimo).map((x) => x.minuti);
    if (!possibili.length) return no(regionali ? `Il biglietto costa ${euro(p)}: l'indennizzo è previsto solo da 8 €.` : `${ritardo} Con un biglietto da ${euro(p)} l'indennizzo non viene pagato.`);
    const soglia = Math.min(...possibili);
    return no(`${ritardo} Con un biglietto da ${euro(p)} l'indennizzo parte da ${soglia} minuti.`, soglia);
  }
  function indennizzoDi(V) {
    const p = prezzoDi(V);
    const finito = V.data < isoOggi() || (V.data === isoOggi() && !V.prova && oraRoma() > V.s.arrivo + V.ritFinale + 5);
    return indennizzo({ r: V.ritFinale, p: p && p.euro, regionali: soloRegionali(V.s.tratti), soppresso: V.soppresso, fermo: V.persa && !successivoProva(V), aperto: !finito });
  }
  const ICONA_IND = { si: 'spunta', no: 'info', prezzo: 'attenzione', rinuncia: 'info' };
  const indennizzoHtml = (e) => `<div class="esito ind-${e.stato}">${ico(ICONA_IND[e.stato])}<span><b>${esc(e.titolo)}</b><span>${esc(e.perche)}</span>${e.poi ? `<span>${esc(e.poi)}</span>` : ''}</span></div>`;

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
  // La scheda di "Hai perso il treno?": prima i treni successivi (con la validità del biglietto per ciascuno), poi il rimborso.
  // da: la pagina a cui tornare dal rimborso ('viaggio' o 'soluzione'); com: come era la scheda, quando si torna indietro
  let riapriPerso = null;
  function apriPerso(V, da, com) {
    let scelto = com && com.scelto < V.alternative.length ? com.scelto : 0;
    let vale = Boolean(com && com.vale);
    const { f, chiudi } = apriFoglio(`<h2>Hai perso il treno?</h2><div id="perso-c"></div>${CHIUDI}`);
    const card = f.querySelector('.card');
    card.classList.add('foglio-perso');
    f.querySelector('[data-chiudi]').addEventListener('click', () => chiudi());
    const box = f.querySelector('#perso-c');
    const disegnaP = (pos) => {
      const fila = box.querySelector('.binari-a');
      const x = pos !== undefined ? pos : fila ? fila.scrollLeft : 0;
      box.innerHTML = `
        <section class="sez-p">
          <h3>Treni successivi</h3>
          ${V.alternative.length ? treniTessere(V, scelto, vale) : '<p class="muto" style="margin:0">Nessun altro treno in questa giornata.</p>'}
        </section>
        <button type="button" class="riga-p" id="vai-rimborso"><span class="ic-ta">${ico('rimborso')}</span><span class="t-ta"><b>Rimborso</b><small>${V.ritFinale || V.soppresso ? esc(indennizzoDi(V).titolo) : 'Condizioni e richiesta'}</small></span>${ico('avanti')}</button>`;
      const nuova = box.querySelector('.binari-a');
      if (nuova) {
        nuova.scrollLeft = x;
        // L'ultima tessera sfuma finché ci sono altri treni da scorrere
        const mostraAltri = () => nuova.classList.toggle('sfuma-a', nuova.scrollLeft + nuova.clientWidth < nuova.scrollWidth - 24);
        nuova.addEventListener('scroll', mostraAltri, { passive: true });
        mostraAltri();
      }
      box.querySelectorAll('[data-tessera]').forEach((b) => b.addEventListener('click', () => {
        scelto = +b.dataset.tessera; vibra(4); disegnaP();
        box.querySelector(`[data-tessera="${scelto}"]`).focus({ preventScroll: true });
      }));
      const bVale = box.querySelector('[data-vale]');
      if (bVale) bVale.addEventListener('click', () => { vale = !vale; vibra(4); disegnaP(); box.querySelector('[data-vale]').focus({ preventScroll: true }); });
      box.querySelectorAll('[data-tipo-b]').forEach((b) => b.addEventListener('click', () => { scrivi('coinc_tipo_biglietto', b.dataset.tipoB); vibra(4); disegnaP(); }));
      const bS = box.querySelector('[data-biglietteria]');
      if (bS) bS.addEventListener('click', apriBiglietteria);
      box.querySelector('#vai-rimborso').addEventListener('click', () => {
        const fila2 = box.querySelector('.binari-a');
        riapriPerso = { da, scelto, vale, su: card.scrollTop, fila: fila2 ? fila2.scrollLeft : 0 };
        chiudi(false);
        scrivi('coinc_rimborso_da', da);
        vai('rimborso');
      });
    };
    disegnaP(com ? com.fila : 0);
    if (com) card.scrollTop = com.su;
  }
  function collegaPerso(V, da) {
    if (!$('apri-perso')) return;
    $('apri-perso').addEventListener('click', () => apriPerso(V, da));
    // Tornando dal rimborso si ritrova la scheda com'era
    if (riapriPerso && riapriPerso.da === da) { const com = riapriPerso; riapriPerso = null; apriPerso(V, da, com); }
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
    const trenoCard = (t, tipo, verso, ritA, sotto) => tappa(schedaTreno({
      sigla: siglaDa(tipo, t.numero), verso, durata: minuti(t.arrivo) - minuti(t.partenza),
      da: t.da, a: t.a, partenza: minuti(t.partenza), arrivo: minuti(t.arrivo), ritA,
      binDa: binarioDi(t.numero, t.da), binA: binarioDi(t.numero, t.a), apri: `data-fermate="${esc(t.numero)}"`, sotto,
    }));
    mostra(`
      <button class="indietro" data-torna>${ico('indietro')}I miei viaggi</button>
      ${bannerRete()}
      ${riassuntoHtml(V.s, isoOggi(), V)}
      <div class="viaggio-unico biglietto-v">
      ${testaStazione(chiaveStazione(t1.da), t1.da, 'Partenza')}
      ${trenoCard(t1, 'REG', 'Venezia Mestre', ritHtml({ rit: v.ritardo_min || 0 }))}
      ${tappa(cambioHtml(V) + avvisaHtml(V))}
      ${trenoCard(t2, 'RV', t2.capolinea || 'Bologna Centrale', '', mia && mia.stato === 'confermata' ? '<p style="margin:14px 0 0"><span class="pillola verde">In attesa del passeggero</span></p>' : '')}
      ${testaStazione(chiaveStazione(t2.a), t2.a, 'Arrivo')}
      </div>
      ${azioniViaggioHtml(V.s)}
      <p class="piccolo" style="text-align:left">Binari indicativi: i dati ufficiali non li contengono, vanno verificati sui monitor della stazione.</p>
      <button class="btn btn-distruttivo-tenue" id="rimuovi" style="margin-top:8px">${ico('cestino')}Rimuovi dai miei viaggi</button>`);

    schermo.querySelector('[data-torna]').addEventListener('click', () => vai('viaggi'));
    collegaPerso(V, 'viaggio');
    collegaStazioni(schermo);
    collegaAzioniViaggio(V.s, isoOggi(), viaggio.id);
    schermo.querySelectorAll('[data-fermate]').forEach((el) => el.addEventListener('click', () => apriFermate(el.dataset.fermate)));
    $('rimuovi').addEventListener('click', async () => {
      const si = await confermaRimozione();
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
  }

  const sezioniAperte = {};
  const aperto = (k, def) => ((sezioniAperte[k] !== undefined ? sezioniAperte[k] : def) ? 'open' : '');
  function collegaSezioni() { schermo.querySelectorAll('details[data-sez]').forEach((d) => d.addEventListener('toggle', () => { sezioniAperte[d.dataset.sez] = d.open; })); }

  // I treni dopo: una fila di tessere con i minuti che mancano (o l'orario, se non è adesso)
  // e, sotto, i dettagli di quella scelta
  function treniTessere(V, scelto, vale) {
    const adesso = !V.prova && V.data === isoOggi() ? oraRoma() : null;
    const tessere = V.alternative.map((x, i) => {
      const tra = adesso === null ? -1 : x.partenza - adesso;
      const vicino = tra >= 0 && tra < 100;
      return `<button type="button" class="tessera-a" data-tessera="${i}" aria-pressed="${i === scelto}">
          <b class="${vicino ? '' : 'orario-ta'}">${vicino ? tra : daMinuti(x.partenza)}</b><span>${vicino ? 'minuti' : 'Partenza'}</span>
          <em>${vicino ? daMinuti(x.partenza) : x.cambio ? '1 cambio' : 'Diretto'}</em>
        </button>`;
    }).join('');
    const x = V.alternative[scelto];
    const dopo = x.arrivo - V.s.arrivo;
    return `<div class="binari-a">${tessere}</div>
        <div class="scelto-a">
          <div class="rotaia">
            <div class="stop-tc"><span class="nome-tc" translate="no">${esc(x.da)}</span><b class="ora-tc">${daMinuti(x.partenza)}</b></div>
            <div class="mezzo-tc"><span>${x.cambio ? `Cambio a ${esc(x.cambio)}` : 'Diretto'}</span> · <span>${durataTesto(x.arrivo - x.partenza)}</span></div>
            <div class="stop-tc"><span class="nome-tc" translate="no">${esc(V.a)}</span><b class="ora-tc">${daMinuti(x.arrivo)}</b></div>
          </div>
          <p class="info-ta"><span>${esc(x.nomi)}</span>${dopo > 0 ? `<em>+${durataTesto(dopo)}</em>` : ''}</p>
          <button type="button" class="btn btn-secondario vale-a" data-vale aria-expanded="${vale}">Il mio biglietto vale?${ico('giu')}</button>
          ${vale ? valeHtml(V, x) : ''}
        </div>`;
  }

  function richiestaHtml(mia, spento, ctx, perso) {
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
        <button class="btn btn-distruttivo-tenue" id="annulla">Annulla la richiesta</button>${perso()}</div>`;
    }
    const finale = mia && ['confermata', 'rifiutata', 'non_serve_piu'].includes(mia.stato);
    if (!mia || (!finale && !attivi.includes(mia.stato))) {
      if (spento) {
        return `<div data-tour="avvisa"><button class="btn btn-primario" disabled>${ico('invia')}Avvisa il capotreno</button>
        <p class="piccolo" style="text-align:center">${spento}</p></div>${perso()}`;
      }
      return `<div data-tour="avvisa"><button class="btn btn-primario" id="avvisa">${ico('invia')}Avvisa il capotreno</button>
        <p class="piccolo" style="text-align:center;margin-top:-2px">Il capotreno verifica con la stazione la possibilità di attesa del treno per ${esc(T2.a)}.</p></div>${perso()}`;
    }
    const ordine = { inviata: 0, vista: 1, nessuna_risposta: 1, stiamo_chiedendo: 1, confermata: 2, rifiutata: 2, non_serve_piu: 2 };
    const n = ordine[mia.stato];
    const passi = [
      `Richiesta inviata al capotreno del treno delle ${ora(T1.partenza)}`,
      'Richiesta letta dal capotreno',
      'Risposta',
    ];
    const li = passi
      .map((t, i) => {
        const cls = i < n ? 'fatto' : i === n ? (finale ? 'fatto' : 'ora') : '';
        return `<li class="${cls}">${esc(t)}</li>`;
      })
      .join('');
    const t2 = T2;
    let esito = '';
    if (mia.stato === 'confermata') esito = `<div class="esito verde">${ico('spunta')}<span>Il treno delle ${ora(t2.partenza)} attenderà il passeggero${D.binari_certi ? `, al binario ${esc(t2.binario_partenza)}` : ''}.</span></div>`;
    if (mia.stato === 'rifiutata') esito = `<div class="esito rosso">${ico('x')}<span>Il treno delle ${ora(t2.partenza)} non può attendere: la coincidenza è persa.</span></div>`;
    if (mia.stato === 'non_serve_piu') esito = `<div class="esito verde">${ico('spunta')}<span>Ritardo recuperato: arrivo in tempo per la coincidenza.</span></div>`;
    if (mia.stato === 'nessuna_risposta') esito = `<div class="esito giallo">${ico('orologio')}<span>Nessuna risposta dopo ${stato.viaggio.minuti_timeout} ${stato.viaggio.minuti_timeout === 1 ? 'minuto' : 'minuti'}. La risposta può ancora arrivare.</span></div>`;
    if (mia.stato === 'inviata') esito = '<p class="piccolo" style="margin:4px 0 0">In attesa di risposta. La risposta sarà notificata anche ad app chiusa.</p>';

    let html = `<div class="card" data-tour="avvisa"><h2>Richiesta al capotreno</h2><ol class="passi">${li}</ol>${perso(esito)}`;
    if (!finale) html += '<button class="btn btn-distruttivo-tenue" id="annulla" style="margin-top:14px">Annulla la richiesta</button>';
    html += '</div>';
    return html;
  }



  // ---------- Fermate del treno: fatte (grigie), dove sei adesso, da fare ----------
  function oraRoma() {
    const p = new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
    return minuti(p.replace(':', '.'));
  }
  // Poche parole: la prossima fermata e tra quanti minuti
  function doveTesto(nomi, ultima, fermo, partenza, manca) {
    if (ultima < 0) return `Parte da ${nomi[0]} alle ${daMinuti(partenza)}`;
    if (ultima >= nomi.length - 1) return `Arrivato a ${nomi[nomi.length - 1]}`;
    if (fermo) return `Fermo a ${nomi[ultima]}`;
    return manca > 0 ? `${nomi[ultima + 1]} tra ${manca} min` : `In arrivo a ${nomi[ultima + 1]}`;
  }
  const TAG_SALITA = `<span class="tag-f salita">${ico('partenza')}<span>Salita</span></span>`;
  const tagDiscesa = (testo) => `<span class="tag-f discesa">${ico('arrivo')}<span>${testo}</span></span>`;
  // Dove si trova un treno: fermate fatte, fermata/tratta attuale, fermate da fare
  function statoCorsa(numero, rit) {
    const fermate = (D.percorsi && D.percorsi[numero]) || [];
    const orari = fermate.map(([, o]) => minuti(o) + (minuti(o) > minuti(fermate[0][1]) ? rit : 0));
    const adesso = oraRoma();
    const inCorsa = fermate.length > 0 && adesso >= orari[0] - 10 && adesso <= orari[orari.length - 1] + 5;
    const quando = inCorsa ? adesso : minuti(D.ore_prova || '07:04');
    let ultima = -1;
    orari.forEach((o, i) => { if (o <= quando) ultima = i; });
    const tra = ultima >= 0 && ultima < fermate.length - 1 && orari[ultima] !== quando;
    const avanti = tra ? Math.max(0.08, Math.min(0.92, (quando - orari[ultima]) / Math.max(1, orari[ultima + 1] - orari[ultima]))) : 0;
    const dove = doveTesto(fermate.map(([n]) => n), ultima, !tra, orari[0], tra ? orari[ultima + 1] - quando : 0);
    return { fermate, orari, inCorsa, quando, ultima, tra, avanti, dove, rit };
  }
  // La barra a sinistra si riempie fino a dove è arrivato il treno; le stazioni passate sono grigie.
  // extra(i) → { classe, sotto } : evidenze e pillole sotto il nome della stazione
  function lineaFermateHtml(st, extra) {
    const { fermate, orari, ultima, tra, avanti } = st;
    // Tra una fermata e l'altra la barra blu avanza: prima metà sotto la fermata fatta, seconda sopra la prossima
    const metaSotto = Math.round(Math.min(avanti, 0.5) * 100) + 50;
    const metaSopra = Math.round(Math.max(avanti - 0.5, 0) * 100);
    // Un solo orario, già aggiornato con il ritardo. Se ci sono salita e discesa, solo quelle sono in evidenza
    const mie = fermate.some(([n], i) => /serve-f/.test((extra(i, n) || {}).classe || ''));
    return `<ol class="linea-f ${mie ? 'solo-mie' : ''}">${fermate.map(([n, o], i) => {
      const x = extra(i, n) || {};
      if (x.intero) return `<li class="cambio-ct" style="--i:${i}">${x.intero}</li>`;
      const qui = i === ultima;
      const prossima = tra && i === ultima + 1;
      const cls = [i <= ultima ? 'fatta' : 'dafare', qui ? (tra ? 'qui avanza' : 'qui ferma') : prossima ? 'avanza' : '', x.classe || ''].join(' ');
      const diff = orari[i] - minuti(o);
      const orario2 = `<b>${daMinuti(orari[i])}</b>${/serve-f/.test(x.classe || '') && diff > 0 ? `<small class="tardi">+${diff} min</small>` : ''}`;
      return `<li class="${cls}" style="--i:${i}${qui && tra ? `;--p:${metaSotto}%` : prossima ? `;--p:${metaSopra}%` : ''}"><span class="pallino"></span><span class="nome-f"><span>${esc(n)}</span>${x.sotto ? `<span class="sotto-f">${x.sotto}</span>` : ''}</span><span class="ora-f">${orario2}</span></li>${x.dopo ? `<li class="dopo-f ${i < ultima || (qui && avanti > 0.5) ? 'fatta' : ''}">${x.dopo}</li>` : ''}`;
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
      classe: `${i >= sali && i <= scendi ? 'mia' : ''} ${i === sali || i === scendi ? 'serve-f' : ''}`,
      sotto: i === sali ? TAG_SALITA : i === scendi ? tagDiscesa(primo ? 'Discesa e cambio' : 'Discesa') : '',
    }));
    const { f, chiudi } = apriFoglio(`
        <h2 style="margin-bottom:2px">${primo ? 'Regionale' : 'Regionale Veloce'} ${esc(numero)}</h2>
        <p class="muto" style="margin:0 0 10px">${esc(fermate[0][0])} → ${esc(fermate[fermate.length - 1][0])}</p>
        <div class="dove-ora">${ico('treno')}<span><b>Adesso</b>${esc(st.dove)}</span></div>
        ${st.inCorsa ? '' : `<p class="piccolo" style="margin:6px 0 0">Posizione di prova alle ${ora(D.ore_prova || '07:04')}: il treno vero adesso non è in viaggio.</p>`}
        <div class="scorri-f barra-f">${lista}</div>
        <p class="piccolo" style="text-align:left">Orario ufficiale Trenitalia (dati aperti GTFS), aggiornato al 14/12/2026</p>
        ${CHIUDI}`);
    f.querySelector('[data-chiudi]').addEventListener('click', () => chiudi(false));
    collegaStazioni(f, () => chiudi(false));
    spazioFermate(f);
    const qui = f.querySelector('li.qui');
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
        ${CHIUDI}`);
    f.classList.add('sopra');
    f.querySelector('[data-chiudi]').addEventListener('click', () => chiudi(false));
  }

  // ---------- Il mio biglietto vale per questo treno? Si apre sotto il bottone ----------
  function valeHtml(V, x) {
    const tipo = tipoBiglietto();
    const e = valeSuAltroTreno(V, tipo, x);
    return `<div class="esito-a">
          <div class="segmenti" role="group" aria-label="Tipo di biglietto">
            ${[['carta', 'Di carta'], ['digitale', 'Digitale']].map(([k, t]) => `<button type="button" data-tipo-b="${k}" aria-pressed="${k === tipo}">${t}</button>`).join('')}
          </div>
          ${e.vale
            ? `<div class="esito-grande verde">${ico('spunta')}<b>Biglietto valido per questo treno</b><span>${e.testo}</span></div>`
            : `<div class="esito-grande arancio">${ico('biglietto')}<b>Occorre un nuovo biglietto</b><span>${e.testo}</span></div>
          <p class="muto">${COMPRA}</p>
          ${x.da === D.viaggio.cambio ? `<button type="button" class="btn btn-secondario" data-biglietteria>${ico('casa')}Orari della biglietteria</button>` : ''}`}
        </div>`;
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
  // Quelle del viaggio di prova nascono sul server a ogni ritardo: si mostrano solo se servono a qualcosa
  const tutteProve = () => [...leggiProveVere(), ...leggiProve().filter((p) => provaIntera(p).ind.salva)]
    .filter((x, i, l) => l.findIndex((y) => y.data === x.data && y.treno === x.treno && y.stazione === x.stazione) === i).sort((x, y) => (x.data < y.data ? 1 : -1));
  // Il primo treno utile dopo la coincidenza persa. Conta da quando si arriva al cambio, non da
  // quando si apre l'app: altrimenti, aprendola tardi, la prova direbbe un treno sbagliato
  // Con un biglietto regionale conta il primo treno regionale: su una Freccia non vale
  const successivoProva = (V) => (V.prova ? V.alternative : alternativeVere(V, true)).find((x) => x.regionale || !soloRegionali(V.s.tratti)) || null;
  function creaProva(V, { t, rit, soppresso, stima, persa }) {
    const alt = persa ? successivoProva(V) : null;
    return {
      data: V.data, treno: t.numero, stazione: t.a, orario_previsto: daMinuti(t.arrivo), orario_reale: soppresso ? null : daMinuti(t.arrivo + rit), ritardo_min: rit, soppresso: Boolean(soppresso), stima: Boolean(stima),
      coincidenza_persa: persa, destinazione: V.a, arrivo_previsto: daMinuti(V.s.arrivo), arrivo_reale: alt ? daMinuti(alt.arrivo) : null, successivo: alt ? alt.nomi : null,
      ...viaggioDellaProva(V.s), creata_il: new Date().toISOString(), vera: !V.prova,
    };
  }
  const viaggioDellaProva = (v) => ({ da: v.tratti[0].da, partenza: daMinuti(v.partenza),
    treni: v.tratti.map((t) => ({ nome: `${t.nome_categoria || ''} ${t.numero}`.trim(), numero: t.numero, da: t.da, partenza: daMinuti(t.partenza), a: t.a, arrivo: daMinuti(t.arrivo) })) });
  // Le prove salvate prima del 30/12 (e quelle del viaggio di prova) non hanno il viaggio intero: si ricostruisce
  function provaIntera(p) {
    const x = { ...p };
    if (!x.treni) {
      const v = [...leggiViaggi(), ...(leggiJson('coinc_prove_attese', []) || [])].find((y) => y.soluzione && y.data === p.data && y.soluzione.tratti.some((t) => t.numero === p.treno));
      const T = D.viaggio.treni;
      if (v) Object.assign(x, viaggioDellaProva(v.soluzione));
      else if (p.treno === T[0].numero && p.destinazione === T[1].a && !p.vera) {
        const o = (h) => daMinuti(minuti(h));
        Object.assign(x, { da: T[0].da, partenza: o(T[0].partenza), treni: T.map((t) => ({ nome: t.nome.split(t.numero)[0] + t.numero, numero: t.numero, da: t.da, partenza: o(t.partenza), a: t.a, arrivo: o(t.arrivo) })) });
      }
    }
    // Viaggio di prova: il server scrive sempre lo stesso treno successivo, qui si ricalcola dal ritardo
    if (!p.vera && !x.successivo && x.coincidenza_persa && TR && TR.inOrario(daIso(x.data))) {
      const y = TR.giornata(x.stazione, x.destinazione, daIso(x.data), { cambioMin: 5 }).find((z) => z.partenza >= minuti(x.orario_reale) && z.arrivo > minuti(x.arrivo_previsto) && z.tratti.every((t) => t.regionale));
      if (y) x.arrivo_reale = daMinuti(y.arrivo);
    }
    if (x.coincidenza_persa && x.arrivo_reale && !x.successivo && TR && TR.inOrario(daIso(x.data))) {
      const y = TR.giornata(x.stazione, x.destinazione, daIso(x.data), { cambioMin: 5 }).find((z) => z.arrivo === minuti(x.arrivo_reale));
      if (y) x.successivo = y.tratti.map((t) => `${t.nome_categoria} ${t.numero}`).join(' + ');
    }
    // Il ritardo che conta: all'arrivo finale se la coincidenza è persa, altrimenti quello del treno
    x.finale = Boolean(x.coincidenza_persa && x.arrivo_reale);
    x.luogo = x.finale || x.soppresso ? x.destinazione : x.stazione;
    x.previsto = x.finale || x.soppresso ? x.arrivo_previsto : x.orario_previsto;
    x.effettivo = x.finale ? x.arrivo_reale : x.orario_reale;
    x.totale = x.finale ? (minuti(x.arrivo_reale) - minuti(x.arrivo_previsto) + 1440) % 1440 : x.soppresso ? null : x.ritardo_min;
    const i = (x.treni || []).findIndex((t) => t.numero === x.treno);
    x.persoT = x.coincidenza_persa && i >= 0 ? x.treni[i + 1] || null : null;
    x.misurato = x.stima === false;
    const tratti = x.treni || [];
    x.prezzo = x.da ? prezzoBiglietto(x.da, x.destinazione, x.data, tratti) : null;
    const fermo = Boolean(x.coincidenza_persa && !x.arrivo_reale);
    x.ind = x.luogo === x.destinazione || fermo
      ? indennizzo({ r: x.totale || 0, p: x.prezzo && x.prezzo.euro, regionali: soloRegionali(tratti), soppresso: x.soppresso, fermo })
      : { stato: 'no', titolo: 'Indennizzo non previsto', perche: `Conta il ritardo all'arrivo a ${x.destinazione}, non quello a ${x.luogo}.`, poi: '', salva: false };
    return x;
  }
  function registraProve() {
    const chiesti = leggiAttese().filter((x) => !x.prova).map((x) => ({ ...x, chiesto: true }));
    [...leggiViaggi(), ...chiesti].filter((v) => v.soluzione && v.data === isoOggi()).forEach(({ soluzione: s, data, chiesto }) => {
      const V = contestoViaggio(s, data, false);
      // Prova già chiesta: appena il ritardo è vero si salva, senza aspettare l'arrivo (dove poi si aggiorna)
      if (chiesto && !provaDi(V) && indennizzoDi(V).salva) salvaProva(V);
      // Conta il ritardo misurato all'arrivo: alla stazione del cambio, poi a destinazione
      const punti = [[V.t1, V.r1]];
      // Con la coincidenza persa il secondo treno è partito senza il passeggero: il suo ritardo non conta
      if (V.cambio && !V.persa) punti.push([V.ultimo, ritardoVivo(V.ultimo, V.a, 'arrivo', data)]);
      punti.forEach(([t, r], i) => {
        if (!r || !r.fatto || (r.rit < (chiesto ? 1 : 5) && !(i === 0 && V.persa))) return;
        const persa = i === 0 && Boolean(V.cambio) && V.persa;
        const p = creaProva(V, { t, rit: r.rit, stima: false, persa });
        const l = leggiProveVere();
        const gia = l.find((x) => x.data === data && x.treno === p.treno && x.stazione === p.stazione);
        if (!gia && !provaIntera(p).ind.salva) return; // senza indennizzo la prova non serve
        if (gia && gia.stima === false && gia.ritardo_min === p.ritardo_min && gia.coincidenza_persa === persa) return;
        scrivi('coinc_prove_vere', JSON.stringify([p, ...l.filter((x) => x !== gia)].slice(0, 30)));
      });
    });
  }
  // Dalla pagina del rimborso: "Salva le prove del ritardo per un secondo momento".
  // Se un ritardo c'è, si salva subito; altrimenti il viaggio resta in attesa e ci pensa registraProve
  const chiaveProva = (V) => `${V.data}-${V.s.tratti.map((t) => t.numero).join('-')}`;
  const leggiAttese = () => (leggiJson('coinc_prove_attese', []) || []).filter((x) => x.data >= isoOggi());
  const provaDi = (V) => tutteProve().find((p) => p.data === V.data && V.s.tratti.some((t) => t.numero === p.treno));
  function ritardoDaSalvare(V) {
    // Coincidenza persa: conta il treno che l'ha fatta perdere. Altrimenti il ritardo a destinazione
    const fine = [V.ultimo, ritardoVivo(V.ultimo, V.a, 'arrivo', V.data)];
    const punti = V.prova ? [[V.t1, { rit: V.rit1 }]]
      : V.persa && V.cambio ? [[V.t1, V.r1], [V.t2, V.r2, true]] : [fine, [V.t1, V.r1]];
    const x = punti.find(([, r]) => r && r.soppresso) || punti.find(([, r]) => r && r.rit > 0);
    // Misurato solo se il treno è già arrivato in quella stazione (per il secondo treno, alla partenza è una stima)
    return x ? { t: x[0], rit: x[1].rit || 0, soppresso: Boolean(x[1].soppresso), stima: x[1].soppresso ? false : !x[1].fatto || Boolean(x[2]) } : null;
  }
  function salvaProva(V) {
    const k = chiaveProva(V);
    if (V.data >= isoOggi()) scrivi('coinc_prove_attese', JSON.stringify([{ k, soluzione: V.s, data: V.data, prova: Boolean(V.prova) }, ...leggiAttese().filter((x) => x.k !== k)].slice(0, 10)));
    const r = ritardoDaSalvare(V);
    if (provaDi(V) || !r) return;
    const p = creaProva(V, { ...r, persa: Boolean(V.cambio) && V.persa });
    scrivi('coinc_prove_vere', JSON.stringify([p, ...leggiProveVere()].slice(0, 30)));
  }
  // La scelta nella pagina del rimborso, con quello che è successo dopo averla toccata
  function sceltaProveHtml(V) {
    const salvata = provaDi(V);
    if (salvata) {
      return `<div class="esito verde" style="margin:0 0 10px">${ico('spunta')}<span><b>Prove salvate.</b> <span>Si trovano in "I miei viaggi", scheda "Prove di ritardo".</span></span></div>
        <button class="btn btn-secondario" id="vedi-prove" style="margin:0">${ico('documento')}Vedi le prove</button>`;
    }
    // Se non spetta nulla la prova non serve: il motivo è già scritto sopra, nel riquadro dell'indennizzo
    if (!indennizzoDi(V).salva) return '';
    const passato = V.data < isoOggi() && !provaDi(V);
    return `<button class="btn btn-secondario" id="salva-prove" style="margin:0" ${passato ? 'disabled' : ''}>${ico('documento')}Salva le prove del ritardo per un secondo momento</button>
        ${passato ? '<p class="piccolo" style="margin:8px 0 0;text-align:center">Il viaggio è concluso e l\'app non ha registrato ritardi.</p>' : ''}`;
  }
  let provaInVolo = false;
  async function controllaProva() {
    leggiAttese().forEach((x) => { if (!x.prova) caricaVivo(x.soluzione.tratti, x.data); });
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
  const fonteProva = (p) => (p.vera ? 'Salvata in automatico con il ritardo reale di ViaggiaTreno. Per il rimborso fa fede il dato dell\'impresa ferroviaria.'
    : 'Salvata in automatico. Nel prototipo il ritardo è quello impostato dalla Regia: per un rimborso vero fa fede il dato di Trenitalia.');
  // Il testo da copiare: la prova intera. Resta in italiano, perché serve per l'impresa ferroviaria
  function testoProva(p0) {
    const p = provaIntera(p0);
    const giorno = new Date(`${p.data}T12:00:00`).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const r = [`Prova di ritardo (app ${D.nome_app}, DE CIA)`, `Data: ${giorno}`];
    if (p.da) r.push(`Viaggio: ${p.da} → ${p.destinazione}, partenza ${p.partenza}, arrivo previsto ${p.arrivo_previsto}`);
    (p.treni || []).forEach((t, i) => r.push(`Treno ${i + 1}: ${t.nome}, ${t.da} ${t.partenza} → ${t.a} ${t.arrivo}`));
    r.push('');
    if (p.totale !== null) r.push(`Ritardo all'arrivo a ${p.luogo}: ${p.totale} min`);
    r.push(`Arrivo previsto a ${p.luogo}: ${p.previsto}`);
    if (p.effettivo) r.push(`${p.finale ? 'Arrivo con il treno successivo' : p.misurato ? 'Arrivo effettivo' : 'Arrivo stimato'}: ${p.effettivo}${p.finale ? ' (orario previsto)' : ''}`);
    r.push('', 'Causa del ritardo:');
    r.push(p.soppresso ? `- Treno ${p.treno} soppresso` : `- Treno ${p.treno} in ritardo a ${p.stazione}: previsto ${p.orario_previsto}, ${p.misurato ? 'effettivo' : 'stimato'} ${p.orario_reale} (+${p.ritardo_min} min)`);
    if (p.coincidenza_persa) r.push(`- Coincidenza persa a ${p.stazione}${p.persoT ? `: treno ${p.persoT.numero} delle ${p.persoT.partenza}` : ''}`);
    if (p.finale) r.push(`- Treno successivo${p.successivo ? `: ${p.successivo}` : ''}, arrivo a ${p.destinazione} alle ${p.arrivo_reale}`);
    if (p.prezzo) r.push('', `Prezzo del biglietto: ${euro(p.prezzo.euro)}${p.prezzo.stima ? ' (stima dalle tariffe regionali)' : ''}`);
    r.push(`${p.prezzo ? '' : '\n'}${p.ind.titolo}. ${p.ind.perche}`);
    r.push('', `Fonte: ${p.vera ? 'ritardo di ViaggiaTreno, orario ufficiale Trenitalia' : 'viaggio di prova, ritardo impostato dalla Regia'}`, `Registrato il ${new Date(p.aggiornata_il || p.creata_il).toLocaleString('it-IT')}`);
    return r.join('\n');
  }

  // Ogni prova è una tendina: chiusa mostra giorno, tratta e ritardo; aperta gli orari e da cosa nasce
  const chiaveTendina = (p) => `prova-${p.data}-${p.treno}-${p.stazione}`;
  function provaCorpo(prove) {
    return prove.map((p0, i) => {
      const p = provaIntera(p0);
      const passo = (cls, titolo, sotto, lato) => `<li class="${cls}"><span class="t-pg"><b>${titolo}</b>${sotto ? `<small>${sotto}</small>` : ''}</span>${lato || ''}</li>`;
      const chiave = chiaveTendina(p);
      return `<details class="card prova" data-sez="${esc(chiave)}" ${aperto(chiave, false)}>
          <summary>
            <span class="testa-pg"><span class="data-pg">${esc(dataIt(p.data))}</span>
              ${p.da ? `<b translate="no">${esc(p.da)} → ${esc(p.destinazione)}</b>` : `<b>Treno ${esc(p.treno)}</b>`}
              <span class="ind-pg ${p.ind.stato}">${esc(p.ind.titolo)}</span></span>
            <span class="rit-pg">${p.totale === null ? 'Soppresso' : `+${esc(p.totale)} min`}</span>${ico('avanti')}
          </summary>
          <div class="dentro-pg">
          <div class="tot-pg"><b>${p.totale === null ? 'Treno soppresso' : `+${esc(p.totale)} min`}</b>${p.totale === null ? '' : `<span>Ritardo all'arrivo a ${esc(p.luogo)}</span>`}</div>
          <div class="ore-pg">
            <div><small>Arrivo previsto</small><b>${esc(p.previsto)}</b></div>
            ${p.effettivo ? `${ico('avanti')}<div class="dopo-pg"><small>${p.finale ? 'Arrivo con il treno successivo' : p.misurato ? 'Arrivo effettivo' : 'Arrivo stimato'}</small><b>${esc(p.effettivo)}</b></div>` : ''}
          </div>
          ${indennizzoHtml(p.ind)}
          <h3>Causa del ritardo</h3>
          <ol class="passi-pg">
            ${p.soppresso ? passo('rosso', `Treno ${esc(p.treno)} soppresso`)
              : passo('rosso', `Treno ${esc(p.treno)} in ritardo`, `<span>Arrivo a ${esc(p.stazione)}</span> <span translate="no">${esc(p.orario_previsto)} → ${esc(p.orario_reale)}</span>`, `<span class="pillola rossa">+${esc(p.ritardo_min)} min</span>`)}
            ${p.coincidenza_persa ? passo('rosso', 'Coincidenza persa', p.persoT ? `<span>Treno ${esc(p.persoT.numero)} delle ${esc(p.persoT.partenza)}</span>` : '') : ''}
            ${p.finale ? passo('', 'Treno successivo', `${p.successivo ? `<span translate="no">${esc(p.successivo)}</span> · ` : ''}<span>Orario previsto</span>`) : ''}
          </ol>
          <div class="fila-bottoni"><button class="btn btn-secondario btn-piccolo" data-copia="${i}">${ico('documento')}Copia il testo</button>${navigator.share ? `<button class="btn btn-secondario btn-piccolo" data-condividi="${i}">Condividi</button>` : ''}</div>
          <p class="piccolo">${fonteProva(p)}</p>
          </div>
        </details>`;
    }).join('');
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
        <label class="voce-switch" style="text-align:left;margin:0 0 12px;border-top:1px solid var(--linea);border-bottom:1px solid var(--linea)">${ico('assistenza')}<span class="testi-s"><b>Assistenza necessaria</b><span>Disabilità o mobilità ridotta: il capotreno ne è informato e attiva l\'assistenza.</span><span>Attivandola si acconsente a comunicarlo.</span></span>
          <span class="switch"><input type="checkbox" role="switch" id="assist-c" ${pref().assistenza ? 'checked' : ''}><i></i></span></label>
        <button class="btn btn-conferma" id="conferma">${ico('spunta')}Sì, avvisa il capotreno</button>
        ${senzaRete ? `<div class="esito giallo" style="margin:4px 0 10px;text-align:left">${ico('wifi')}<span>Connessione assente: la richiesta sarà inviata al ritorno del segnale. In caso di urgenza è disponibile l'invio tramite SMS.</span></div>
        <button class="btn btn-secondario" id="sms-c">${ico('messaggio')}Invia SMS</button>` : ''}
        ${CHIUDI}`);
    f.querySelector('[data-chiudi]').addEventListener('click', () => chiudi());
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
  // Tutte le persone di oggi, anche quelle a cui il capotreno ha già risposto
  const personeCt = () => [...stato.richieste, ...(stato.gia_risposte || [])];
  // I viaggi dell'app cambiano a Monselice: le richieste sono tutte di questa stazione
  const delleStazione = (nome) => (nome === D.viaggio.cambio ? personeCt() : []);
  // I treni veri che partono dalla stazione nell'ora dopo il treno del capotreno (orario ufficiale, app/coincidenze-ct.js),
  // più quelli dei passeggeri che hanno mandato una richiesta. Nei giorni in cui il 16955 non circola si usa il primo giorno utile.
  function coincidenzeCt(nome) {
    const C = window.COINCIDENZE_CT;
    const data = soluzioneProva(isoOggi()) ? isoOggi() : (prossimaProva() || { data: isoOggi() }).data;
    const g = data.replace(/-/g, '');
    const dow = (daIso(data).getDay() + 6) % 7;
    const attivo = ([giorni, dal, al, piu, meno]) => !meno.includes(g) && (piu.includes(g) || (giorni[dow] === '1' && dal <= g && g <= al));
    const righe = C && C.stazioni[nome] && g >= C.dal && g <= C.al ? C.stazioni[nome].filter((r) => attivo(C.servizi[r[4]])) : [];
    const lista = righe.map(([numero, cat, partenza, verso]) => ({ numero, cat, partenza, verso }));
    [...new Set(delleStazione(nome).map(coincidenzaDi))].filter((n) => !lista.some((x) => x.numero === n)).forEach((n) => {
      const riga = TR ? TR.tabellone(nome, daIso(isoOggi()), 'partenze').find((x) => x.numero === n) : null;
      lista.push(riga ? { numero: n, cat: riga.categoria, partenza: riga.ora, verso: riga.verso } : { numero: n, cat: 'Treno', partenza: null, verso: '' });
    });
    return lista.sort((p, q) => (p.partenza === null ? 9999 : p.partenza) - (q.partenza === null ? 9999 : q.partenza));
  }
  const conta = (l) => ({ tutte: l.length, assist: l.filter(assistenza).length });
  // Le stazioni di cambio della corsa, con l'orario reale di arrivo
  const cambiCt = (st) => st.fermate.map(([nome], i) => ({ nome, i, ora: st.orari[i], origine: i === 0 })).filter((s) => window.COINCIDENZE_CT && window.COINCIDENZE_CT.stazioni[s.nome]);
  let vaiGruppo = '';

  // Una stazione di cambio: chiusa è solo il rettangolo blu, toccandola escono le coincidenze su fondo chiaro.
  // bordo: nella pagina "A bordo" si vede sempre quante persone ci sono e dentro ci sono i bottoni di risposta
  function stazioneCtHtml(s, bordo) {
    const l = delleStazione(s.nome);
    const k = conta(l);
    const lista = coincidenzeCt(s.nome);
    const chiave = `${bordo ? 'b' : 't'}-${s.nome}`;
    const pillole = bordo
      ? `<span class="n-st ${k.tutte - k.assist ? '' : 'zero'}" aria-label="Richieste">${ico('persone')}${k.tutte - k.assist}</span><span class="n-st ${k.assist ? '' : 'zero'}" aria-label="Con assistenza">${ico('assistenza')}${k.assist}</span>`
      : k.tutte ? `<span class="n-st">${ico('persone')}${k.tutte}</span>` : '';
    return `<details class="staz-ct" data-sez="${esc(chiave)}" ${aperto(chiave, false)}>
        <summary>${bordo ? '' : '<span class="pallino"></span>'}<span class="nome-st"><b translate="no">${esc(s.nome)}</b>${bordo ? `<small>${daMinuti(s.ora)}</small>` : ''}</span>${pillole}${bordo ? '' : `<b class="ora-st">${daMinuti(s.ora)}</b>`}${ico('avanti')}</summary>
        <div class="lista-ct">${lista.length ? lista.map((x) => coincidenzaHtml(x, s, l.filter((r) => coincidenzaDi(r) === x.numero), bordo)).join('') : '<p class="piccolo">Nessuna coincidenza nell\'ora successiva.</p>'}</div>
      </details>`;
  }
  // Il capotreno può dare solo le prime due; le altre servono a leggere le risposte date prima del 30/12
  const NOMI_RISPOSTA = { confermata: 'Attende', rifiutata: 'Non attende', stiamo_chiedendo: 'Verifica in corso con la stazione', non_serve_piu: 'Non serve più: ritardo recuperato' };

  // Dopo la risposta i due bottoni lasciano il posto al messaggio con la risposta data; "Cambia risposta" li fa tornare
  let cambioRisposta = '';
  function rispostaCtHtml(data, chiave, gruppo) {
    const data2 = data && ['confermata', 'rifiutata'].includes(data.stato) ? data : null;
    if (data2 && cambioRisposta !== chiave) {
      const si = data2.stato === 'confermata';
      return `<div class="risposto-ct ${si ? 'si' : 'no'}" role="status">
            <span class="tondo-r">${ico(si ? 'spunta' : 'x')}</span>
            <span><span>Risposta già inviata</span><b>${si ? 'Il treno attende' : 'Il treno non attende'}</b><small>Inviata alle ${orario(data2.il)}. Vale anche per chi manda la richiesta dopo.</small></span>
          </div>
          <button class="cambia-r" data-cambia-r="${esc(chiave)}">Cambia risposta</button>`;
    }
    return `<div class="risposte-g due">
            <button class="btn btn-conferma" data-r="confermata" ${gruppo}>${ico('spunta')}Attende</button>
            <button class="btn btn-distruttivo" data-r="rifiutata" ${gruppo}>${ico('x')}Non attende</button>
          </div>
          ${data2 ? '<button class="cambia-r" data-cambia-r="">Annulla</button>'
    : '<div class="piede-r"><span class="piccolo">Una sola risposta per tutti, anche per chi manda la richiesta dopo.</span></div>'}`;
  }

  // Una coincidenza: chiusa mostra treno, margine e quante persone ci sono; aperta le divide per tipo e, a bordo, fa rispondere
  function coincidenzaHtml(x, s, l, bordo) {
    const k = conta(l);
    const normali = k.tutte - k.assist;
    // Il margine ha senso solo per chi è su questo treno
    const margine = x.partenza !== null && l.every((r) => !r.treno || r.treno === D.viaggio.treni[0].numero) ? x.partenza - s.ora : null;
    const chiave = `${bordo ? 'b' : 't'}-${s.nome}-${x.numero}`;
    const data = (stato.risposte || []).find((r) => r.coincidenza === x.numero && r.stazione === s.nome);
    const gruppo = `data-c="${esc(x.numero)}" data-st="${esc(s.nome)}"`;
    return `<details class="coinc-v" data-sez="${esc(chiave)}" data-gruppo-ct="${esc(`${s.nome}|${x.numero}`)}" ${aperto(chiave, Boolean(bordo && k.tutte))}>
        <summary>
          <span class="ora-c">${x.partenza === null ? '' : daMinuti(x.partenza)}</span>
          <span class="dove-c">${x.verso ? `<b translate="no">${esc(x.verso)}</b>` : ''}<span translate="no">${esc((TR && TR.CATEGORIE[x.cat]) || x.cat)} ${esc(x.numero)}</span>
            ${margine === null ? '' : `<span class="margine-c ${margine < 1 ? 'rosso' : margine < 5 ? 'giallo' : ''}">${margine < 0 ? 'Già partito all\'arrivo' : s.origine ? `${margine} min dopo la partenza` : `${margine} min dopo l'arrivo`}</span>`}
            ${bordo && data ? `<span class="data-r ${data.stato === 'confermata' ? 'si' : data.stato === 'rifiutata' ? 'no' : ''}">${ico(data.stato === 'confermata' || data.stato === 'non_serve_piu' ? 'spunta' : data.stato === 'rifiutata' ? 'x' : 'orologio')}<span>${NOMI_RISPOSTA[data.stato]}</span></span>` : ''}</span>
          ${k.tutte ? `<span class="n-cv">${ico('persone')}${k.tutte}</span>` : ''}${ico('avanti')}
        </summary>
        <div class="dentro-cv">
          <div class="conta-cv">
            <span class="${normali ? '' : 'zero'}"><b>${normali}</b><span>${ico('persone')}${normali === 1 ? 'Richiesta' : 'Richieste'}</span></span>
            <span class="${k.assist ? '' : 'zero'}"><b>${k.assist}</b><span>${ico('assistenza')}Con assistenza</span></span>
          </div>
          ${!bordo ? (k.tutte ? `<a class="btn btn-primario" href="#bordo" data-gruppo="${esc(`${s.nome}|${x.numero}`)}">Vedi le richieste${ico('avanti')}</a>` : '') : `
          ${k.assist ? `<p class="piccolo nota-sb">${ico('assistenza')}<span>Per i passeggeri con assistenza è opportuno avvisare anche la Sala Blu (numeri nel Profilo).</span></p>` : ''}
          ${rispostaCtHtml(data, `${s.nome}|${x.numero}`, gruppo)}`}
        </div>
      </details>`;
  }

  function bottoneRichieste(rich) {
    const a = rich.filter(assistenza).length;
    const n = rich.length - a;
    return `<div class="tappa-v bottone-diviso" data-tour="richieste-ct">
        <a href="#bordo"><b>${n}</b><span class="t">${ico('persone')}${n === 1 ? 'Richiesta' : 'Richieste'}</span><em>Apri →</em></a>
        <a href="#bordo"><b>${a}</b><span class="t">${ico('assistenza')}Con assistenza</span><em>Apri →</em></a>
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
    const rich = personeCt();
    const stCt = statoCorsa(t1.numero, v.ritardo_min || 0);
    const cambi = cambiCt(stCt);
    const [origine, capolinea] = [stCt.fermate[0], stCt.fermate[stCt.fermate.length - 1]];
    mostra(`
      <h1>Treno ${esc(n)}</h1>
      <p class="muto riga-ct"><span>Regionale</span> · <span translate="no">${esc(origine[0])} → ${esc(capolinea[0])}</span>${v.ritardo_min ? '' : ' · <span>In orario</span>'}</p>
      <div class="viaggio-unico">
      ${bottoneRichieste(rich)}
      <div class="tappa-v"><div class="card tratto-c barra-f" data-tour="treno-ct">
        <div class="riga-tc">${siglaDa('REG', n)}<span class="durata-tc">La corsa di oggi</span></div>
        <p class="verso-tc"><span class="cerchio-v">${ico('frecciadx')}</span><span>per ${esc(capolinea[0])}</span></p>
        <div class="dove-ora" style="margin-bottom:6px">${ico('treno')}<span><b>Posizione attuale</b>${esc(stCt.dove)}</span>${ritHtml({ rit: v.ritardo_min || 0 })}</div>
        ${stCt.inCorsa ? '' : `<p class="piccolo" style="margin:0 0 4px">Posizione di prova alle ${ora(D.ore_prova || '07:04')}.</p>`}
        ${lineaFermateHtml(stCt, (i, nome) => {
          const c = cambi.find((x) => x.i === i);
          return c ? { intero: stazioneCtHtml(c, false) } : {};
        })}
        <p class="piccolo" style="margin:8px 0 0">Orari: ${esc(D.fonte)}.</p>
      </div></div>
      </div>
      <button class="btn btn-distruttivo" id="cambia-treno">${ico('esci')}Cambia treno</button>`);
    $('cambia-treno').addEventListener('click', async () => {
      const si = await chiediConferma({ icona: 'esci', titolo: 'Cambiare treno?', testo: `L'app si scollega dal treno ${n}. Per vedere di nuovo le richieste dei passeggeri occorre collegare un treno.`, si: 'Sì, cambia treno', classeSi: 'btn-distruttivo' });
      if (!si) return;
      scrivi('coinc_treno_ct', ''); animaPagina = true; window.scrollTo(0, 0); disegna(true);
    });
    collegaSezioni();
    schermo.querySelectorAll('[data-gruppo]').forEach((a) => a.addEventListener('click', () => { vaiGruppo = a.dataset.gruppo; }));
  }
  let ricercaCt = '';

  function paginaBordo() {
    const n = trenoCt();
    if (!n) {
      mostra(`<h1>A bordo</h1>
        <div class="vuoto"><div class="icona-vuoto">${ico('treno')}</div><p class="sottotitolo" style="margin:0 0 4px;color:var(--testo)">Nessun treno collegato</p><p class="muto">Occorre prima collegare il treno in servizio, in "Il mio treno".</p></div>
        <a class="btn btn-primario" href="#treno">${ico('treno')}Collega il treno</a>`);
      return;
    }
    const st = statoCorsa(D.viaggio.treni[0].numero, stato.viaggio.ritardo_min || 0);
    // Arrivando da una coincidenza di "Il mio treno" si apre e si raggiunge la sua scheda
    const verso1 = vaiGruppo;
    vaiGruppo = '';
    if (verso1) { const [a, b] = verso1.split('|'); sezioniAperte[`b-${a}`] = true; sezioniAperte[`b-${a}-${b}`] = true; }
    mostra(`<h1>A bordo</h1>
      <p class="muto riga-ct"><span>Treno ${esc(n)}</span> · <span translate="no">${esc(st.fermate[0][0])} → ${esc(st.fermate[st.fermate.length - 1][0])}</span></p>
      <div class="lista-bordo" data-tour="richieste">${cambiCt(st).map((s) => stazioneCtHtml(s, true)).join('')}</div>`);
    collegaSezioni();
    if (verso1) {
      const g = schermo.querySelector(`[data-gruppo-ct="${CSS.escape(verso1)}"]`);
      if (g) setTimeout(() => g.scrollIntoView({ block: 'start', behavior: 'smooth' }), 350);
    }
    const messaggi = {
      confermata: ['ok', 'Conferma inviata', 'I passeggeri sono informati dell\'attesa del treno.'],
      rifiutata: ['info', 'Risposta inviata', 'I passeggeri sono informati e vedono i treni alternativi.'],
    };
    const rispondi = async (s, c, st1, b) => {
      const stessa = (r) => r.coincidenza === c && r.stazione === st1;
      // Riconfermare la risposta già data non rimanda l'avviso ai passeggeri
      if ((stato.risposte || []).some((r) => stessa(r) && r.stato === s)) { cambioRisposta = ''; disegna(true); return; }
      b.parentElement.querySelectorAll('button').forEach((x) => { x.disabled = true; });
      try {
        await chiama('rispondi', { stato: s, coincidenza: c, stazione: st1 });
        cambioRisposta = '';
        stato.risposte = [{ stato: s, stazione: st1, coincidenza: c, il: new Date().toISOString() }, ...(stato.risposte || []).filter((r) => !stessa(r))];
        if (paginaCorrente === 'bordo') disegna(true);
        notifica(...messaggi[s]);
      } catch (err) { toast('errore', 'Risposta non inviata', err.rete ? 'Connessione assente. Riprovare tra poco.' : err.message); }
      aggiorna(true);
    };
    schermo.querySelectorAll('[data-r]').forEach((b) => b.addEventListener('click', () => rispondi(b.dataset.r, b.dataset.c, b.dataset.st, b)));
    schermo.querySelectorAll('[data-cambia-r]').forEach((b) => b.addEventListener('click', () => { cambioRisposta = b.dataset.cambiaR; disegna(true); }));
  }

  function dettaglioRichiesta(r) {
    const treni = r.treno || r.coincidenza ? ` · treno ${esc(r.treno || '?')} → ${esc(r.coincidenza || '?')}` : '';
    return `${r.fonte === 'sms' ? ' · via SMS' : ''}${treni}`;
  }
  function etichetta(s) {
    return { inviata: 'nuova', vista: 'letta', stiamo_chiedendo: 'verifica in corso', nessuna_risposta: 'in attesa da molto' }[s] || s;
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
        ${voce('#privacy', 'scudo', 'Privacy')}
        ${voce('installa', 'home', 'Aggiungere l\'app alla schermata Home')}
      </ul></div>
      ${s === 'viaggiatore' ? `<p class="titolo-gruppo">Viaggi</p>
      <div class="card" style="padding-top:4px;padding-bottom:4px"><ul class="voci">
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
      <button class="btn btn-secondario" id="esci" style="margin-top:22px">${ico('esci')}Esci</button>
      <p class="piccolo" style="text-align:center">Prototipo DE CIA · dati di prova, nessun costo. <a href="#regia">Area del gruppo (regia)</a></p>`);
    $('esci').addEventListener('click', esci);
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
    coloreBarra();
  }
  // La barra del telefono: colore primario durante l'ingresso, sfondo nel resto dell'app
  function coloreBarra() {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta && !$('avvio')) meta.setAttribute('content', INGRESSI[paginaCorrente] ? '#6E95EF' : getComputedStyle(document.documentElement).getPropertyValue('--sfondo').trim());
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
      ${CHIUDI}`);
    collegaTema(f);
    f.querySelector('[data-chiudi]').addEventListener('click', () => chiudi());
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
        ${interruttore('assistenza', 'assistenza', 'Assistenza per la mobilità', 'Nella richiesta al capotreno viene indicata la necessità di assistenza, che richiede più tempo per il cambio. Attivandola si acconsente a comunicarlo.')}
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

  // ---------- Privacy ----------
  // Descrive quello che l'app fa davvero. Se cambia un dato raccolto o un servizio usato,
  // va aggiornata anche questa pagina (e i testi in testi-en/fr/de/es.js).
  const PRIVACY = () => [
    ['utente', 'Chi gestisce i dati', [
      'Il gruppo DE CIA, per un progetto universitario. fiuu è un prototipo e non è un servizio di Trenitalia.',
      'Email: gruppodecia@gmail.com (indirizzo di esempio, non attivo). Per scrivere davvero al gruppo c\'è il bottone in fondo alla pagina.',
    ]],
    ['home', 'Cosa resta sul telefono', [
      'Nome, email, viaggi salvati, ricerche, stazioni preferite, posizione e impostazioni.',
      'La password non viene salvata: resta solo un\'impronta che serve a riconoscerla.',
      '"Elimina account" cancella questi dati dal telefono. Restano solo la lingua e le scelte di aspetto e accessibilità.',
    ]],
    ...(googleAttivo() ? [['utente', 'Accesso con Google', [
      'È facoltativo. Google comunica all\'app nome, email, foto e codice dell\'account: fiuu salva solo nome ed email, su questo telefono. La password di Google non passa mai dall\'app.',
      'Google sa che l\'account è stato usato per entrare in fiuu e sulla sua pagina di accesso usa i propri cookie.',
      'Il collegamento si toglie dalle impostazioni dell\'account Google. "Elimina account" cancella solo i dati su questo telefono.',
    ]]] : []),
    ['invia', 'Richieste al capotreno', [
      'Vengono inviati i numeri dei due treni, la lingua, l\'ID utente e, se attivata, la necessità di assistenza. Nome ed email non vengono inviati.',
      'La necessità di assistenza può rivelare informazioni sulla salute: è facoltativa e parte solo se viene attivata.',
      'Nel prototipo l\'accesso del capotreno è simulato: chiunque provi quella parte dell\'app può vedere le richieste.',
      'Con un SMS il gruppo riceve anche il numero di telefono.',
    ]],
    ['posizione', 'Posizione', [
      'Viene letta solo toccando "Stazioni più vicine", dopo il permesso del telefono. Serve a mostrare le distanze, resta sul telefono e non viene inviata al gruppo.',
    ]],
    ['campana', 'Notifiche', [
      'Se attivate, vengono salvati l\'indirizzo tecnico per le notifiche, l\'ID utente e gli avvisi programmati dei viaggi.',
      'Gli avvisi passano dal servizio di notifiche del telefono, per esempio Apple o Google. Si disattivano dalle impostazioni del telefono.',
    ]],
    ['messaggio', 'Messaggi e prove di ritardo', [
      'Assistenza, reclami e valutazioni arrivano al gruppo DE CIA con nome, ID utente, lingua ed email, se indicata. Per il capotreno arriva anche il codice inserito.',
      'Per il viaggio di prova vengono salvati anche i dati del ritardo, collegati all\'ID utente.',
    ]],
    ['lingua', 'Servizi esterni', [
      'L\'app è ospitata da Vercel, i dati sono su Supabase e le email passano da Resend. Le foto arrivano da Wikimedia e le mappe da OpenStreetMap.',
      'Vercel, Wikimedia e OpenStreetMap ricevono l\'indirizzo internet (IP) del telefono, come succede con ogni sito.',
      'Alcuni di questi servizi possono trattare i dati fuori dall\'Unione europea.',
    ]],
    ['scudo', 'Cookie', [
      'fiuu non usa cookie. Usa la memoria del telefono solo per funzionare, quindi non serve un banner per il consenso.',
    ]],
    ['documento', 'Perché e per quanto tempo', [
      'I dati servono a fornire le funzioni richieste. Posizione, notifiche e assistenza si basano sul consenso, che si può ritirare in qualsiasi momento.',
      'I dati nell\'archivio del gruppo vengono cancellati entro un mese dopo l\'esame, o prima su richiesta.',
    ]],
    ['spunta', 'I diritti sui propri dati', [
      'È possibile chiedere di vedere, correggere, ricevere, limitare o cancellare i propri dati, oppure opporsi al loro uso.',
      'Nella richiesta va indicato l\'ID utente. Va copiato prima di eliminare l\'account, perché poi cambia.',
      'È possibile anche presentare un reclamo al Garante per la protezione dei dati personali.',
    ]],
  ];
  const privacyAperte = new Set(); // la pagina si ridisegna da sola: le voci aperte restano aperte
  const notaInvio = () => '<p class="piccolo" style="margin:10px 0 0">Il messaggio arriva al gruppo DE CIA con nome e ID utente. <a href="#privacy">Come sono usati i dati</a></p>';

  // Avviso all'apertura, per tutti (anche per chi è già entrato). Dopo "Ho capito" o "Leggi la
  // privacy" non torna più; se si chiude in un altro modo, ricompare alla prossima apertura.
  function avvisoPrivacy() {
    if (leggi('coinc_privacy_vista') || paginaCorrente === 'privacy' || bloccato()) return;
    const { f, chiudi } = apriFoglio(`
      <div class="icona-foglio">${ico('scudo')}</div>
      <h2>Privacy</h2>
      <p class="muto">fiuu non usa cookie né pubblicità. Alcune funzioni usano posizione, notifiche e richieste di assistenza, solo se attivate.</p>
      <button class="btn btn-primario" data-ok>Ho capito</button>
      <button class="btn btn-secondario" data-leggi>Leggi la privacy</button>`);
    const vista = () => scrivi('coinc_privacy_vista', new Date().toISOString());
    f.querySelector('[data-ok]').addEventListener('click', () => { vista(); chiudi(); });
    f.querySelector('[data-leggi]').addEventListener('click', () => { vista(); chiudi(false); vai('privacy'); });
  }

  function paginaPrivacy() {
    const s = sessione();
    mostra(`
      ${s ? tornaAccount() : barraIndietro()}
      <h1>Privacy</h1>
      <div class="card" style="margin-top:14px">
        <h2>In breve</h2>
        <ul class="elenco">
          <li>Nessun cookie, nessuna pubblicità, nessuna statistica sull'uso.</li>
          <li>Account e posizione restano su questo telefono.</li>
          <li>Al gruppo DE CIA arrivano solo richieste, avvisi attivati, messaggi e prove di ritardo del viaggio di prova.</li>
          <li>È un prototipo: è meglio usare dati di prova.</li>
        </ul>
      </div>
      ${PRIVACY().map(([icona, t, righe], i) => `<details class="card apri" data-pv="${i}" ${privacyAperte.has(i) ? 'open' : ''}><summary><span class="titolo-icona">${ico(icona)}<span>${t}</span></span><span class="chevron">${ico('avanti')}</span></summary>
        <div class="corpo">${righe.map((r, n) => `<p class="muto" style="margin:${n ? '10px' : '0'} 0 0">${esc(r)}</p>`).join('')}</div></details>`).join('')}
      <p class="titolo-gruppo">ID utente</p>
      <div class="card">
        <div class="codice" style="display:flex;align-items:center;gap:10px"><span class="id-utente" translate="no" style="flex:1">${esc(vid)}</span>
          <button class="btn btn-secondario btn-piccolo" id="copia-id" style="margin:0;width:auto">${ico('copia')}Copia</button></div>
        <p class="piccolo" style="margin:10px 0 0">Codice casuale creato da questo telefono. Va indicato nelle richieste sui dati.</p>
      </div>
      <a class="btn btn-secondario" href="${s ? '#assistenza' : '/#racconta'}">${ico('messaggio')}Scrivi al gruppo DE CIA</a>
      <a class="btn btn-terziario" href="https://www.garanteprivacy.it/" target="_blank" rel="noopener">Sito del Garante privacy</a>
      <p class="piccolo" style="text-align:center">Aggiornata il 30 dicembre 2026</p>`);
    if (s) collegaTorna(); else collegaIndietro();
    schermo.querySelectorAll('[data-pv]').forEach((d) => d.addEventListener('toggle', () => {
      if (d.open) privacyAperte.add(+d.dataset.pv); else privacyAperte.delete(+d.dataset.pv);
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
        tratta: `App ${D.nome_app} · ${tratta}`,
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
        ${notaInvio()}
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
          ${notaInvio()}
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
        ${notaInvio()}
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
        <span class="avatar-grande" style="background:var(--blu);color:var(--su-blu)">${ico('logo')}</span>
        <div><p class="sottotitolo nome-app" style="margin:0" translate="no">${esc(D.nome_app)}</p><p class="muto" style="margin:0">Prototipo 0.4 · dicembre 2026</p></div>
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
      ['Cosa vuol dire l\'icona grigia?', 'Passeggero con disabilità o mobilità ridotta: richiede più tempo per il cambio. Queste richieste sono conteggiate a parte.'],
      ['Cosa riceve chi manda la richiesta dopo la risposta?', 'La stessa risposta, in automatico. Se il capotreno la cambia, la nuova risposta arriva a tutti i passeggeri di quella coincidenza.'],
      ['Come rispondo ai passeggeri?', 'Dopo il contatto con il capostazione si seleziona una risposta, inviata a tutti i passeggeri della coincidenza.'],
    ] : [
      ['Come seguo il mio viaggio?', 'Dalla Home si scelgono partenza, destinazione e orario, poi "Aggiungi ai miei viaggi".'],
      ['Quando posso avvisare il capotreno?', 'Quando il margine per il cambio è ridotto o la coincidenza è a rischio si attiva il bottone "Avvisa il capotreno". È sufficiente un tocco.'],
      ['Cosa succede dopo che ho avvisato?', 'Il capotreno legge la richiesta e verifica con la stazione. Ogni passaggio è visibile nella pagina del viaggio e la risposta arriva con una notifica.'],
      ['Passeggeri con disabilità o difficoltà motorie', 'Nella richiesta al capotreno è possibile attivare "Assistenza necessaria", anche in modo permanente da Account, Accessibilità.'],
      ['E se non c\'è internet?', 'La richiesta resta in attesa e viene inviata al ritorno del segnale. È disponibile anche un SMS già compilato.'],
      ['Quando spetta un rimborso?', 'Nella pagina del viaggio, alla voce "Rimborso", sono indicate le condizioni. Le prove del ritardo salvate dall\'app sono in "I miei viaggi", scheda "Prove di ritardo".'],
    ];
    mostra(`${tornaAccount()}
      <h1>Domande frequenti</h1>
      <div style="margin-top:14px">${domande.map(([q, a]) => `<details class="card apri"><summary><span class="titolo-icona">${ico('aiuto')}${esc(q)}</span><span class="chevron">${ico('avanti')}</span></summary><div class="corpo"><p class="muto" style="margin:0">${esc(a)}</p></div></details>`).join('')}</div>
      <a class="btn btn-secondario" href="#assistenza">${ico('messaggio')}Altre domande: contattare il gruppo DE CIA</a>`);
    collegaTorna();
  }

  async function eliminaAccount() {
    const si = await chiediConferma({ icona: 'cestino', titolo: 'Eliminare l\'account?', testo: 'Saranno cancellati da questo telefono account, viaggi salvati e notifiche. Le richieste già inviate restano nell\'archivio del gruppo: per cancellarle serve l\'ID utente, nella pagina Privacy. L\'operazione non è reversibile.', si: 'Elimina account', classeSi: 'btn-distruttivo' });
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
  function paginaRimborso() {
    const { da, V, codice: codiceB } = contestoRimborso();
    const treni = V.s.tratti.map((t) => t.numero).join(' + ');
    const rotta = `${V.t1.da} → ${V.a}`;
    if (!V.prova) caricaVivo(V.s.tratti, V.data);
    const prova = provaDi(V);
    const pb = prezzoDi(V);
    const prezzo = pb && pb.euro;
    const esito = indennizzoDi(V);
    const opzione = sceltaProveHtml(V);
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
        <div class="riga-b">${ico('biglietto')}Prezzo del biglietto<span class="val prezzo-r"><input type="text" inputmode="decimal" id="prezzo-r" aria-label="Prezzo del biglietto in euro" placeholder="0,00" value="${prezzo ? prezzo.toFixed(2).replace('.', ',') : ''}"> €</span></div>
        <p class="piccolo" style="margin:8px 0 0">${pb && pb.stima ? 'Stima dalle tariffe regionali ufficiali, adulto in 2ª classe. Se il prezzo sul biglietto è diverso, correggerlo qui.' : pb ? 'Prezzo inserito a mano. Per tornare alla stima, cancellarlo.' : 'Il prezzo di questo treno cambia ogni giorno: scrivere quello indicato sul biglietto.'}</p>
        ${indennizzoHtml(esito)}
      </div>
      <p class="titolo-gruppo">Richiesta</p>
      <div class="card">
        <div class="campo" style="margin:0"><label for="motivo-r">Motivo della richiesta di rimborso</label>
          <select id="motivo-r"><option value="">Selezionare…</option>${Object.entries(MOTIVI_RIMBORSO).map(([k, [t]]) => `<option value="${k}" ${k === motivoRimborso ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>
        ${m ? `<div class="esito blu" style="margin:14px 0 0">${ico('info')}<span>${esc(m[1])}</span></div>
          ${perRitardo && esito.salva ? `<p class="piccolo" style="margin:10px 0 0">${prova ? 'La prova del ritardo salvata dall\'app è allegata.' : 'Nessuna prova del ritardo registrata per questo viaggio.'}</p>` : ''}` : ''}
        <button class="btn btn-primario" id="prepara-r" style="margin:14px 0 0" ${m && (!perRitardo || esito.salva) ? '' : 'disabled'}>${ico('rimborso')}Prepara la richiesta</button>
        ${perRitardo && !esito.salva ? `<p class="piccolo" style="margin:8px 0 0;text-align:center">${esc(esito.titolo)}</p>` : ''}
        ${opzione ? `<p class="oppure-r"><span>oppure</span></p>${opzione}` : ''}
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
      correggiPrezzo(V, n > 0 && n < 1000 ? n : null);
      ultimaFirma = '';
      disegna(true);
    });
    $('motivo-r').addEventListener('change', (e) => { motivoRimborso = e.target.value; e.target.blur(); ultimaFirma = ''; disegna(true); });
    if ($('salva-prove')) $('salva-prove').addEventListener('click', () => { salvaProva(V); vibra(6); toast('ok', provaDi(V) ? 'Prove salvate' : 'Scelta registrata', 'In "I miei viaggi", scheda "Prove di ritardo".'); ultimaFirma = ''; disegna(true); });
    if ($('vedi-prove')) $('vedi-prove').addEventListener('click', () => {
      const p = provaDi(V);
      if (p) sezioniAperte[chiaveTendina(p)] = true; // la prova appena salvata si trova già aperta
      apriProve();
    });
    $('prepara-r').addEventListener('click', () => {
      const giorno = daIso(V.data).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
      let testo = `Richiesta di rimborso\nViaggio: ${rotta}, ${giorno}\nTreni: ${treni}${codiceB ? `\nBiglietto: ${codiceB}` : ''}${prezzo ? `\nPrezzo: ${prezzo.toFixed(2).replace('.', ',')} €` : ''}\nMotivo: ${m[0]}`;
      if (prova && perRitardo) testo += `\n\n${testoProva(prova)}`;
      const { f, chiudi } = apriFoglio(`<div class="icona-foglio">${ico('rimborso')}</div><h2>Richiesta pronta</h2>
        <p class="muto">Nel prototipo la richiesta non viene inviata. Il testo va copiato nel modulo di rimborso dell'impresa ferroviaria, oppure mostrato in biglietteria.</p>
        <p class="piccolo" translate="no" style="white-space:pre-wrap;padding:10px 12px;border-radius:12px;background:var(--sfondo);color:var(--testo-2)">${esc(testo)}</p>
        <button class="btn btn-primario" data-copia-r>${ico('copia')}Copia il testo</button>
        ${CHIUDI}`);
      f.querySelector('[data-copia-r]').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(testo); toast('ok', 'Testo copiato'); } catch (e) { window.prompt('Copia:', testo); }
      });
      f.querySelector('[data-chiudi]').addEventListener('click', () => chiudi());
    });
  }



  function sceltaLingua() {
    const L = window.LINGUA.attuale;
    const voce = (cod, nome) => `<li><button data-l="${cod}" translate="no">${nome}${L === cod ? `<span class="freccia" style="color:var(--blu-testo)">${ico('spunta')}</span>` : ''}</button></li>`;
    const { f, chiudi } = apriFoglio(`<div class="icona-foglio">${ico('lingua')}</div><h2>Lingua</h2>
      <ul class="voci" style="margin-bottom:12px">${Object.entries(window.LINGUA.nomi).map(([c, n]) => voce(c, n)).join('')}</ul>
      ${CHIUDI}`);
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
    const { f, chiudi } = apriFoglio(`<div class="icona-foglio">${ico('home')}</div><h2>Aggiungere l'app alla schermata Home</h2>${testo}${CHIUDI}`);
    f.querySelector('[data-chiudi]').addEventListener('click', () => chiudi());
  }

  // ---------- Regia (solo per il gruppo) ----------
  function paginaRegia() {
    const v = stato.viaggio;
    const scelte = [0, 2, 4, 6, 8, 12, 120];
    mostra(`
      <h1>Regia</h1>
      <p class="muto">Solo per i test. Le scelte effettuate qui sono visibili subito a passeggeri e capotreno; i passeggeri ricevono una notifica.</p>
      <div class="card">
        <h2>Ritardo previsto a ${esc(D.viaggio.cambio)}</h2>
        <div class="griglia">${scelte.map((s) => `<button class="btn btn-secondario ${s === v.ritardo_min ? 'scelto' : ''}" data-ritardo="${s}">${s} min</button>`).join('')}</div>
        <div class="riga"><input type="number" id="ritardo" min="0" max="180" inputmode="numeric" placeholder="Altro" aria-label="Altro ritardo in minuti"><button class="btn btn-secondario" id="imposta" style="margin:0">Imposta</button></div>
        <p class="piccolo" style="margin-top:10px">Con 12 min la coincidenza è persa ma l'indennizzo non è previsto. Con 120 min è previsto.</p>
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
      { sel: '[data-tour="cerca"]', titolo: 'Aggiungi un treno', testo: 'Scegliere partenza, destinazione e orario e toccare "Trova treni". Poi salvare il viaggio con "Aggiungi ai miei viaggi".' },
      { sel: '[data-tour="tab-viaggi"]', titolo: 'I miei viaggi', testo: 'Elenco dei viaggi salvati. Quello in corso è in alto, con il ritardo reale. Sotto, i prossimi. Nella seconda scheda, le prove di ritardo.' },
      { sel: '[data-tour="campanella"]', titolo: 'Le notifiche', testo: 'Ritardi, risposte del capotreno e conferme restano disponibili qui.' },
      { sel: '[data-tour="tab-account"]', titolo: 'Account', testo: 'Lingua, aspetto chiaro o scuro, accessibilità, privacy, regole dei biglietti e aiuto.' },
      { sel: '#tasto-aiuto', titolo: 'Serve aiuto?', testo: 'Il punto di domanda in alto a sinistra apre l\'aiuto sul funzionamento dell\'app.' },
    ],
    dettaglio: [
      { sel: '[data-tour="margine"]', titolo: 'Minuti per il cambio', testo: 'Minuti reali per la coincidenza a Monselice. Verde: sufficiente. Giallo: ridotto. Rosso: a rischio.' },
      { sel: '[data-tour="avvisa"]', titolo: 'Avvisa il capotreno', testo: 'Il bottone si attiva quando il margine per il cambio è ridotto o la coincidenza è a rischio: il capotreno viene informato del cambio e verifica con la stazione la possibilità di attesa.' },
      { sel: '[data-tour="sezioni"]', titolo: 'Hai perso il treno?', testo: 'Treni successivi, validità del biglietto e rimborso.' },
    ],
    capotreno: [
      { sel: '[data-tour="treno-ct"]', titolo: 'Treno in corso', testo: 'Inserendo il numero del treno in servizio l\'app mostra fermate, ritardo e passeggeri in coincidenza.' },
      { sel: '[data-tour="tab-bordo"]', titolo: 'A bordo', testo: 'Qui arrivano in tempo reale le richieste dei passeggeri. Chi ha bisogno di assistenza ha un\'icona grigia ed è contato a parte.' },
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
    if (!g || $('avvio') || caricamentoVisibile || window.INGRESSO.attivo() || bloccato() || leggi(`coinc_guida_${g}`) === '1') return;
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
    else if (Notification.permission === 'denied') parte = '<div class="esito giallo">' + ico('attenzione') + '<span>Le notifiche sono bloccate. Si riattivano da Impostazioni del telefono, poi Notifiche, poi fiuu.</span></div>';
    else if (attivi) parte = `<div class="esito verde">${ico('spunta')}<span>Avvisi attivi per questo viaggio.</span></div>`;
    else parte = '';
    const puoAttivare = pushSupportato() && Notification.permission !== 'denied' && !attivi;
    const { f, chiudi } = apriFoglio(`
        <div class="anteprima-banner" aria-hidden="true">
          <span class="icona-app">${ico('logo')}</span>
          <span class="testo-banner" translate="no"><span class="riga1"><b>${esc(D.nome_app)}</b><small>${esc(T('adesso'))}</small></span><b>${esc(es.titolo)}</b><span>${esc(es.testo)}</span></span>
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
        <p class="piccolo" style="text-align:left">Il riquadro fisso sulla schermata di blocco (Attività in tempo reale) è disponibile solo per le app scaricate dall'App Store. Per un'app web sono possibili i banner delle notifiche.</p>
        ${CHIUDI}`);
    f.querySelector('[data-chiudi]').addEventListener('click', () => {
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
          : bloccate ? `<div class="esito giallo">${ico('attenzione')}<span>Le notifiche sono bloccate. Si riattivano da Impostazioni del telefono, poi Notifiche, poi fiuu.</span></div>` : ''}
        <label class="voce-switch riga-ab">${ico('campana')}<span class="testi-s"><b>Attiva le notifiche</b><span>L'app scrive se il treno è in orario.</span></span>
          <span class="switch"><input type="checkbox" role="switch" id="ab-si" checked><i></i></span></label>
        <div id="ab-scelte">
          <p class="etichetta-sezione">Nei giorni</p>
          <div class="giorni-ab" role="group" aria-label="Giorni della settimana">${GIORNI_SETT.map(([l, n], g) => `<button type="button" data-g="${g}" aria-label="${n}" aria-pressed="${giorni.includes(g)}"><span translate="no">${esc(LOC === 'it-IT' ? l : nomeGiornoBreve(g).slice(0, 2))}</span></button>`).join('')}</div>
          <p class="piccolo" id="ab-nota" style="text-align:left;margin:8px 0 0" hidden></p>
          <p class="etichetta-sezione">A quest'ora</p>
          <label class="ora-ab">${ico('orologio')}<input type="time" id="ab-ora" aria-label="Orario della notifica" value="${prima ? prima.ora : hhmm(Math.max(0, s.partenza - 30))}"></label>
        </div>
        <button class="btn btn-primario" id="ab-ok" style="margin-top:20px" ${ferma && !prima ? 'disabled' : ''}>Conferma</button>
        ${CHIUDI}`);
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
  $('marchio').innerHTML = ico('logo');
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

  const esitoGoogle = ritornoDaGoogle();
  if (esitoGoogle && esitoGoogle[0] !== 'ok') history.replaceState(null, '', '#accesso-viaggiatore');
  const rientro = Boolean(esitoGoogle && esitoGoogle[0] === 'ok');
  if (rientro) window.INGRESSO.prepara();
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
    setTimeout(() => { nascondiCaricamento();
      // Di ritorno da Google il treno riparte come negli altri accessi
      togliAvvio(rientro ? async () => {
        await window.INGRESSO.parti('Accesso in corso…');
        window.INGRESSO.scopri(() => { avvisoPrivacy(); forseGuida(); });
        aggiornaIscrizione('viaggiatore');
        notifica(...esitoGoogle);
      } : null);
      if (esitoGoogle && !rientro) toast(...esitoGoogle);
    }, Math.max(0, 700 - (Date.now() - inizio)));
  });
  setTimeout(rinnovaAbituali, 5000);
  setInterval(() => { if (!document.hidden) aggiorna(false); }, OGNI_MS);
})();
