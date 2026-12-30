// DE CIA · Dati del viaggio di prova
//
// Questo file si può modificare senza toccare il resto dell'app.
//
// ORARI VERI. Fonte: orario ufficiale Trenitalia pubblicato sul National Access
// Point italiano (CCISS), convertito in formato GTFS da github.com/deryclem/trenitalia-gtfs
// (licenza CC BY 4.0), versione del 14 dicembre 2026, valida dal 13 dicembre 2026 al 12 giugno 2027.
// Ricontrollati treno per treno il 17/12/2026 (16955, 3963, 3965, 17017, 3960, 17076).
// Le fermate dei due treni (percorsi) l'app le prende direttamente da app/orari-tratta.js.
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
    // Accesso con Google. Il "Client ID" non è segreto: si crea nella Google Cloud Console
    // (docs/GUIDA_APP.md, punto H25). Finché è vuoto il bottone Google non compare.
    // Il bottone compare solo su questi indirizzi, gli unici registrati da Google.
    google: { client_id: '66892368842-6n13ah27u9hk5afjprqgftoev4m4nrgi.apps.googleusercontent.com', siti: ['https://decia-theta.vercel.app'] },
    fonte: 'Orario ufficiale Trenitalia (dati aperti GTFS), aggiornato al 14/12/2026',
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
          giorni: 'Dal lunedì al sabato', // non circola nei festivi (es. 25 e 26 dicembre): lo dice l'orario ufficiale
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
          fermate: 'Rovigo 7.41',
          capolinea: 'Bologna Centrale',
          giorni: 'Tutti i giorni',
        },
      ],
      cambio: 'Monselice',
      // I binari vengono dalla nostra ricerca, non da dati ufficiali: finché sono incerti
      // l'app non li mostra al passeggero. Mettere true quando sono confermati.
      cambio_min: nuovoOrario ? 8 : 9,
    },

    // Prezzi dei biglietti regionali (corsa semplice, adulto, 2ª classe), in euro.
    // Trenitalia non offre un servizio gratuito che dia i prezzi: sono calcolati dalle tabelle ufficiali
    // per fasce di km. Per i viaggi tra due regioni conta la distanza totale, divisa tra le due tariffe.
    // - Veneto: Tariffa 39/21, valida dal 1/1/2026 (trenitalia.com, Tariffa_39_21_Veneto.pdf)
    // - Emilia-Romagna: Tariffa 39/6, versione del 1/2/2026 (trenitaliatper.it)
    // I km non sono quelli del prontuario ufficiale, che non è pubblico online: per questo sono STIME.
    // Il passeggero può correggere il prezzo. Da ricontrollare ogni gennaio.
    tariffe: {
      valide_fino: '2026-12-31',
      tratte: [
        { tra: ['Bevilacqua', 'Ferrara'], km: 82, prezzo: 8.5 }, // fascia 81-90 km: 8,50 in tutte e due le tabelle
        { tra: ['Monselice', 'Ferrara'], km: 53, prezzo: 6.55 }, // fascia 51-60 km: 6,60 Veneto, 6,30 Emilia-Romagna
        { tra: ['Bevilacqua', 'Monselice'], km: 29, prezzo: 4.05 }, // fascia 21-30 km, solo Veneto
      ],
    },
    // Quando spetta l'indennizzo per ritardo (trenitalia.com, letto il 30/12/2026). Sotto i 4 € non viene pagato.
    indennizzo: {
      regionali: [{ minuti: 120, quota: 0.5, prezzo_minimo: 8 }, { minuti: 60, quota: 0.25, prezzo_minimo: 16 }],
      nazionali: [{ minuti: 120, quota: 0.5, prezzo_minimo: 0 }, { minuti: 60, quota: 0.25, prezzo_minimo: 0 }],
      importo_minimo: 4,
    },

    biglietto_viaggio: {
      classe: '2ª classe',
      tipo: 'Regionale, corsa semplice',
      ore_validita: 4, // biglietto di carta: 4 ore dalla convalida
    },

    // Tutte le fermate dei due treni del viaggio (orari veri, stessa fonte GTFS).
    // Servono quando il passeggero tocca il treno per vedere dove si trova.
    // Se il viaggio di prova non è in corsa adesso, l'app mostra la posizione alle ore_prova.
    ore_prova: '07:04',
    percorsi: {
      16955: [
        ['Mantova', '05:37'], ['Mantova Frassine', '05:44'], ['Gazzo di Bigarello', '05:51'], ["Castel d'Ario", '05:59'],
        ['Bonferraro', '06:05'], ['Nogara', '06:14'], ['Sanguinetto', '06:22'], ['Cerea', '06:27'], ['Legnago', '06:34'],
        ['Boschi Sant\'Anna', '06:40'], ['Bevilacqua', '06:44'], ['Montagnana', '06:50'], ['Saletto', '07:01'],
        ['Ospedaletto Euganeo', '07:07'], ['Este', '07:13'], ['Monselice', '07:21'], ['Padova', '07:49'],
        ['Busa di Vigonza', '07:58'], ['Vigonza-Pianiga', '08:03'], ['Dolo', '08:08'], ['Mira Mirano', '08:14'], ['Venezia Mestre', '08:22'],
      ],
      3963: [
        ['Venezia Santa Lucia', '06:40'], ['Venezia Mestre', '06:53'], ['Padova', '07:09'], ['Terme Euganee-Abano-Montegrotto', '07:19'],
        ['Monselice', nuovoOrario ? '07:29' : '07:30'], ['Rovigo', '07:58'], ['Ferrara', '08:16'], ['San Pietro in Casale', '08:31'], ['Bologna Centrale', '08:55'],
      ],
    },

    // Dove comprare un biglietto nuovo, se quello vecchio non vale più.
    biglietterie: {
      stazione: 'Biglietteria della stazione di Monselice, aperta tutti i giorni dalle 5.45 alle 12.45 e dalle 13.20 alle 20.20 (orari indicativi dal sito RFI, da confermare).',
      // Per il foglio "In biglietteria": orari ben leggibili (indicativi, dal sito RFI, da confermare)
      nome: 'Biglietteria di Monselice',
      indirizzo: 'Via Trento e Trieste 60, Monselice',
      giorni: 'Tutti i giorni',
      fasce: [['Mattina', '5.45', '12.45'], ['Pomeriggio', '13.20', '20.20']],
      online: 'https://www.trenitalia.com/',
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
        partenza: nuovoOrario ? '08:29' : '08:27',
        treni: 'Regionale Veloce 3965',
        cambio: null, // diretto
        nota: '47 minuti dopo il previsto.',
      },
      {
        titolo: 'Con cambio a Rovigo',
        dettaglio: 'Regionale 17017 da Monselice alle 8.09, a Rovigo alle 8.33; poi il Regionale Veloce 3965 alle 8.48',
        arrivo: '09:03',
        partenza: '08:09',
        treni: 'Regionale 17017 + Regionale Veloce 3965',
        cambio: 'Rovigo', // arrivo 8.33, ripartenza 8.48
        nota: 'Stesso orario di arrivo: utile solo per partire subito.',
      },
    ],
    binari_certi: false,

    // Binari di partenza e di arrivo mostrati nel riepilogo del viaggio.
    // ATTENZIONE: i dati ufficiali (GTFS) NON contengono i binari. Questi sono valori
    // INDICATIVI, DA VERIFICARE sui monitor delle stazioni: dipendono dalla direzione del treno.
    // Ogni regola guarda la fermata prima (da) o dopo (verso) il treno; "tocca" = prima o dopo.
    // Vale la prima regola che corrisponde; l'ultima senza condizioni è quella di riserva.
    binari: {
      bevilacqua: [
        { verso: ['Montagnana'], binario: '1' },          // verso Monselice
        { da: ["Boschi Sant'Anna"], binario: '1' },
        { binario: '2' },                                  // verso Legnago e Mantova
      ],
      monselice: [
        { tocca: ['Este'], binario: '6' },                 // linea per Este e Mantova
        { verso: ['Rovigo', "Sant'Elena-Este"], binario: '1' }, // verso Rovigo, Ferrara, Bologna
        { da: ['Padova', 'Terme Euganee-Abano-Montegrotto', 'Battaglia Terme'], binario: '1' },
        { binario: '2' },                                  // verso Padova
      ],
      ferrara: [
        { verso: ['San Pietro in Casale', 'Bologna Centrale'], binario: '3' }, // verso Bologna
        { da: ['Rovigo', 'Padova', 'Pontelagoscuro'], binario: '3' },
        { binario: '2' },                                  // verso Rovigo e Padova
      ],
    },

    // Nome dell'app, in alto nella Home (scelto da Stefano il 29/12/2026).
    nome_app: 'fiuu',

    // Le stazioni della tratta: foto, posizione sulla mappa, tabellone arrivi e partenze.
    // Posizione: coordinate della stazione nei dati ufficiali Trenitalia (GTFS), controllate
    // sulla mappa (per Monselice coincidono con le coordinate GPS della foto su Wikimedia).
    // Foto: libere da Wikimedia Commons, con autore e licenza (vanno sempre citati).
    // Per ora sono caricate direttamente da Wikimedia; per averle anche senza rete si possono
    // salvare in app/stazioni/ e scrivere qui il percorso (es. '/app/stazioni/bevilacqua.jpg').
    // Per aggiungere una stazione: nuova voce qui + il suo codice in scripts/aggiorna_orari.py.
    stazioni: {
      bevilacqua: {
        nome: 'Bevilacqua',
        luogo: 'Bevilacqua (VR), Veneto',
        lat: 45.230119, lon: 11.398646,
        ruolo: 'Stazione di partenza',
        foto: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/42/Stazione_di_Bevilaqua%2C_binari.JPG/1280px-Stazione_di_Bevilaqua%2C_binari.JPG',
        foto_web: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/42/Stazione_di_Bevilaqua%2C_binari.JPG/960px-Stazione_di_Bevilaqua%2C_binari.JPG',
        foto_crediti: 'Foto: Threecharlie, CC BY-SA 4.0, Wikimedia Commons',
        foto_link: 'https://commons.wikimedia.org/wiki/File:Stazione_di_Bevilaqua,_binari.JPG',
        // Servizi: [icona, nome, 'si' | 'no' | 'forse', [righe]]. Una riga è un testo oppure [giorni, orario].
        // Fonti (28/12/2026): scheda RFI; sala d'attesa da Wikipedia (dato vecchio, DA VERIFICARE sul posto).
        servizi: [
          ['biglietto', 'Biglietteria', 'no', ['Non segnalata: conviene comprare il biglietto prima di arrivare.']],
          ['tazza', 'Bar', 'no', ['Non segnalato']],
          ['bagno', 'Bagni', 'no', ['Non segnalati']],
          ['casa', 'Sala d\'attesa', 'forse', ['Da verificare sul posto']],
          ['accesso', 'Accesso senza gradini', 'si', ['Solo al binario 1. Nessun ascensore.']],
        ],
        fonte_servizi: 'Fonte: scheda della stazione sul sito RFI, letta il 28/12/2026.',
      },
      monselice: {
        nome: 'Monselice',
        luogo: 'Via Trento e Trieste, Monselice (PD), Veneto',
        lat: 45.24607, lon: 11.747893,
        ruolo: 'Stazione di cambio',
        foto: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f8/Stazione_di_Monselice_01.jpg/1280px-Stazione_di_Monselice_01.jpg',
        foto_web: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f8/Stazione_di_Monselice_01.jpg/960px-Stazione_di_Monselice_01.jpg',
        foto_crediti: 'Foto: Threecharlie, CC BY-SA 4.0, Wikimedia Commons',
        foto_link: 'https://commons.wikimedia.org/wiki/File:Stazione_di_Monselice_01.jpg',
        // Fonti (28/12/2026): scheda RFI; orari del bar da Restaurant Guru (ottobre 2026), DA VERIFICARE sul posto.
        servizi: [
          ['biglietto', 'Biglietteria', 'si', [['Tutti i giorni', '5.45 – 12.45'], ['', '13.20 – 20.20']]],
          ['tazza', 'Bar', 'si', [['Lunedì – venerdì', '6.00 – 19.00'], ['Sabato', '7.00 – 14.00'], ['Domenica', '8.00 – 14.00']]],
          ['bagno', 'Bagni', 'si', ['Orario non pubblicato']],
          ['casa', 'Sala d\'attesa', 'si', ['Orario non pubblicato']],
          ['documento', 'Edicola e tabacchi', 'si', ['Orario non pubblicato']],
          ['acqua', 'Distributori di snack e bevande', 'si', []],
          ['accesso', 'Accesso senza gradini', 'si', ['Solo al binario 1. Nessun ascensore.']],
        ],
        fonte_servizi: 'Fonti: sito RFI, letto il 28/12/2026; orari del bar da Restaurant Guru. Orari indicativi, da confermare in stazione.',
      },
      ferrara: {
        nome: 'Ferrara',
        luogo: 'Piazzale della Stazione, Ferrara (FE), Emilia-Romagna',
        lat: 44.842872, lon: 11.604148,
        ruolo: 'Stazione di arrivo',
        foto: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/42/Stazione_di_Ferrara_-_panoramio.jpg/1280px-Stazione_di_Ferrara_-_panoramio.jpg',
        foto_web: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/42/Stazione_di_Ferrara_-_panoramio.jpg/960px-Stazione_di_Ferrara_-_panoramio.jpg',
        foto_crediti: 'Foto: Francesco Boggia, CC BY 3.0, Wikimedia Commons',
        foto_link: 'https://commons.wikimedia.org/wiki/File:Stazione_di_Ferrara_-_panoramio.jpg',
        // Fonti (28/12/2026): scheda RFI; biglietteria da oraridiapertura24.it, DA VERIFICARE sul posto.
        servizi: [
          ['biglietto', 'Biglietteria', 'si', [['Tutti i giorni', '6.40 – 21.00']]],
          ['tazza', 'Bar', 'si', ['Orario non pubblicato']],
          ['bagno', 'Bagni', 'si', ['Orario non pubblicato']],
          ['casa', 'Sala d\'attesa', 'si', ['Orario non pubblicato']],
          ['documento', 'Edicola', 'si', ['Orario non pubblicato']],
          ['acqua', 'Distributori di snack e bevande', 'si', []],
          ['accesso', 'Ascensori', 'si', [['Tutti i giorni', '5.00 – 0.00']]],
          ['percorso', 'Autobus, bici e auto', 'si', ['Fermata dell\'autobus, parcheggio bici, bike sharing e parcheggio auto']],
        ],
        fonte_servizi: 'Fonti: sito RFI, letto il 28/12/2026; orari della biglietteria da oraridiapertura24.it. Orari indicativi, da confermare in stazione. Il primo e l\'ultimo treno sono quelli Trenitalia: mancano i regionali Trenitalia Tper.',
      },
    },

    nota_alternative: 'Nei dati Trenitalia non risultano autobus da Monselice a Ferrara.',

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
      testo_fr: (treno, coincidenza, codice) =>
        `DE CIA correspondance. Je suis dans le train ${treno} et je dois prendre la correspondance avec le train ${coincidenza}. Pouvez-vous demander au chef de bord de prévenir la gare ? Code ${codice}`,
      testo_de: (treno, coincidenza, codice) =>
        `DE CIA Anschluss. Ich bin im Zug ${treno} und muss den Anschluss an den Zug ${coincidenza} erreichen. Können Sie den Zugbegleiter bitten, den Bahnhof zu informieren? Code ${codice}`,
      testo_es: (treno, coincidenza, codice) =>
        `DE CIA enlace. Estoy en el tren ${treno} y tengo que coger el enlace con el tren ${coincidenza}. ¿Pueden pedir al revisor que avise a la estación? Código ${codice}`,
    },

    // Il biglietto e il rimborso. Regole lette sul sito Trenitalia il 5/12/2026:
    // vanno ricontrollate prima di mostrarle a utenti veri.
    biglietto: {
      controllato_il: '30 dicembre 2026',
      validita: [
        'Biglietto regionale di carta: va convalidato in stazione prima di salire (si può fare fino alle 23.59 del giorno scritto sul biglietto). Da quel momento il viaggio va concluso entro 4 ore, salvo regole diverse di alcune Regioni.',
        'Se le 4 ore scadono durante il viaggio, è possibile arrivare a destinazione senza interruzioni.',
        'Biglietto regionale comprato sull\'app o sul sito Trenitalia: non va convalidato. Si attiva da solo alla partenza del treno scelto e vale per quel treno o quei treni; in caso di ritardo il viaggio può comunque proseguire fino a destinazione.',
        'Se si perde la coincidenza a Monselice: con il biglietto di carta il treno successivo per Ferrara rientra di solito nelle 4 ore. Con il biglietto digitale, che vale per i treni scelti, occorre chiedere conferma al capotreno prima di salire.',
      ],
      rimborso: [
        'Treni regionali, ritardo tra la partenza e la destinazione scritte sul biglietto: 25% del prezzo con un ritardo da 60 a 119 minuti (solo per biglietti da almeno 16 €), 50% con un ritardo di 120 minuti o più (biglietti da almeno 8 €). Gli importi sotto i 4 € non vengono pagati.',
        'Conta tutto il viaggio scritto su un solo biglietto, coincidenze comprese. Con due biglietti separati ogni viaggio vale per conto suo.',
        'Si chiede entro 1 anno dal ritardo, con il modulo sul sito Trenitalia o per posta, allegando il biglietto. Con il biglietto digitale regionale, quando spetta, arriva da solo sulla carta usata per pagare.',
        'Fa fede il prezzo riportato sul biglietto: sotto gli 8 € di norma non spetta alcun indennizzo. La prova del ritardo resta utile per un reclamo e per gli abbonati, soggetti a regole regionali.',
      ],
      avvertenza: 'Sintesi delle regole pubblicate sul sito Trenitalia: vanno sempre confermate su trenitalia.com o in biglietteria prima di chiedere un rimborso.',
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
