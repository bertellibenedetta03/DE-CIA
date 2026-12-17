// DE CIA · Lingua dell'app (italiano, inglese, francese, tedesco, spagnolo)
//
// L'app è scritta in italiano. Con un'altra lingua, questo file traduce da solo
// ogni testo che compare sullo schermo, usando il dizionario della lingua
// (app/testi-en.js, testi-fr.js, testi-de.js, testi-es.js):
// - TESTI: frase italiana esatta → frase tradotta
// - MODELLI: frasi con un numero o un nome dentro (orari, minuti, nomi…)
// index.html carica solo il dizionario della lingua scelta.
// Gli elementi con translate="no" non vengono tradotti.
(function () {
  'use strict';

  const CHIAVE = 'coinc_lingua';
  let salvata = null;
  try { salvata = localStorage.getItem(CHIAVE); } catch (e) { /* niente */ }
  const LINGUE = ['it', 'en', 'fr', 'de', 'es'];
  const telefono = (navigator.language || 'it').slice(0, 2).toLowerCase();
  const lingua = window.__LINGUA || (LINGUE.includes(salvata) ? salvata : LINGUE.includes(telefono) ? telefono : 'en');
  document.documentElement.lang = lingua;

  const EN = window.TESTI || {};
  const MODELLI = window.MODELLI || [];

  // Nomi propri e testi che restano uguali
  const ST = "(?:Bevilacqua|Monselice|Ferrara|Rovigo|Mantova|Legnago|Montagnana|Saletto|Ospedaletto Euganeo|Este|Padova|Mira Mirano|Venezia Mestre|Venezia Santa Lucia|Venezia|Bologna|Bologna Centrale|Battaglia Terme|Abano Terme|Sant'Elena-Este|Stanghella|Mantova Frassine|Gazzo di Bigarello|Castel d'Ario|Bonferraro|Nogara|Sanguinetto|Cerea|Boschi Sant'Anna|Busa di Vigonza|Vigonza-Pianiga|Dolo|Terme Euganee-Abano-Montegrotto|San Pietro in Casale)";
  const STAZIONI = new RegExp(`^${ST}(?: \\d{1,2}\\.\\d{2})?(?: (?:·|→) ${ST}(?: \\d{1,2}\\.\\d{2})?)*$`);
  const UGUALI = /^(Coincidenze|DE CIA|Bevilacqua|Monselice|Ferrara|Rovigo|Mantova|Venezia Mestre|Bologna|Account|Home|CID|SMS|Italiano|English|Français|Deutsch|Español|OK|[\d\s.:,+→·–\-—…()/%€]+|[A-Z0-9]{4,14}|[+\-]?\d+ min|[^\s@]+@[^\s@]+)$/;

  // Tutti i nomi delle stazioni negli orari (app/orari-tratta.js): restano uguali
  const NOMI_ST = new Set((window.ORARI && window.ORARI.nomi) || []);

  function traduciTesto(t) {
    if (Object.prototype.hasOwnProperty.call(EN, t)) return EN[t];
    for (const [re, sost] of MODELLI) {
      const m = t.match(re);
      if (m) return typeof sost === 'function' ? sost(...m.slice(1)) : sost.replace(/\$(\d)/g, (_, n) => { const x = traduciTesto(m[n]); return x === null ? m[n] : x; });
    }
    return null;
  }

  const mancanti = new Set();
  const prodotti = new Set(); // frasi già tradotte: non vanno ritradotte
  window.__testiMancanti = mancanti; // per i controlli: frasi senza traduzione

  function nodoTesto(n) {
    const v = n.nodeValue;
    if (!v || !/[A-Za-zÀ-ú]/.test(v)) return;
    const m = v.match(/^(\s*)([\s\S]*?)(\s*)$/);
    const nudo = m[2];
    if (UGUALI.test(nudo) || STAZIONI.test(nudo) || NOMI_ST.has(nudo) || (/^[A-Z]$/.test(nudo) && !Object.prototype.hasOwnProperty.call(EN, nudo)) || prodotti.has(nudo)) return;
    const tr = traduciTesto(nudo);
    if (tr === null) { mancanti.add(nudo); return; }
    prodotti.add(tr);
    if (tr !== nudo) n.nodeValue = m[1] + tr + m[3];
  }

  function escluso(el) {
    return el && el.closest && el.closest('[translate="no"], script, style');
  }

  function attributi(el) {
    for (const a of ['placeholder', 'aria-label', 'title']) {
      const v = el.getAttribute && el.getAttribute(a);
      if (!v || UGUALI.test(v) || prodotti.has(v)) continue;
      const tr = traduciTesto(v);
      if (tr === null) { mancanti.add(v); continue; }
      prodotti.add(tr);
      if (tr !== v) el.setAttribute(a, tr);
    }
  }

  function traduci(radice) {
    if (radice.nodeType === 3) {
      if (!escluso(radice.parentElement)) nodoTesto(radice);
      return;
    }
    if (radice.nodeType !== 1 || escluso(radice)) return;
    attributi(radice);
    const w = document.createTreeWalker(radice, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: (n) => (n.nodeType === 1 && n.matches('[translate="no"], script, style') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    let n = w.nextNode();
    while (n) {
      if (n.nodeType === 3) nodoTesto(n);
      else attributi(n);
      n = w.nextNode();
    }
  }

  window.LINGUA = {
    attuale: lingua,
    locale: { it: 'it-IT', en: 'en-GB', fr: 'fr-FR', de: 'de-DE', es: 'es-ES' }[lingua],
    nomi: { it: 'Italiano', en: 'English', fr: 'Français', de: 'Deutsch', es: 'Español' },
    imposta(l) {
      try { localStorage.setItem(CHIAVE, l); } catch (e) { /* niente */ }
      location.reload();
    },
    t: (s) => (lingua !== 'it' ? (traduciTesto(s) ?? s) : s),
  };

  if (lingua === 'it') return;

  document.title = 'Coincidenze';
  const avvia = () => {
    traduci(document.body);
    new MutationObserver((cambi) => {
      for (const c of cambi) {
        if (c.type === 'characterData') traduci(c.target);
        else if (c.type === 'attributes') { if (!escluso(c.target)) attributi(c.target); }
        else c.addedNodes.forEach(traduci);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'aria-label', 'title'] });
  };
  if (document.body) avvia();
  else document.addEventListener('DOMContentLoaded', avvia);
})();
