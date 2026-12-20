// DE CIA · Ricerca dei treni sulla tratta e tabellone di una stazione
//
// Usa gli orari veri di app/orari-tratta.js (generati da scripts/aggiorna_orari.py).
// Non dipende dal resto dell'app: per allargare l'app ad altre tratte basta
// rigenerare gli orari con più stazioni e aggiungerle in dati.js (stazioni).
//
// window.TRATTA.cerca(da, a, data, minuti, opzioni) → soluzioni di viaggio (diretti o con 1 cambio)
// window.TRATTA.tabellone(stazione, data, 'partenze' | 'arrivi') → treni della giornata
(function () {
  'use strict';

  const O = window.ORARI;
  if (!O) { window.TRATTA = null; return; }

  // Categorie dei treni (nomi completi)
  const CATEGORIE = {
    REG: 'Regionale', RV: 'Regionale Veloce', IC: 'Intercity', ICN: 'Intercity Notte', FR: 'Frecciarossa',
    FA: 'Frecciargento', FB: 'Frecciabianca', EC: 'Eurocity', EN: 'Euronight', MET: 'Metropolitano', SFM: 'SFM', EXP: 'Espresso',
  };
  // Tipi di mezzo per il filtro della ricerca (come nel caso studio, con i nomi italiani)
  const TIPI = {
    lunga: { nome: 'Treni a lunga percorrenza', breve: 'Lunga percorrenza', sigle: ['FR', 'FA', 'FB', 'IC', 'ICN', 'EC', 'EN', 'EXP'] },
    reg: { nome: 'Treni regionali', breve: 'Regionali', sigle: ['REG', 'RV'] },
    sub: { nome: 'Treni suburbani', breve: 'Suburbani', sigle: ['MET', 'SFM'] },
    tpl: { nome: 'Trasporto pubblico locale', breve: 'Trasporto locale', sigle: ['BUS'] },
  };
  // Treni per cui basta il biglietto regionale
  const REGIONALI = ['REG', 'RV', 'MET', 'SFM'];

  const ymd = (d) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const nomeId = (nome) => O.nomi.indexOf(nome);

  // Il servizio (giorni di circolazione) è attivo in questa data?
  const cacheGiorno = {};
  function treniDelGiorno(data) {
    const k = ymd(data);
    if (cacheGiorno[k]) return cacheGiorno[k];
    const dow = (data.getDay() + 6) % 7; // 0 = lunedì
    const attivi = O.servizi.map(([giorni, dal, al, piu, meno]) => {
      if (meno && meno.includes(k)) return false;
      if (piu && piu.includes(k)) return true;
      return giorni[dow] === '1' && dal <= k && k <= al;
    });
    cacheGiorno[k] = O.corse.filter((c) => attivi[c.s]);
    return cacheGiorno[k];
  }
  const inOrario = (data) => { const k = ymd(data); return k >= O.dal && k <= O.al; };

  // Un tratto: un treno preso dalla fermata i alla fermata j
  function tratto(c, i, j) {
    return {
      numero: c.n,
      categoria: c.c,
      nome_categoria: CATEGORIE[c.c] || c.c,
      regionale: REGIONALI.includes(c.c),
      da: O.nomi[c.f[i][0]],
      a: O.nomi[c.f[j][0]],
      partenza: c.f[i][2],
      arrivo: c.f[j][1],
      origine: O.nomi[c.f[0][0]],
      capolinea: O.nomi[c.f[c.f.length - 1][0]],
      // tutte le fermate del treno, con quelle del tratto segnate
      fermate: c.f.map(([s, ar, pa], k) => ({ nome: O.nomi[s], arrivo: ar, partenza: pa, mia: k >= i && k <= j, salita: k === i, discesa: k === j })),
      intermedie: j - i - 1,
    };
  }

  function soluzione(tratti) {
    const cambi = [];
    for (let k = 1; k < tratti.length; k += 1) cambi.push({ stazione: tratti[k].da, minuti: tratti[k].partenza - tratti[k - 1].arrivo });
    const p = tratti[0].partenza;
    const a = tratti[tratti.length - 1].arrivo;
    return { tratti, cambi, partenza: p, arrivo: a, durata: a - p, id: tratti.map((t) => `${t.numero}@${t.partenza}`).join('+') };
  }

  // Tutte le soluzioni della giornata da una stazione all'altra (diretti e con un cambio)
  // categorie: elenco delle sigle ammesse (es. ['REG', 'RV']); se manca, tutti i treni
  function tutteLeSoluzioni(da, a, data, { cambioMin = 5, soloRegionali = false, categorie = null } = {}) {
    const iDa = nomeId(da);
    const iA = nomeId(a);
    if (iDa < 0 || iA < 0 || iDa === iA) return [];
    const treni = treniDelGiorno(data).filter((c) => (!soloRegionali || REGIONALI.includes(c.c)) && (!categorie || categorie.includes(c.c)));
    const pos = (c, s) => c.f.findIndex((f) => f[0] === s);
    const sol = [];
    // per ogni stazione, i treni che vi fermano (per cercare i cambi)
    const perStazione = {};
    treni.forEach((c) => c.f.forEach((f, k) => { (perStazione[f[0]] = perStazione[f[0]] || []).push([c, k]); }));
    treni.forEach((c) => {
      const i = pos(c, iDa);
      if (i < 0 || i === c.f.length - 1) return;
      const j = pos(c, iA);
      if (j > i) { sol.push(soluzione([tratto(c, i, j)])); return; }
      // un cambio: scendo a una fermata successiva e prendo un altro treno che va ad "a"
      let migliore = null;
      for (let k = i + 1; k < c.f.length; k += 1) {
        const x = c.f[k][0];
        const arrivoX = c.f[k][1];
        (perStazione[x] || []).forEach(([c2, p]) => {
          if (c2 === c) return;
          const q = pos(c2, iA);
          if (q <= p) return;
          if (c2.f[p][2] < arrivoX + cambioMin) return;
          const s = soluzione([tratto(c, i, k), tratto(c2, p, q)]);
          if (!migliore || s.arrivo < migliore.arrivo || (s.arrivo === migliore.arrivo && s.cambi[0].minuti > migliore.cambi[0].minuti)) migliore = s;
        });
      }
      if (migliore) sol.push(migliore);
    });
    // Tieni solo le soluzioni utili: via quelle che partono prima e arrivano dopo un'altra
    const utili = sol.filter((s) => !sol.some((t) => t !== s
      && t.partenza >= s.partenza && t.arrivo <= s.arrivo
      && (t.partenza > s.partenza || t.arrivo < s.arrivo || t.cambi.length < s.cambi.length)));
    const viste = new Set();
    return utili
      .sort((x, y) => x.partenza - y.partenza || x.arrivo - y.arrivo)
      .filter((s) => { const k = `${s.partenza}-${s.arrivo}`; if (viste.has(k)) return false; viste.add(k); return true; });
  }

  // Le soluzioni intorno all'ora scelta: "parto dopo le…" oppure "arrivo entro le…"
  function cerca(da, a, data, minuti, opzioni = {}) {
    const tutte = tutteLeSoluzioni(da, a, data, opzioni);
    const quante = opzioni.quante || 5;
    if (opzioni.arrivo) {
      const prima = tutte.filter((s) => s.arrivo <= minuti);
      return { soluzioni: prima.slice(-quante), altrePrima: prima.length > quante, altreDopo: prima.length < tutte.length, tutte: tutte.length };
    }
    const dopo = tutte.filter((s) => s.partenza >= minuti);
    return { soluzioni: dopo.slice(0, quante), altrePrima: dopo.length < tutte.length, altreDopo: dopo.length > quante, tutte: tutte.length };
  }

  // Tabellone della stazione: partenze (con destinazione) o arrivi (con provenienza)
  function tabellone(stazione, data, tipo) {
    const s = nomeId(stazione);
    if (s < 0) return [];
    const righe = [];
    treniDelGiorno(data).forEach((c) => {
      const k = c.f.findIndex((f) => f[0] === s);
      if (k < 0) return;
      const ultima = k === c.f.length - 1;
      const prima = k === 0;
      if (tipo === 'partenze' && ultima) return;
      if (tipo === 'arrivi' && prima) return;
      righe.push({
        ora: tipo === 'partenze' ? c.f[k][2] : c.f[k][1],
        numero: c.n,
        categoria: c.c,
        nome_categoria: CATEGORIE[c.c] || c.c,
        verso: O.nomi[c.f[c.f.length - 1][0]],
        da: O.nomi[c.f[0][0]],
        tratto: tratto(c, tipo === 'partenze' ? k : 0, tipo === 'partenze' ? c.f.length - 1 : k),
      });
    });
    return righe.sort((x, y) => x.ora - y.ora || x.numero.localeCompare(y.numero));
  }

  // Ricerca per numero: i treni del giorno il cui numero inizia con le cifre scritte.
  // Per ognuno, il tratto tra le stazioni della tratta (o da/fino alla sola stazione toccata).
  function treniPerNumero(cifre, data, stazioni) {
    const ids = stazioni.map(nomeId);
    const visti = new Set();
    const out = [];
    treniDelGiorno(data).forEach((c) => {
      if (!c.n.startsWith(cifre) || visti.has(c.n)) return;
      const pos = c.f.map((f, k) => (ids.includes(f[0]) ? k : -1)).filter((k) => k >= 0);
      if (!pos.length) return;
      let i = pos[0];
      let j = pos[pos.length - 1];
      if (i === j) { if (i < c.f.length - 1) j = c.f.length - 1; else i = 0; }
      visti.add(c.n);
      out.push(soluzione([tratto(c, i, j)]));
    });
    return out.sort((x, y) => x.tratti[0].numero.length - y.tratti[0].numero.length || x.partenza - y.partenza);
  }

  window.TRATTA = { TIPI, cerca, giornata: tutteLeSoluzioni, treniPerNumero, tabellone, inOrario, treniDelGiorno, CATEGORIE, REGIONALI, fonte: O.fonte, dal: O.dal, al: O.al, coord: O.coord };
})();
