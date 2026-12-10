// DE CIA · Dati del viaggio di prova
//
// Questo file si può modificare senza toccare il resto dell'app.
//
// ORARI VERI. Fonte: orario ufficiale Trenitalia pubblicato sul National Access
// Point italiano (CCISS), convertito in formato GTFS da github.com/deryclem/trenitalia-gtfs
// (licenza CC BY 4.0), versione del 20 novembre 2026, valida fino all'11 dicembre 2027.
// Controllato anche su orario-treni.it (stazione di Bevilacqua).
//
// Attenzione: dal 13 dicembre 2026 cambia l'orario invernale. Il treno per Bologna
// parte da Monselice alle 7.29 invece che alle 7.30, quindi il cambio passa da 9 a 8 minuti.
// L'app sceglie da sola gli orari giusti in base alla data.
//
// Ancora DA VERIFICARE (non sono nei dati ufficiali): i binari, la carrozza consigliata,
// i minuti per attraversare la stazione.

(function () {
  const oggi = new Date();
  const nuovoOrario = oggi >= new Date('2026-12-13T00:00:00+01:00');

  window.DATI = {
    fonte: 'Orario ufficiale Trenitalia (dati aperti GTFS), aggiornato al 20/11/2026',
    viaggio: {
      titolo: 'Bevilacqua → Monselice → Ferrara',
      treni: [
        {
          nome: 'Regionale 16955 Mantova → Venezia Mestre',
          numero: '16955',
          da: 'Bevilacqua',
          partenza: '06:44',
          a: 'Monselice',
          arrivo: '07:21',
          fermate: 'Montagnana 6.50 · Saletto 7.01 · Ospedaletto Euganeo 7.07 · Este 7.13',
          giorni: 'Dal lunedì al sabato',
          binario_arrivo: '6', // DA VERIFICARE: dalla nostra ricerca, non è nei dati ufficiali
        },
        {
          nome: 'Regionale Veloce 3963 Venezia → Bologna',
          numero: '3963',
          da: 'Monselice',
          partenza: nuovoOrario ? '07:29' : '07:30',
          binario_partenza: '1', // DA VERIFICARE: dalla nostra ricerca
          a: 'Ferrara',
          arrivo: '08:16',
          fermate: 'Rovigo 7.58',
          giorni: 'Tutti i giorni',
        },
      ],
      cambio: 'Monselice',
      cambio_min: nuovoOrario ? 8 : 9,
    },

    // Il disegno del treno e la carrozza giusta per scendere vicino alle scale.
    // DA VERIFICARE a Monselice (settimana 2, Stefano): quante carrozze ha il treno,
    // se il numero sopra le porte parte da 1 in testa, dove sono le scale del sottopasso.
    treno: {
      carrozze: 4, // DA VERIFICARE
      carrozza_giusta: 1, // DA VERIFICARE: 1 = la prima in testa
      uscita: 'scale del sottopasso',
      verificato: false, // mettere true quando i dati sono stati controllati sul posto
    },

    // Cosa fare se la coincidenza salta (orari veri, stessa fonte).
    alternative: [
      {
        titolo: 'Prossimo treno diretto',
        dettaglio: `Regionale Veloce 3965 per Bologna, parte da Monselice alle ${nuovoOrario ? '8.29' : '8.27'}`,
        arrivo: '09:03',
        nota: '47 minuti dopo il previsto.',
      },
      {
        titolo: 'Con cambio a Rovigo',
        dettaglio: 'Regionale 17017 da Monselice alle 8.09, a Rovigo alle 8.33; poi il Regionale Veloce 3965 alle 8.48',
        arrivo: '09:03',
        nota: 'Stessa ora di arrivo: utile solo se vuoi muoverti subito.',
      },
    ],
    nota_alternative: 'Nei dati Trenitalia non ci sono bus da Monselice a Ferrara. Un bus di un\'altra azienda è ancora da cercare.',

    // SMS quando non c'è internet. Il numero di telefono NON va scritto qui:
    // si mette su Vercel nella variabile SMS_NUMERO (vedi app/GUIDA_APP.md, parte E).
    // Il viaggiatore scrive solo i due numeri di treno; il resto del testo è già pronto.
    sms: {
      treno_proposto: '16955',
      coincidenza_proposta: '3963',
      testo: (treno, coincidenza, codice) =>
        `DE CIA coincidenza. Sono sul treno ${treno} e devo prendere la coincidenza con il treno ${coincidenza}. Potete chiedere al capotreno di avvisare la stazione? Codice ${codice}`,
      // Lo stesso SMS per chi usa l'app in inglese (il capotreno vedrà "Traduci")
      testo_en: (treno, coincidenza, codice) =>
        `DE CIA connection. I'm on train ${treno} and I need to catch the connection with train ${coincidenza}. Can you ask the conductor to alert the station? Code ${codice}`,
    },

    // Il biglietto e il rimborso. Regole lette sul sito Trenitalia il 5/12/2026:
    // vanno ricontrollate prima di mostrarle a utenti veri.
    biglietto: {
      controllato_il: '5 dicembre 2026',
      validita: [
        'Biglietto regionale di carta: va convalidato in stazione prima di salire (si può fare fino alle 23.59 del giorno scritto sul biglietto). Da quel momento hai 4 ore per finire il viaggio, salvo regole diverse di alcune Regioni.',
        'Se le 4 ore scadono mentre sei in viaggio, puoi arrivare alla tua destinazione senza fermarti a metà strada.',
        'Biglietto regionale comprato sull\'app o sul sito Trenitalia: non va convalidato. Si attiva da solo alla partenza del treno scelto e vale per quel treno o quei treni; se il treno ritarda puoi comunque arrivare a destinazione.',
        'Se perdi la coincidenza a Monselice: con il biglietto di carta il treno successivo per Ferrara rientra di solito nelle 4 ore. Con il biglietto digitale, che vale per i treni scelti, chiedi conferma al capotreno prima di salire.',
      ],
      rimborso: [
        'Treni regionali, ritardo tra la partenza e la destinazione scritte sul biglietto: 25% del prezzo con un ritardo da 60 a 119 minuti (solo per biglietti da almeno 16 €), 50% con un ritardo di 120 minuti o più (biglietti da almeno 8 €).',
        'Si chiede entro 1 anno dal ritardo, con il modulo sul sito Trenitalia o per posta, allegando il biglietto. Con il biglietto digitale regionale, quando spetta, arriva da solo sulla carta usata per pagare.',
        'Guarda il prezzo scritto sul tuo biglietto: sotto gli 8 € di solito non spetta nulla. La prova del ritardo resta utile per un reclamo e per gli abbonati, che hanno regole decise dalla Regione.',
      ],
      avvertenza: 'Regole riassunte da noi dal sito Trenitalia: vanno sempre confermate su trenitalia.com o in biglietteria prima di chiedere un rimborso.',
      link: 'https://www.trenitalia.com/it/informazioni/indennizzo-per-ritardodeltreno.html',
    },

    // Agenda inventata del capotreno di prova (settimana 2: Benedetta la riscrive).
    capotreno: {
      nome: 'Capotreno di prova',
      turni: [
        { giorno: 'Lunedì', orario: '05:20 – 12:50', treni: ['16955 Mantova 5.37 → Venezia Mestre', 'Ritorno verso Mantova (inventato)'] },
        { giorno: 'Martedì', orario: '05:20 – 12:50', treni: ['16955 Mantova 5.37 → Venezia Mestre', 'Ritorno verso Mantova (inventato)'] },
        { giorno: 'Mercoledì', orario: 'Riposo', treni: [] },
        { giorno: 'Giovedì', orario: '13:40 – 21:10', treni: ['Turno pomeridiano (inventato)'] },
        { giorno: 'Venerdì', orario: '05:20 – 12:50', treni: ['16955 Mantova 5.37 → Venezia Mestre', 'Ritorno verso Mantova (inventato)'] },
        { giorno: 'Sabato', orario: '05:20 – 12:50', treni: ['16955 Mantova 5.37 → Venezia Mestre'] },
        { giorno: 'Domenica', orario: 'Riposo (il 16955 non circola)', treni: [] },
      ],
    },
  };
})();
