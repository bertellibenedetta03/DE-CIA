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
    cerca: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    casa: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    copia: '<rect width="13" height="13" x="9" y="9" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    regole: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/><path d="M8 7h8M8 11h6"/>',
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
    <svg class="treno-c" viewBox="0 0 64 30" aria-hidden="true">
      <path d="M3 4h40c9 0 16 6 18 14v3a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" fill="#1A4FA3"/>
      <rect x="6" y="8" width="8" height="6" rx="1.5" fill="#fff"/><rect x="17" y="8" width="8" height="6" rx="1.5" fill="#fff"/><rect x="28" y="8" width="8" height="6" rx="1.5" fill="#fff"/>
      <path d="M42 8h3c4 0 8 3 10 7h-13z" fill="#fff"/>
      <rect x="1" y="17" width="58" height="2" fill="#2E8BD6"/>
      <circle cx="12" cy="25" r="3.5" fill="#1C2430"/><circle cx="22" cy="25" r="3.5" fill="#1C2430"/><circle cx="42" cy="25" r="3.5" fill="#1C2430"/><circle cx="52" cy="25" r="3.5" fill="#1C2430"/>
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
    if (navigator.vibrate && (tipo === 'ok' || tipo === 'attenzione')) { try { navigator.vibrate(12); } catch (e) { /* niente */ } }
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
          ? `Il treno delle ${ora(t1.partenza)} arriva a ${D.viaggio.cambio} alle ${piuMinuti(t1.arrivo, r1)}. Margine per il cambio: ${Math.max(m, 0)} min.`
          : `Il tuo treno arriva a ${D.viaggio.cambio} alle ${piuMinuti(t1.arrivo, r1)}.`;
        notifica(tipo, `Ritardo di ${r1} minuti`, testo);
      } else {
        notifica('ok', 'Treno in orario', `Il treno delle ${ora(t1.partenza)} arriva a ${D.viaggio.cambio} alle ${ora(t1.arrivo)}.`);
      }
    }
    if (s === 'viaggiatore') {
      const a = prima.mia && prima.mia.stato;
      const b = dopo.mia && dopo.mia.stato;
      if (b && a !== b && b !== 'inviata') {
        const testi = {
          vista: ['info', 'Il capotreno ha letto la tua richiesta', 'Ora chiede alla stazione se la coincidenza può aspettarti.'],
          stiamo_chiedendo: ['info', 'Il capotreno sta chiedendo', `Sta parlando con la stazione di ${D.viaggio.cambio}.`],
          confermata: ['ok', 'Il treno ti aspetta', `Il treno delle ${ora(t2.partenza)} per ${t2.a} aspetta. Scendi e vai al binario ${t2.binario_partenza}.`],
          rifiutata: ['errore', 'Il treno non può aspettare', 'Apri il viaggio per vedere le alternative.'],
          non_serve_piu: ['ok', 'Il treno ha recuperato', 'Arrivi in tempo: nessuna attesa necessaria.'],
          nessuna_risposta: ['attenzione', 'Ancora nessuna risposta', 'Il capotreno può ancora rispondere. Intanto guarda le alternative.'],
        }[b];
        if (testi) notifica(testi[0], testi[1], testi[2]);
      }
    }
    if (s === 'capotreno') {
      const vecchie = new Set((prima.richieste || []).map((r) => r.id));
      const nuove = (dopo.richieste || []).filter((r) => !vecchie.has(r.id)).length;
      if (nuove) {
        notifica('attenzione', nuove === 1 ? 'Nuova richiesta' : `${nuove} nuove richieste`,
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
      if (paginaCorrente === 'capotreno') segnaVista();
      if (paginaCorrente === 'viaggio') controllaProva();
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
      await chiama('richiesta', { vid, fonte: coda.sms ? 'sms' : 'app', treno: coda.treno, coincidenza: coda.coincidenza });
      scriviCoda(null);
      notifica('ok', 'Messaggio inviato', 'È tornata la rete: il capotreno ha ricevuto la tua richiesta.');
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
        <h2>Niente internet? Manda un SMS</h2>
        <p class="muto">Si apre l'app Messaggi con il testo già scritto. Tu metti solo i due numeri di treno. Il messaggio arriva al gruppo DE CIA, che lo passa al capotreno.</p>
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
        <div class="campo"><label for="sms-treno">Numero del treno su cui sei</label>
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
      const testo = S.testo(pulisci(tr) || '…', pulisci(co) || '…', codice);
      f.querySelector('#sms-anteprima').textContent = testo;
      if (vaiSms) vaiSms.href = linkSms(numero, testo);
    };
    tr.addEventListener('input', prepara);
    co.addEventListener('input', prepara);
    prepara();
    f.querySelector('#sms-chiudi').addEventListener('click', () => chiudi());
    if (vaiSms) vaiSms.addEventListener('click', (e) => {
      if (!pulisci(tr) || !pulisci(co)) { e.preventDefault(); toast('errore', 'Mancano i numeri', 'Scrivi i due numeri di treno.'); return; }
      // La stessa richiesta resta anche in coda: quando torna internet entra nell'app
      // (se la Regia l'ha già inserita con il codice, non si crea un doppione).
      scriviCoda({ il: new Date().toISOString(), sms: true, treno: pulisci(tr), coincidenza: pulisci(co) });
      notifica('info', 'SMS preparato', 'Quando torna internet la richiesta entra anche nell\'app.', false);
      setTimeout(() => chiudi(), 500);
    });
  }

  // ---------- Pagine e navigazione ----------
  const PAGINE = ['benvenuto', 'accesso-viaggiatore', 'accesso-capotreno', 'home', 'viaggi', 'viaggio', 'capotreno', 'notifiche', 'account', 'regole', 'regia'];
  const CON_SCHEDE = ['home', 'viaggi', 'viaggio', 'capotreno', 'notifiche', 'account', 'regole'];
  const SOLO_VIAGGIATORE = ['home', 'viaggi', 'viaggio'];
  const sessione = () => leggi('coinc_sessione') || '';
  const casa = () => (sessione() === 'viaggiatore' ? 'home' : sessione() === 'capotreno' ? 'capotreno' : 'benvenuto');
  function rottaValida(h) {
    const s = sessione();
    if (h === 'profilo') h = 'account'; // vecchio nome
    if (!PAGINE.includes(h)) return casa();
    if (h === 'regia') return h;
    if (['benvenuto', 'accesso-viaggiatore', 'accesso-capotreno'].includes(h)) return s ? casa() : h;
    if (!s) return 'benvenuto';
    if (SOLO_VIAGGIATORE.includes(h) && s !== 'viaggiatore') return casa();
    if (h === 'viaggio' && !viaggioAperto()) return 'viaggi';
    if (h === 'capotreno' && s !== 'capotreno') return casa();
    return h;
  }
  function vai(r) {
    if (location.hash !== `#${r}`) location.hash = r;
    else { ultimaFirma = ''; disegna(); }
  }
  window.addEventListener('hashchange', () => {
    const r = rottaValida(location.hash.slice(1));
    if (`#${r}` !== location.hash) history.replaceState(null, '', `#${r}`);
    if (r === paginaCorrente) return;
    const prima = paginaCorrente;
    paginaCorrente = r;
    animaPagina = true;
    window.scrollTo(0, 0);
    // L'animazione di caricamento compare quando si apre un viaggio o si passa
    // tra pagine diverse (non tra le schede in basso, che devono essere istantanee)
    if (r === 'viaggio' || !(CON_SCHEDE.includes(prima) && CON_SCHEDE.includes(r))) mostraCaricamento(r === 'viaggio' ? 900 : 650, testoCaricamento(r));
    ultimaFirma = '';
    disegna(true);
    aggiorna(true);
  });
  function testoCaricamento(r) {
    return { viaggio: 'Carico il tuo viaggio…', capotreno: 'Carico il tuo treno…', regia: 'Apro la regia…' }[r] || 'Un attimo…';
  }

  function cornice() {
    const s = sessione();
    const conSchede = CON_SCHEDE.includes(paginaCorrente);
    $('barra').hidden = !(conSchede || paginaCorrente === 'regia');
    // In alto a destra: la campanella delle notifiche (o "Regia" nella pagina della regia)
    const destra = $('barra-destra');
    if (paginaCorrente === 'regia' || !s) destra.innerHTML = paginaCorrente === 'regia' ? `<span class="chip">${ico('regia')}Regia</span>` : '';
    else destra.innerHTML = `<a class="campanella ${paginaCorrente === 'notifiche' ? 'attiva' : ''}" href="#notifiche" aria-label="Notifiche" data-tour="campanella">${ico('campana')}<span data-badge></span></a>`;
    const nav = $('schede');
    nav.hidden = !conSchede;
    document.body.classList.toggle('con-tab', conSchede);
    if (conSchede) {
      const schede = s === 'capotreno'
        ? [{ id: 'capotreno', nome: 'Il mio treno', icona: 'treno' }, { id: 'account', nome: 'Account', icona: 'utente' }]
        : [{ id: 'home', nome: 'Home', icona: 'casa' }, { id: 'viaggi', nome: 'I miei viaggi', icona: 'biglietto' }, { id: 'account', nome: 'Account', icona: 'utente' }];
      const attiva = paginaCorrente === 'viaggio' ? 'viaggi' : paginaCorrente === 'regole' ? 'account' : paginaCorrente;
      nav.innerHTML = `<div class="dentro">${schede.map((t) => `<a class="tab ${t.id === attiva ? 'attiva' : ''}" href="#${t.id}" data-tour="tab-${t.id}" ${t.id === attiva ? 'aria-current="page"' : ''}>${ico(t.icona)}<span>${t.nome}</span></a>`).join('')}</div>`;
    }
    aggiornaBadge();
  }

  function mostra(html) {
    schermo.innerHTML = `<div class="${animaPagina ? 'pagina' : ''}">${html}</div>`;
    animaPagina = false;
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
    if (r === 'notifiche') return paginaNotifiche();
    if (r === 'viaggi') { paginaViaggi(); return forseGuida(); }
    if (r === 'home') { paginaHome(); return forseGuida(); }
    if (!stato) { schermo.innerHTML = ''; return; }
    if (r === 'viaggio') paginaDettaglio();
    if (r === 'capotreno') paginaCapotreno();
    if (r === 'regia') paginaRegia();
    forseGuida();
  }

  // ---------- 1. Chi sei? ----------
  function paginaBenvenuto() {
    const L = window.LINGUA.attuale;
    mostra(`
      <div class="segmenti lingua-scelta" role="group" aria-label="Lingua / Language" translate="no">
        <button type="button" data-lingua="it" aria-pressed="${L === 'it'}">IT</button>
        <button type="button" data-lingua="en" aria-pressed="${L === 'en'}">EN</button>
      </div>
      <div class="eroe">
        <div class="icona-eroe">${ico('percorso')}</div>
        <h1>Non perdere la coincidenza</h1>
        <p class="muto">Se il treno ritarda, avvisi il capotreno con un tocco e segui la risposta in tempo reale.</p>
      </div>
      <p class="sottotitolo" style="margin:18px 0 0">Chi sei?</p>
      <div class="ruoli">
        <button class="ruolo" data-ruolo="viaggiatore">
          <span class="icona-ruolo">${ico('passeggero')}</span>
          <span class="testi"><b>Passeggero</b><span>Vedi il margine del cambio e avvisi il capotreno</span></span>
          <span class="freccia">${ico('avanti')}</span>
        </button>
        <button class="ruolo" data-ruolo="capotreno">
          <span class="icona-ruolo">${ico('tesserino')}</span>
          <span class="testi"><b>Capotreno</b><span>Vedi chi deve cambiare e rispondi</span></span>
          <span class="freccia">${ico('avanti')}</span>
        </button>
      </div>
      <a class="btn btn-terziario" href="#regia">${ico('regia')}Area del gruppo DE CIA (regia)</a>
      <p class="piccolo" style="text-align:center">Prototipo DE CIA sul viaggio di prova ${esc(D.viaggio.titolo)}.</p>`);
    schermo.querySelectorAll('[data-ruolo]').forEach((b) =>
      b.addEventListener('click', () => vai(`accesso-${b.dataset.ruolo}`))
    );
    schermo.querySelectorAll('[data-lingua]').forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.lingua !== window.LINGUA.attuale) window.LINGUA.imposta(b.dataset.lingua);
    }));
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
    return `<button class="indietro" data-indietro>${ico('indietro')}Indietro</button>`;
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
      <h1>${crea ? 'Crea il tuo account' : 'Bentornato'}</h1>
      <p class="muto">${crea ? 'Ti serve per seguire le tue richieste e ricevere gli avvisi sul tuo viaggio.' : 'Entra con l\'email e la password del tuo account.'}</p>
      <div class="segmenti" role="group" aria-label="Tipo di accesso">
        <button type="button" data-modo="crea" aria-pressed="${crea}">Nuovo account</button>
        <button type="button" data-modo="accedi" aria-pressed="${!crea}">Ho già un account</button>
      </div>
      <form id="modulo" novalidate>
        ${crea ? `<div class="campo"><label for="nome">Nome</label><input type="text" id="nome" autocomplete="given-name" maxlength="40" required></div>` : ''}
        <div class="campo"><label for="email">Email</label><input type="email" id="email" autocomplete="email" inputmode="email" autocapitalize="off" value="${!crea && account ? esc(account.email) : ''}" required></div>
        <div class="campo"><label for="password">Password</label>${campoPassword('password', crea ? 'new-password' : 'current-password')}
          ${crea ? '<p class="aiuto">Almeno 8 caratteri.</p>' : ''}</div>
        <button class="btn btn-primario" type="submit" style="margin-top:6px">${crea ? 'Crea account' : 'Accedi'}</button>
      </form>
      ${notaPrototipo('Prototipo: l\'account resta solo su questo telefono e non viene inviato a nessun server. Puoi usare dati di prova.')}`);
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
      if (nomeEl) ok = erroreCampo(nomeEl, nomeEl.value.trim().length < 2 ? 'Scrivi il tuo nome.' : '') && ok;
      ok = erroreCampo(emailEl, emailValida(email) ? '' : 'Controlla l\'email: manca qualcosa.') && ok;
      ok = erroreCampo(pwEl, pw.length >= 8 ? '' : 'La password deve avere almeno 8 caratteri.') && ok;
      if (!ok) return;
      const imp = await impronta(`${email}|${pw}`);
      if (crea) {
        const nome = nomeEl.value.trim();
        document.activeElement.blur();
        await mostraCaricamento(900, 'Creo il tuo account…');
        scrivi('coinc_account', JSON.stringify({ nome, email, impronta: imp, creato_il: new Date().toISOString() }));
        entra('viaggiatore');
        notifica('ok', 'Account creato', `Benvenuto, ${nome}! Cerca il tuo treno per iniziare.`);
      } else {
        if (!account || account.email !== email) {
          erroreCampo(emailEl, 'Su questo telefono non c\'è un account con questa email. Scegli "Nuovo account".');
          return;
        }
        if (account.impronta !== imp) { erroreCampo(pwEl, 'Password sbagliata. Riprova.'); return; }
        document.activeElement.blur();
        await mostraCaricamento(800, 'Accesso in corso…');
        entra('viaggiatore');
        notifica('ok', 'Accesso eseguito', `Bentornato, ${account.nome}!`);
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
      <p class="muto">Entra con il tuo codice aziendale per vedere chi deve cambiare treno.</p>
      <div class="segmenti" role="group" aria-label="Codice da usare">
        <button type="button" data-modo="matricola" aria-pressed="${mat}">Matricola</button>
        <button type="button" data-modo="cid" aria-pressed="${!mat}">CID</button>
      </div>
      <form id="modulo" novalidate>
        <div class="campo">
          <label for="codice">${mat ? 'Numero di matricola' : 'CID, codice identificativo dipendente'}</label>
          <input type="text" id="codice" ${mat ? 'inputmode="numeric" maxlength="8"' : 'autocapitalize="characters" maxlength="12"'} autocomplete="off" spellcheck="false" required>
          <p class="aiuto">Lo trovi sul tesserino aziendale.</p>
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
    const si = await chiediConferma({ icona: 'esci', titolo: 'Vuoi uscire?', testo: 'Per rientrare ti serviranno di nuovo i tuoi dati di accesso.', si: 'Esci', classeSi: 'btn-distruttivo' });
    if (!si) return;
    const s = sessione();
    scrivi(chiaveNotifiche(), '[]');
    if (s === 'capotreno') scrivi('coinc_capotreno', '');
    scrivi('coinc_sessione', '');
    modoAccesso = 'accedi';
    vai('benvenuto');
    toast('info', 'Sei uscito', 'A presto!');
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
  function cercaViaggio(q) {
    const n = q.replace(/\s/g, '').toUpperCase();
    const treno = D.viaggio.treni.find((t) => t.numero === n);
    if (treno) return { tipo: 'treno', numero: n };
    if (/^[A-Z0-9]{8,14}$/.test(n) && /\d/.test(n)) return { tipo: 'biglietto', codice: n };
    return null;
  }
  const oggiTesto = () => new Date().toLocaleDateString(LOC, { day: 'numeric', month: 'long', year: 'numeric' });
  const dataBreve = () => new Date().toLocaleDateString(LOC, { day: 'numeric', month: 'short' });

  function pillolaMargine() {
    if (!stato) return '';
    const m = stato.viaggio.margine_reale;
    const c = colore(m);
    const cls = { verde: 'verde', giallo: 'arancio', rosso: 'rossa' }[c];
    const t = { verde: `Cambio ok · ${m} min`, giallo: `Cambio stretto · ${m} min`, rosso: 'Rischi la coincidenza' }[c];
    return `<span class="pillola ${cls}">${t}</span>`;
  }

  function cardViaggio(v) {
    const [t1, t2] = D.viaggio.treni;
    return `<button class="card-viaggio" data-apri="${esc(v.id)}">
        <span class="lato">${ico('biglietto')}</span>
        <span class="info">
          <span class="tipo">Biglietto regionale · ${esc(dataBreve())}</span>
          <span class="rotta">${esc(t1.da)} → ${esc(t2.a)}</span>
          <span class="dett">${ora(t1.partenza)} → ${ora(t2.arrivo)} · cambio a ${esc(D.viaggio.cambio)}</span>
          <span style="display:block;margin-top:6px">${pillolaMargine()}</span>
        </span>
        <span class="freccia">${ico('avanti')}</span>
      </button>`;
  }
  function collegaCard() {
    schermo.querySelectorAll('[data-apri]').forEach((b) => b.addEventListener('click', () => {
      scrivi('coinc_viaggio_aperto', b.dataset.apri);
      vai('viaggio');
    }));
  }

  function salvaViaggio(codiceBiglietto) {
    const l = leggiViaggi();
    const c = l.find((v) => v.id === ID_VIAGGIO);
    if (c) { if (codiceBiglietto) c.codice = codiceBiglietto; }
    else l.unshift({ id: ID_VIAGGIO, codice: codiceBiglietto || null, aggiunto_il: new Date().toISOString() });
    salvaViaggi(l);
    scrivi('coinc_viaggio_aperto', ID_VIAGGIO);
    notifica('ok', c ? 'Viaggio aggiornato' : 'Viaggio salvato', 'Lo trovi in "I miei viaggi". Ti avvisiamo se cambia qualcosa.');
    ricerca = null;
    vai('viaggio');
  }

  // ---------- Home: cerca il tuo viaggio ----------
  let ricerca = null;
  function paginaHome() {
    const acc = leggiJson('coinc_account', {}) || {};
    const [t1, t2] = D.viaggio.treni;
    const salvati = leggiViaggi();
    let risultato = '';
    if (ricerca && !ricerca.trovato) {
      risultato = `<div class="esito giallo" style="margin:14px 0 0">${ico('attenzione')}<span>Non troviamo "${esc(ricerca.q)}". Nel prototipo puoi seguire solo il viaggio di prova: prova con il treno ${esc(t1.numero)}.</span></div>`;
    } else if (ricerca) {
      const gia = salvati.some((v) => v.id === ID_VIAGGIO);
      risultato = `<div class="card" style="margin-top:14px">
          <span class="pillola verde">${ricerca.trovato.tipo === 'biglietto' ? `Biglietto ${esc(ricerca.trovato.codice)}` : `Treno ${esc(ricerca.trovato.numero)}`}</span>
          <h2 style="margin-top:10px">${esc(D.viaggio.titolo)}</h2>
          <div class="mini-tratta">
            <div class="st"><b>${ora(t1.partenza)}</b><span>${esc(t1.da)}</span></div>
            <div class="in-mezzo">cambio a ${esc(D.viaggio.cambio)}<i></i>${D.viaggio.cambio_min} min</div>
            <div class="st"><b>${ora(t2.arrivo)}</b><span>${esc(t2.a)}</span></div>
          </div>
          <p class="piccolo">${esc(t1.nome)}, poi ${esc(t2.nome)}. ${esc(t1.giorni)}.</p>
          <button class="btn btn-primario" id="segui">${ico('campana')}${gia ? 'Apri il viaggio' : 'Segui questo viaggio'}</button>
        </div>`;
    }
    mostra(`
      <h1>Ciao${acc.nome ? `, ${esc(acc.nome)}` : ''}</h1>
      <p class="muto">Cerca il tuo treno per seguirlo in tempo reale e non perdere la coincidenza.</p>
      <div data-tour="cerca">
        <form class="cerca" id="cerca" role="search">
          ${ico('cerca')}
          <input type="search" id="q" enterkeyhint="search" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Treno o codice biglietto" aria-label="Numero del treno o del biglietto" value="${ricerca ? esc(ricerca.q) : ''}">
          <button class="btn btn-primario" type="submit">Cerca</button>
        </form>
        <div class="suggerimenti"><span class="piccolo" style="align-self:center">Prova con:</span>${D.viaggio.treni.map((t) => `<button type="button" data-prova="${esc(t.numero)}">Treno ${esc(t.numero)}</button>`).join('')}</div>
      </div>
      ${risultato}
      ${salvati.length ? `<p class="etichetta-sezione">Il viaggio che segui</p>${salvati.map(cardViaggio).join('')}` : ''}`);
    const fai = (q) => {
      const trovato = cercaViaggio(q);
      ricerca = { q: q.trim(), trovato };
      if (document.activeElement) document.activeElement.blur();
      mostraCaricamento(600, 'Cerco il treno…').then(() => {});
      animaPagina = true;
      disegna(true);
    };
    $('cerca').addEventListener('submit', (e) => { e.preventDefault(); const q = $('q').value; if (q.trim()) fai(q); });
    schermo.querySelectorAll('[data-prova]').forEach((b) => b.addEventListener('click', () => fai(b.dataset.prova)));
    const s = $('segui');
    if (s) s.addEventListener('click', () => salvaViaggio(ricerca.trovato.tipo === 'biglietto' ? ricerca.trovato.codice : null));
    collegaCard();
  }

  // ---------- I miei viaggi ----------
  function paginaViaggi() {
    const l = leggiViaggi();
    mostra(`
      <h1>I miei viaggi</h1>
      <p class="muto">I viaggi che segui. Tocca un viaggio per vedere tutte le informazioni.</p>
      ${l.length
        ? `<div style="margin-top:16px">${l.map(cardViaggio).join('')}</div>
           <a class="btn btn-secondario" href="#home">${ico('cerca')}Aggiungi un viaggio</a>`
        : `<div class="vuoto"><div class="icona-vuoto">${ico('biglietto')}</div><p class="sottotitolo" style="margin:0 0 4px;color:var(--testo)">Nessun viaggio salvato</p><p class="muto">Cerca il tuo treno dalla Home e tocca "Segui questo viaggio".</p></div>
           <a class="btn btn-primario" href="#home">${ico('cerca')}Cerca un viaggio</a>`}`);
    collegaCard();
  }

  // ---------- Dettaglio del viaggio ----------
  function paginaDettaglio() {
    const viaggio = viaggioAperto();
    const v = stato.viaggio;
    const [t1, t2] = D.viaggio.treni;
    const m = v.margine_reale;
    const c = colore(m);
    const mia = stato.mia;
    const persa = Boolean(mia && ['rifiutata', 'nessuna_risposta'].includes(mia.stato));
    const frase = { verde: 'Ce la fai con calma', giallo: 'Cambio stretto', rosso: 'Rischi di perdere il treno' }[c];
    const iconaMargine = { verde: 'spunta', giallo: 'attenzione', rosso: 'attenzione' }[c];
    const prove = leggiProve();

    mostra(`
      <button class="indietro" data-torna>${ico('indietro')}I miei viaggi</button>
      <div class="card biglietto">
        <div class="testa-b"><span>Regionale · 2ª classe</span><span>${esc(dataBreve())}</span></div>
        <div class="stazioni">
          <div><span>Partenza</span><b>${esc(t1.da)}</b><span class="ora-b">${ora(t1.partenza)}</span></div>
          <div><span>Arrivo</span><b>${esc(t2.a)}</b><span class="ora-b">${ora(t2.arrivo)}</span></div>
        </div>
        <div class="codice">
          <div><span>${viaggio.codice ? 'Codice biglietto' : 'Numero dei treni'}</span><b>${esc(viaggio.codice || `${t1.numero} + ${t2.numero}`)}</b></div>
          <button id="copia-codice" aria-label="Copia">${ico('copia')}</button>
        </div>
        <div class="riga-b">${ico('calendario')}Validità<span class="val">oggi, ${esc(oggiTesto())}</span></div>
        <div class="riga-b">${ico('percorso')}Cambio<span class="val">${esc(D.viaggio.cambio)}, ${v.cambio_min} min</span></div>
      </div>
      ${bannerRete()}
      ${smsHtml()}
      <p class="etichetta-sezione">Adesso</p>
      <div class="margine ${c}" role="status" data-tour="margine">
        <span class="cerchio"></span>
        <div class="riga-alta"><span class="stato-margine">${ico(iconaMargine)}${frase}</span></div>
        <div class="numero">${m >= 0 ? m : 0}<small>min per cambiare</small></div>
        <p class="spiega">${m < 0 ? `Ti ${m === -1 ? 'manca 1 minuto' : `mancano ${-m} minuti`}. ` : ''}A ${esc(D.viaggio.cambio)}: ${v.cambio_min} minuti sulla carta, meno ${v.minuti_attraversamento} per andare dal binario ${esc(t1.binario_arrivo)} al ${esc(t2.binario_partenza)}${v.ritardo_min ? `, meno ${v.ritardo_min} di ritardo` : ''}.</p>
      </div>
      ${richiestaHtml(mia, c)}
      <p class="etichetta-sezione">Il percorso</p>
      <div class="card">
        <ul class="tratta">
          <li><span class="ora">${ora(t1.partenza)}</span><span class="linea"></span><span class="dove"><b>${esc(t1.da)}</b><span class="piccolo">${esc(t1.nome)}</span></span></li>
          <li><span class="ora">${v.ritardo_min ? `<s>${ora(t1.arrivo)}</s><span class="tardi">${piuMinuti(t1.arrivo, v.ritardo_min)}</span>` : ora(t1.arrivo)}</span><span class="linea"></span>
            <span class="dove"><b>${esc(t1.a)}</b><span class="piccolo">Arrivo al binario ${esc(t1.binario_arrivo)}</span>${v.ritardo_min ? `<span class="pillola rossa" style="margin-top:4px">+${v.ritardo_min} min</span>` : ''}</span></li>
          <li class="cambio"><span></span><span class="linea"></span><span class="dove">Cambio: binario ${esc(t1.binario_arrivo)} → binario ${esc(t2.binario_partenza)}</span></li>
          <li><span class="ora">${ora(t2.partenza)}</span><span class="linea"></span><span class="dove"><b>${esc(t2.da)}</b><span class="piccolo">${esc(t2.nome)}, binario ${esc(t2.binario_partenza)}</span></span></li>
          <li><span class="ora">${ora(t2.arrivo)}</span><span class="linea"></span><span class="dove"><b>${esc(t2.a)}</b></span></li>
        </ul>
        <p class="piccolo" style="margin:4px 0 0">${esc(t1.giorni)}. Orari: ${esc(D.fonte)}. I binari vengono dalla nostra ricerca.</p>
      </div>
      <p class="etichetta-sezione">Altre informazioni</p>
      <div data-tour="sezioni">
        ${sezione('Treni alternativi', 'treno', altRighe(), persa)}
        ${sezione('Prove di ritardo', 'documento', provaCorpo(prove), false, prove.length ? `<span class="pillola rossa">${prove.length}</span>` : '')}
        ${sezione('Validità del mio biglietto', 'calendario', validitaCorpo(viaggio), false)}
      </div>
      <button class="btn btn-distruttivo-tenue" id="rimuovi" style="margin-top:8px">${ico('cestino')}Rimuovi dai miei viaggi</button>`);

    schermo.querySelector('[data-torna]').addEventListener('click', () => vai('viaggi'));
    $('copia-codice').addEventListener('click', async () => {
      const t = viaggio.codice || `${t1.numero} ${t2.numero}`;
      try { await navigator.clipboard.writeText(t); toast('ok', 'Copiato', t); } catch (e) { window.prompt('Copia:', t); }
    });
    $('rimuovi').addEventListener('click', async () => {
      const si = await chiediConferma({ icona: 'cestino', titolo: 'Rimuovere il viaggio?', testo: 'Non riceverai più gli avvisi su questo viaggio. Puoi sempre cercarlo di nuovo dalla Home.', si: 'Rimuovi', classeSi: 'btn-distruttivo' });
      if (!si) return;
      salvaViaggi(leggiViaggi().filter((x) => x.id !== viaggio.id));
      toast('ok', 'Viaggio rimosso');
      vai('viaggi');
    });
    const bAvvisa = $('avvisa');
    if (bAvvisa) bAvvisa.addEventListener('click', apriConferma);
    const bAnnulla = $('annulla');
    if (bAnnulla) bAnnulla.addEventListener('click', async () => {
      bAnnulla.disabled = true;
      if (leggiCoda()) { scriviCoda(null); notifica('info', 'Richiesta annullata', 'Non la manderemo al capotreno.'); ultimaFirma = ''; disegna(); return; }
      try {
        await chiama('annulla', { vid });
        notifica('info', 'Richiesta annullata', 'Il capotreno vede che non ti serve più.');
      } catch (e) { toast('errore', 'Non riesco ad annullare', e.rete ? 'Senza rete non posso annullare: riprova tra poco.' : e.message); }
      aggiorna(true);
    });
    const bSms = $('apri-sms');
    if (bSms) bSms.addEventListener('click', apriSms);
    collegaProva();
    // Le sezioni aperte restano aperte quando la pagina si aggiorna da sola
    schermo.querySelectorAll('details[data-sez]').forEach((d) => d.addEventListener('toggle', () => { sezioniAperte[d.dataset.sez] = d.open; }));
  }

  const sezioniAperte = {};
  function sezione(titolo, icona, corpo, aperta, extra) {
    const open = sezioniAperte[titolo] !== undefined ? sezioniAperte[titolo] : aperta;
    return `<details class="card apri" data-sez="${esc(titolo)}" ${open ? 'open' : ''}><summary><span class="titolo-icona">${ico(icona)}${esc(titolo)} ${extra || ''}</span><span class="chevron">${ico('avanti')}</span></summary>
      <div class="corpo">${corpo}</div></details>`;
  }

  function validitaCorpo(viaggio) {
    const alt = D.alternative[0];
    return `${viaggio.codice ? `<p><b>Biglietto ${esc(viaggio.codice)}</b></p>` : ''}
      <ul class="elenco">
        <li>Biglietto regionale di corsa semplice, 2ª classe, da ${esc(D.viaggio.treni[0].da)} a ${esc(D.viaggio.treni[1].a)}, valido oggi.</li>
        <li>Se è di carta, convalidalo prima di salire: da quel momento hai 4 ore per arrivare a ${esc(D.viaggio.treni[1].a)}.</li>
        <li>Se perdi la coincidenza a ${esc(D.viaggio.cambio)}, il prossimo treno (${esc(alt.dettaglio.split(', ')[1] || alt.titolo)}) rientra di solito nelle 4 ore. Con il biglietto digitale chiedi conferma al capotreno.</li>
      </ul>
      <p class="piccolo" style="margin:0">Dati di esempio del prototipo. Tutte le regole su biglietti e rimborsi sono in <a href="#regole">Account, Regole dei biglietti</a>.</p>`;
  }

  function richiestaHtml(mia, c) {
    const coda = leggiCoda();
    const attivi = ['inviata', 'vista', 'stiamo_chiedendo', 'nessuna_risposta'];
    if (coda && !(mia && attivi.includes(mia.stato))) {
      return `<div class="card" data-tour="avvisa"><h2>La tua richiesta</h2>
        <div class="esito giallo">${ico('orologio')}<span>${coda.sms ? `Hai preparato un SMS (treno ${esc(coda.treno)} → ${esc(coda.coincidenza)}). Appena torna internet la richiesta entra anche nell'app, così ne segui lo stato.` : 'In coda: qui non c\'è rete. La mandiamo da sola al capotreno appena torna il segnale.'}</span></div>
        <p class="piccolo" style="margin:8px 0 12px">Preparata alle ${orario(coda.il)}. Tieni l'app aperta se puoi: si invia prima.</p>
        <button class="btn btn-distruttivo-tenue" id="annulla">Non mi serve più, annulla</button></div>`;
    }
    const finale = mia && ['confermata', 'rifiutata', 'non_serve_piu'].includes(mia.stato);
    if (!mia || (!finale && !attivi.includes(mia.stato))) {
      if (c === 'verde') {
        return `<div class="card tinta" data-tour="avvisa"><div class="esito blu" style="margin:0;padding:0;background:none">${ico('info')}<span>Tutto sotto controllo. Se il treno ritarda e il cambio diventa stretto, qui compare il bottone per avvisare il capotreno.</span></div></div>`;
      }
      return `<div data-tour="avvisa"><button class="btn btn-primario" id="avvisa">${ico('invia')}Avvisa il capotreno</button>
        <p class="piccolo" style="text-align:center;margin-top:-2px">Chiederà alla stazione se il treno per ${esc(D.viaggio.treni[1].a)} può aspettarti.</p></div>`;
    }
    const ordine = { inviata: 0, vista: 1, nessuna_risposta: 1, stiamo_chiedendo: 2, confermata: 3, rifiutata: 3, non_serve_piu: 3 };
    const n = ordine[mia.stato];
    const passi = [
      `Richiesta inviata al capotreno del treno delle ${ora(D.viaggio.treni[0].partenza)}`,
      'Il capotreno ha letto la tua richiesta',
      `Il capotreno sta chiedendo alla stazione di ${D.viaggio.cambio}`,
      'Risposta',
    ];
    const li = passi
      .map((t, i) => {
        const cls = i < n ? 'fatto' : i === n ? (finale ? 'fatto' : 'ora') : '';
        return `<li class="${cls}">${esc(t)}${i === 0 ? ` <span class="piccolo">alle ${orario(mia.creata_il)}</span>` : ''}</li>`;
      })
      .join('');
    const t2 = D.viaggio.treni[1];
    let esito = '';
    if (mia.stato === 'confermata') esito = `<div class="esito verde">${ico('spunta')}<span>Il treno delle ${ora(t2.partenza)} ti aspetta. Scendi e vai al binario ${esc(t2.binario_partenza)}.</span></div>`;
    if (mia.stato === 'rifiutata') esito = `<div class="esito rosso">${ico('x')}<span>Il treno delle ${ora(t2.partenza)} non può aspettare. Guarda i treni alternativi qui sotto.</span></div>`;
    if (mia.stato === 'non_serve_piu') esito = `<div class="esito verde">${ico('spunta')}<span>Il treno ha recuperato: arrivi in tempo, nessuna attesa necessaria.</span></div>`;
    if (mia.stato === 'nessuna_risposta') esito = `<div class="esito giallo">${ico('orologio')}<span>Nessuna risposta dopo ${stato.viaggio.minuti_timeout} minuti. Il capotreno può ancora rispondere; intanto guarda i treni alternativi qui sotto.</span></div>`;
    if (mia.stato === 'inviata') esito = '<p class="piccolo" style="margin:4px 0 0">In attesa di risposta. Puoi chiudere l\'app: ti avvisiamo noi.</p>';

    let html = `<div class="card" data-tour="avvisa"><h2>La tua richiesta</h2><ol class="passi">${li}</ol>${esito}`;
    if (!finale) html += '<button class="btn btn-distruttivo-tenue" id="annulla" style="margin-top:14px">Non mi serve più, annulla</button>';
    html += '</div>';
    return html;
  }

  function altRighe() {
    return `${D.alternative
      .map(
        (a) => `<div class="alternativa"><div><b>${esc(a.titolo)}</b><br><span class="muto">${esc(a.dettaglio)}</span>${a.nota ? `<br><span class="piccolo">${esc(a.nota)}</span>` : ''}</div>
        <div class="arrivo">${a.arrivo === '—' ? '' : esc(ora(a.arrivo))}</div></div>`
      )
      .join('')}${D.nota_alternative ? `<p class="piccolo" style="margin:8px 0 0">${esc(D.nota_alternative)}</p>` : ''}`;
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
  let provaInVolo = false;
  async function controllaProva() {
    if (provaInVolo || !stato || !stato.viaggio) return;
    const mia = stato.mia;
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
    let t = `Prova di ritardo (app Coincidenze, DE CIA)\nData: ${dataItaliana}\nTreno: ${p.treno}, arrivo a ${p.stazione}\nOrario previsto: ${p.orario_previsto}\nOrario reale previsto dall'app: ${p.orario_reale} (+${p.ritardo_min} min)`;
    if (p.coincidenza_persa) t += `\nCoincidenza persa a ${p.stazione}. Arrivo a ${p.destinazione}: previsto ${p.arrivo_previsto}, con il treno successivo ${p.arrivo_reale}`;
    t += `\nRegistrato il ${new Date(p.aggiornata_il || p.creata_il).toLocaleString('it-IT')}`;
    return t;
  }

  function provaCorpo(prove) {
    if (!prove.length) {
      return '<p class="muto" style="margin:0">Nessun ritardo finora. Se il tuo treno è in ritardo, qui salviamo da soli data, treno, orario previsto e orario reale: ti serve per un eventuale rimborso.</p>';
    }
    return `${prove.map((p, i) => `<div class="prova">
          <b>${esc(dataIt(p.data))}</b><br>
          Treno ${esc(p.treno)} a ${esc(p.stazione)}: previsto ${esc(p.orario_previsto)}, reale ${esc(p.orario_reale)} <span class="pillola rossa">+${esc(p.ritardo_min)} min</span>
          ${p.coincidenza_persa ? `<br>Coincidenza persa: a ${esc(p.destinazione)} alle ${esc(p.arrivo_reale)} invece che alle ${esc(p.arrivo_previsto)}` : ''}
          <div class="fila-bottoni" style="margin-top:10px"><button class="btn btn-secondario btn-piccolo" data-copia="${i}">Copia il testo</button>${navigator.share ? `<button class="btn btn-secondario btn-piccolo" data-condividi="${i}">Condividi</button>` : ''}</div>
        </div>`).join('')}
      <p class="piccolo" style="margin:8px 0 0">Salvata in automatico. Nel prototipo il ritardo è quello impostato dalla Regia: per un rimborso vero fa fede il dato di Trenitalia.</p>`;
  }

  function collegaProva() {
    const prove = leggiProve();
    schermo.querySelectorAll('[data-copia]').forEach((b) => b.addEventListener('click', async () => {
      const t = testoProva(prove[Number(b.dataset.copia)]);
      try { await navigator.clipboard.writeText(t); toast('ok', 'Testo copiato', 'Puoi incollarlo in una mail o in un messaggio.'); }
      catch (e) { window.prompt('Copia questo testo:', t); }
    }));
    schermo.querySelectorAll('[data-condividi]').forEach((b) => b.addEventListener('click', () => {
      navigator.share({ title: 'Prova di ritardo', text: testoProva(prove[Number(b.dataset.condividi)]) }).catch(() => {});
    }));
  }

  // Conferma prima di avvisare (il campo "nome" è stato tolto: basta un tocco)
  function apriConferma() {
    const t1 = D.viaggio.treni[0];
    const t2 = D.viaggio.treni[1];
    const { f, chiudi } = apriFoglio(`
        <div class="icona-foglio">${ico('invia')}</div>
        <h2>Avvisiamo il capotreno?</h2>
        <p class="muto">Diciamo al capotreno del treno delle ${ora(t1.partenza)} che devi cambiare a ${esc(D.viaggio.cambio)} per il treno delle ${ora(t2.partenza)} per ${esc(t2.a)}. Lui chiede alla stazione se il treno può aspettarti.</p>
        <button class="btn btn-conferma" id="conferma">${ico('spunta')}Sì, avvisa il capotreno</button>
        <button class="btn btn-terziario" id="chiudi">Non ora</button>`);
    f.querySelector('#chiudi').addEventListener('click', () => chiudi());
    f.querySelector('#conferma').addEventListener('click', async (e) => {
      e.currentTarget.disabled = true;
      try {
        await chiama('richiesta', { vid });
        notifica('ok', 'Messaggio inviato', `Il capotreno del treno delle ${ora(t1.partenza)} ha ricevuto la tua richiesta.`);
      } catch (err) {
        if (err.rete) {
          scriviCoda({ il: new Date().toISOString() });
          senzaRete = true;
          notifica('attenzione', 'Richiesta in coda', 'Qui non c\'è rete: la mandiamo appena torna il segnale.');
        } else toast('errore', 'Richiesta non inviata', err.message);
      }
      ultimaFirma = '';
      chiudi();
    });
  }

  // ---------- 3b. Capotreno ----------
  function paginaCapotreno() {
    const v = stato.viaggio;
    const rich = stato.richieste;
    const [t1, t2] = D.viaggio.treni;
    const oggi = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'][new Date().getDay()];
    const conta = (s) => rich.filter((r) => r.stato === s).length;

    let html = `<h1>Treno delle ${ora(t1.partenza)}</h1>
      <p class="muto">${esc(t1.da)} → ${esc(t1.a)} · ${v.ritardo_min ? `<span class="pillola rossa">+${v.ritardo_min} min all'arrivo</span>` : '<span class="pillola verde">In orario</span>'}</p>
      <div class="card" data-tour="richieste">
        <h2>Cambio a ${esc(D.viaggio.cambio)} per ${esc(t2.a)}, ${ora(t2.partenza)}</h2>
        <div class="conteggio"><span class="n">${rich.length}</span><span class="muto">${rich.length === 1 ? 'passeggero deve' : 'passeggeri devono'} cambiare</span></div>`;
    if (rich.length) {
      html += `<ul class="persone">${rich
        .map((r, i) => `<li><span class="chi"><span class="avatar">${ico('passeggero')}</span><span>${esc(r.nome || `Passeggero ${i + 1}`)}<br><span class="piccolo">alle ${orario(r.creata_il)}${dettaglioRichiesta(r)}</span></span></span>${pillolaStato(r.stato)}</li>`)
        .join('')}</ul>
        <p class="piccolo">Chiama il capostazione di ${esc(D.viaggio.cambio)} come fai oggi, poi segna qui la risposta: ${rich.length === 1 ? 'arriva subito al passeggero' : `arriva a tutti i ${rich.length} passeggeri insieme`}.</p>
        <div data-tour="risposte">
        <button class="btn btn-secondario" id="r-chiedo" ${conta('stiamo_chiedendo') === rich.length ? 'disabled' : ''}>${ico('orologio')}Sto chiedendo al capostazione</button>
        <button class="btn btn-conferma" id="r-si">${ico('spunta')}Confermata: il treno aspetta</button>
        <button class="btn btn-distruttivo" id="r-no">${ico('x')}Rifiutata: non può aspettare</button>
        <button class="btn btn-terziario" id="r-inutile">Non serve più: abbiamo recuperato</button>
        </div>`;
    } else {
      html += '<p class="muto" style="margin:0">Quando un passeggero preme "Avvisa il capotreno", lo vedi qui e ricevi una notifica.</p>';
    }
    html += '</div>';

    html += `<p class="etichetta-sezione">La mia agenda</p>
      <div class="card" data-tour="agenda"><ul class="agenda">${D.capotreno.turni
      .map((t) => `<li class="${t.giorno === oggi ? 'oggi' : ''}"><span class="giorno">${esc(t.giorno)}${t.giorno === oggi ? ' · oggi' : ''}</span>, ${esc(t.orario)}${t.treni.length ? `<div class="treni">${t.treni.map(esc).join(' · ')}</div>` : ''}</li>`)
      .join('')}</ul><p class="piccolo" style="margin:8px 0 0">Turni inventati per il prototipo. Nella prova il treno in servizio è sempre il ${ora(t1.partenza)}.</p></div>`;
    mostra(html);

    const messaggi = {
      stiamo_chiedendo: ['info', 'Risposta inviata', 'I passeggeri sanno che stai chiedendo alla stazione.'],
      confermata: ['ok', 'Conferma inviata', 'I passeggeri sanno che il treno li aspetta.'],
      rifiutata: ['info', 'Risposta inviata', 'I passeggeri vedono le alternative.'],
      non_serve_piu: ['ok', 'Risposta inviata', 'I passeggeri sanno che arrivano in tempo.'],
    };
    const rispondi = (s) => async (e) => {
      e.currentTarget.disabled = true;
      try {
        await chiama('rispondi', { stato: s });
        notifica(...messaggi[s]);
      } catch (err) { toast('errore', 'Risposta non inviata', err.rete ? 'Non c\'è rete: riprova tra poco.' : err.message); }
      aggiorna(true);
    };
    [['r-chiedo', 'stiamo_chiedendo'], ['r-si', 'confermata'], ['r-no', 'rifiutata'], ['r-inutile', 'non_serve_piu']].forEach(([id, s]) => {
      const b = $(id);
      if (b) b.addEventListener('click', rispondi(s));
    });
  }

  function dettaglioRichiesta(r) {
    const treni = r.treno || r.coincidenza ? ` · treno ${esc(r.treno || '?')} → ${esc(r.coincidenza || '?')}` : '';
    return `${r.fonte === 'sms' ? ' · via SMS' : ''}${treni}`;
  }
  function etichetta(s) {
    return { inviata: 'nuova', vista: 'letta', stiamo_chiedendo: 'stai chiedendo', nessuna_risposta: 'aspetta da molto' }[s] || s;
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
      : `<div class="vuoto"><div class="icona-vuoto">${ico('campana')}</div><p class="sottotitolo" style="margin:0 0 4px;color:var(--testo)">Nessuna notifica</p><p class="muto">Qui troverai ritardi, risposte del capotreno e conferme delle tue azioni.</p></div>`}`);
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

  // ---------- 5. Profilo ----------
  function paginaAccount() {
    const s = sessione();
    const acc = leggiJson('coinc_account', {}) || {};
    const ct = leggiJson('coinc_capotreno', {}) || {};
    const nome = s === 'viaggiatore' ? acc.nome || 'Passeggero' : 'Capotreno';
    const sotto = s === 'viaggiatore' ? acc.email || '' : `${ct.tipo === 'cid' ? 'CID' : 'Matricola'} ${ct.codice || ''}`;
    mostra(`
      <h1>Account</h1>
      <div class="card profilo-testa" style="margin-top:12px">
        <span class="avatar-grande">${s === 'viaggiatore' ? esc((nome[0] || 'P').toUpperCase()) : ico('tesserino')}</span>
        <div><p class="sottotitolo" style="margin:0">${esc(nome)}</p><p class="muto" style="margin:0">${esc(sotto)}</p></div>
      </div>
      <div class="card" style="padding-top:4px;padding-bottom:4px">
        <ul class="voci">
          <li><a class="voce" href="#regole">${ico('regole')}Regole dei biglietti e rimborsi<span class="freccia">${ico('avanti')}</span></a></li>
          <li><button id="lingua">${ico('lingua')}Lingua<span class="valore-voce" translate="no">${window.LINGUA.attuale === 'en' ? 'English' : 'Italiano'}</span><span class="freccia" style="margin-left:8px">${ico('avanti')}</span></button></li>
          <li><button id="rivedi-guida">${ico('aiuto')}Rivedi la guida<span class="freccia">${ico('avanti')}</span></button></li>
          <li><button id="installa">${ico('home')}Metti l'app sulla schermata Home<span class="freccia">${ico('avanti')}</span></button></li>
          <li><a class="voce" href="#regia">${ico('regia')}Area del gruppo DE CIA (regia)<span class="freccia">${ico('avanti')}</span></a></li>
        </ul>
      </div>
      <button class="btn btn-distruttivo" id="esci" style="margin-top:8px">${ico('esci')}Esci</button>
      <p class="piccolo" style="text-align:center">Prototipo DE CIA · dati di prova, nessun costo.</p>`);
    $('esci').addEventListener('click', esci);
    $('rivedi-guida').addEventListener('click', () => {
      scrivi(`coinc_guida_${s}`, '');
      scrivi('coinc_guida_dettaglio', '');
      vai(casa());
    });
    $('installa').addEventListener('click', istruzioniHome);
    $('lingua').addEventListener('click', sceltaLingua);
  }

  function sceltaLingua() {
    const L = window.LINGUA.attuale;
    const voce = (cod, nome) => `<li><button data-l="${cod}" translate="no">${nome}${L === cod ? `<span class="freccia" style="color:var(--blu)">${ico('spunta')}</span>` : ''}</button></li>`;
    const { f, chiudi } = apriFoglio(`<div class="icona-foglio">${ico('lingua')}</div><h2>Lingua</h2>
      <ul class="voci" style="margin-bottom:12px">${voce('it', 'Italiano')}${voce('en', 'English')}</ul>
      <button class="btn btn-terziario" data-chiudi>Annulla</button>`);
    f.querySelectorAll('[data-l]').forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.l === L) { chiudi(); return; }
      window.LINGUA.imposta(b.dataset.l);
    }));
    f.querySelector('[data-chiudi]').addEventListener('click', () => chiudi());
  }

  function istruzioniHome() {
    let testo;
    if (eStandalone()) testo = '<p class="muto">L\'app è già sulla schermata Home: la stai usando da lì.</p>';
    else if (eIOS()) testo = '<ol class="elenco"><li>Tocca il tasto <b>Condividi</b> (il quadrato con la freccia in su).</li><li>Scorri e tocca <b>Aggiungi alla schermata Home</b>.</li><li>Tocca <b>Aggiungi</b>.</li><li>Riapri l\'app dall\'icona: su iPhone le notifiche funzionano solo così.</li></ol>';
    else testo = '<ol class="elenco"><li>Tocca i tre puntini in alto a destra di Chrome.</li><li>Tocca <b>Aggiungi a schermata Home</b> (o <b>Installa app</b>).</li><li>Conferma.</li></ol>';
    const { f, chiudi } = apriFoglio(`<div class="icona-foglio">${ico('home')}</div><h2>Metti l'app sulla schermata Home</h2>${testo}<button class="btn btn-primario" data-ok>Ho capito</button>`);
    f.querySelector('[data-ok]').addEventListener('click', () => chiudi());
  }

  // ---------- Regia (solo per il gruppo) ----------
  function paginaRegia() {
    const v = stato.viaggio;
    const scelte = [0, 2, 4, 6, 8, 12];
    mostra(`
      <h1>Regia</h1>
      <p class="muto">Solo per i test. Quello che scegli qui lo vedono subito passeggeri e capotreno, e arriva una notifica ai passeggeri.</p>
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
        ${stato.richieste.map((r, i) => `<p class="piccolo" style="margin:0 0 4px">${esc(r.nome || `Passeggero ${i + 1}`)} · ${esc(etichetta(r.stato))}${dettaglioRichiesta(r)}</p>`).join('')}
        <button class="btn btn-distruttivo" id="azzera" style="margin-top:10px">${ico('cestino')}Ricomincia la prova da capo</button>
        <p class="piccolo">Cancella tutte le richieste e rimette il ritardo a 0.</p>
      </div>
      <div class="card">
        <h2>È arrivato un SMS?</h2>
        <p class="muto">Copia qui i dati del messaggio: la richiesta entra nella lista del capotreno insieme a quelle dell'app.</p>
        <div class="riga">
          <div class="campo"><label for="sms-r-treno">Treno su cui è</label><input type="text" id="sms-r-treno" inputmode="numeric" maxlength="6"></div>
          <div class="campo"><label for="sms-r-coinc">Treno da prendere</label><input type="text" id="sms-r-coinc" inputmode="numeric" maxlength="6"></div>
        </div>
        <div class="campo"><label for="sms-r-codice">Codice (le 6 lettere e cifre alla fine dell'SMS)</label>
          <input type="text" id="sms-r-codice" maxlength="6" autocapitalize="characters"></div>
        <div class="campo"><label for="sms-r-nome">Nome o numero di chi scrive (facoltativo)</label>
          <input type="text" id="sms-r-nome" maxlength="60"></div>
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
        const r = await chiama('sms-regia', { treno: val('sms-r-treno'), coincidenza: val('sms-r-coinc'), codice: val('sms-r-codice'), nome: val('sms-r-nome') });
        toast('ok', r.gia_presente ? 'Già presente' : 'Richiesta aggiunta', r.gia_presente ? 'Questa persona aveva già mandato la richiesta: nessun doppione.' : 'Il capotreno la vede nella lista.');
        ['sms-r-treno', 'sms-r-coinc', 'sms-r-codice', 'sms-r-nome'].forEach((id) => { $(id).value = ''; });
      } catch (err) { toast('errore', 'Non aggiunta', err.message); }
      b.disabled = false;
      if (document.activeElement) document.activeElement.blur();
      setTimeout(() => aggiorna(true), 1500);
    });
  }

  // ---------- Guida del primo utilizzo ----------
  const PASSI_GUIDA = {
    viaggiatore: [
      { sel: '[data-tour="cerca"]', titolo: 'Cerca il tuo treno', testo: 'Scrivi il numero del treno (lo trovi sul biglietto e sui tabelloni) o il codice del biglietto, poi tocca "Segui questo viaggio".' },
      { sel: '[data-tour="tab-viaggi"]', titolo: 'I miei viaggi', testo: 'Qui trovi i viaggi che segui. Toccane uno per vedere orari, margine per il cambio, treni alternativi e validità del biglietto.' },
      { sel: '[data-tour="campanella"]', titolo: 'Le notifiche', testo: 'Ritardi, risposte del capotreno e conferme restano qui, anche quelli che ti sei perso.' },
      { sel: '[data-tour="tab-account"]', titolo: 'Il tuo account', testo: 'Le regole dei biglietti e dei rimborsi, questa guida e l\'uscita.' },
    ],
    dettaglio: [
      { sel: '[data-tour="margine"]', titolo: 'Il tuo margine per cambiare', testo: 'Quanti minuti hai davvero per prendere la coincidenza a Monselice. Verde: tranquillo. Giallo: stretto. Rosso: rischi di perderla.' },
      { sel: '[data-tour="avvisa"]', titolo: 'Avvisa il capotreno', testo: 'Se il treno ritarda, qui compare il bottone: con un tocco il capotreno sa che devi cambiare e chiede alla stazione di aspettarti.' },
      { sel: '[data-tour="sezioni"]', titolo: 'Tutto sul tuo viaggio', testo: 'Treni alternativi, prove di ritardo per il rimborso e validità del tuo biglietto.' },
    ],
    capotreno: [
      { sel: '[data-tour="richieste"]', titolo: 'Chi deve cambiare', testo: 'Qui vedi quanti passeggeri del tuo treno rischiano la coincidenza a Monselice. Ti arriva anche una notifica.' },
      { sel: '[data-tour="risposte"]', titolo: 'Rispondi con un tocco', testo: 'Dopo aver sentito il capostazione segni la risposta: verde se il treno aspetta, rosso se non può. Arriva a tutti i passeggeri insieme.' },
      { sel: '[data-tour="agenda"]', titolo: 'La tua agenda', testo: 'I tuoi turni della settimana, con il giorno di oggi in evidenza.' },
      { sel: '[data-tour="campanella"]', titolo: 'Le notifiche', testo: 'Nuove richieste e ritardi restano qui, in alto a destra, anche quelli che ti sei perso.' },
    ],
  };

  // Quale guida mostrare in questa pagina (null = nessuna)
  function guidaDellaPagina() {
    const s = sessione();
    if (s === 'viaggiatore' && paginaCorrente === 'home') return 'viaggiatore';
    if (s === 'viaggiatore' && paginaCorrente === 'viaggio') return 'dettaglio';
    if (s === 'capotreno' && paginaCorrente === 'capotreno') return 'capotreno';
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
      if (el && !p.sel.includes('tab-') && !p.sel.includes('campanella')) {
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
      return `<div class="esito verde" style="margin:0 0 14px">${ico('spunta')}<span>Notifiche attive su questo telefono. <a href="#" id="prova-notifica">Mandami una prova</a></span></div>`;
    }
    if (!pushSupportato()) {
      if (eIOS() && !eStandalone()) return box('Su iPhone prima metti l\'app sulla schermata Home: tasto <b>Condividi</b>, poi <b>Aggiungi alla schermata Home</b>. Poi riaprila dall\'icona.');
      return '<p class="piccolo">Questo browser non può ricevere notifiche ad app chiusa.</p>';
    }
    if (Notification.permission === 'denied') return box('Le notifiche sono bloccate per questo sito. Si riattivano dalle impostazioni del browser.');
    return box('Ti avvisiamo dei ritardi e delle risposte del capotreno anche quando il telefono è in tasca.', `<button class="btn btn-primario" id="attiva-notifiche">${ico('campana')}Attiva le notifiche</button>`);
  }

  function collegaNotifiche(ruolo) {
    const b = $('attiva-notifiche');
    if (b) b.addEventListener('click', async () => {
      b.disabled = true;
      try {
        const ok = await iscrivi(ruolo, true);
        if (ok) toast('ok', 'Notifiche attivate', 'Ti abbiamo mandato una notifica di prova.');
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

  // ---------- Avvio ----------
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/app/sw.js', { scope: '/app/' }).catch(() => {});
  }
  $('treno-caricamento').innerHTML = CORSA;
  $('marchio').innerHTML = ico('percorso');
  $('logo').addEventListener('click', (e) => { e.preventDefault(); vai(casa()); });
  window.addEventListener('scroll', () => $('barra').classList.toggle('ombra', window.scrollY > 4), { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) aggiorna(true); });
  window.addEventListener('online', () => aggiorna(true));
  window.addEventListener('offline', () => { senzaRete = true; ultimaFirma = ''; disegna(); });

  stato = statoDiRiserva();
  if (!stato.salvato_il) stato = null;
  paginaCorrente = rottaValida(location.hash.slice(1));
  history.replaceState(null, '', `#${paginaCorrente}`);
  const servonoDati = ['viaggio', 'capotreno', 'regia'].includes(paginaCorrente);
  const inizio = Date.now();
  $('scritta-caricamento').textContent = servonoDati ? testoCaricamento(paginaCorrente) : 'Un attimo…';
  disegna(true);
  aggiorna(true).finally(() => {
    if (!stato) { stato = statoDiRiserva(); disegna(true); }
    setTimeout(nascondiCaricamento, Math.max(0, 700 - (Date.now() - inizio)));
  });
  setInterval(() => { if (!document.hidden) aggiorna(false); }, OGNI_MS);
})();
