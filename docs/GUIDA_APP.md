# Guida: accendere e provare l'app Coincidenze

L'app sta all'indirizzo del sito con **/app/** alla fine (per esempio `https://il-vostro-sito.vercel.app/app/`).
Il sito e il modulo contatti restano come sono.

Servono alcune cose fatte una volta sola da Stefano: le tabelle su Supabase (parte A), le chiavi per le notifiche su Vercel (parte B) e il numero che riceve gli SMS (parte E). Senza le parti B ed E l'app funziona lo stesso, solo senza notifiche e senza SMS.

## Parte A. Le tabelle su Supabase (5 minuti)

1. Apri **supabase.com** e accedi.
2. Clicca sul progetto **DE-CIA**.
3. Nel menu a sinistra clicca **SQL Editor**.
4. In alto clicca **+** (oppure **New query**): si apre un foglio vuoto.
5. In un'altra scheda apri questo indirizzo: https://github.com/bertellibenedetta03/DE-CIA/blob/main/supabase/migrations/005_app.sql
6. Su quella pagina, in alto a destra del testo, clicca l'icona **Copy raw file** (due quadratini sovrapposti).
7. Torna su Supabase e incolla nel foglio vuoto (tasto destro → **Incolla**).
8. Clicca il bottone verde **Run** in basso a destra.
9. Deve comparire **Success. No rows returned**. Se compare un avviso con un bottone **Run this query**, cliccalo: è normale.
10. Controllo: nel menu a sinistra clicca **Table Editor**. Devi vedere tre tabelle nuove: **app_viaggio**, **app_richieste**, **app_push**.
11. Ora il secondo file (SMS e prova del ritardo). Nel menu a sinistra clicca di nuovo **SQL Editor**, poi in alto **+** (oppure **New query**).
12. In un'altra scheda apri: https://github.com/bertellibenedetta03/DE-CIA/blob/main/supabase/migrations/006_sms_prove.sql
13. Clicca l'icona **Copy raw file**, torna su Supabase, incolla nel foglio vuoto e clicca **Run**.
14. Deve comparire **Success. No rows returned**. Controllo: in **Table Editor** c'è anche la tabella **app_prove_ritardo**.

15. Ultimo file (passeggeri con assistenza e lingua del messaggio): **SQL Editor**, in alto **+**, poi apri https://github.com/bertellibenedetta03/DE-CIA/blob/main/supabase/migrations/007_assistenza.sql , clicca **Copy raw file**, incolla e clicca **Run**. Deve comparire **Success. No rows returned**.

16. Avvisi del viaggio sul banner del telefono: **SQL Editor**, in alto **+**, poi apri https://github.com/bertellibenedetta03/DE-CIA/blob/main/supabase/migrations/008_promemoria.sql , clicca **Copy raw file**, incolla e clicca **Run**. Deve comparire **Success** (può mostrare una riga con un numero: va bene). Vedi la parte H3.

I file vanno eseguiti in ordine: 005, poi 006, poi 007, poi 008. Se il 007 manca l'app funziona lo stesso, ma la lingua del messaggio non viene salvata.

Si può rifare più volte: non cancella niente.

## Parte B. Le chiavi per le notifiche (10 minuti)

1. Apri l'indirizzo del sito con **/app/chiavi.html** alla fine.
2. Clicca **Crea le chiavi**. Compaiono due righe lunghe di lettere e numeri. Lascia aperta questa pagina.
3. In un'altra scheda apri **vercel.com** e clicca sul progetto del sito.
4. In alto clicca **Settings**, poi a sinistra **Environment Variables**.
5. Se vedi un pulsante **Add Environment Variable** (o **Add New**), cliccalo. Poi, nella casella **Key** scrivi esattamente: `VAPID_PUBLIC_KEY`
6. Torna alla pagina delle chiavi, clicca **Copia** sotto la riga 1, torna su Vercel e incolla nella casella **Value**.
7. Lascia spuntati tutti gli ambienti (**Production**, **Preview**, **Development**) e clicca **Save**.
8. Ripeti con la seconda chiave: nella casella **Key** scrivi `VAPID_PRIVATE_KEY`, poi clicca **Copia** sotto la riga 2 e incolla in **Value**, poi **Save**.
9. In alto clicca **Deployments**. Sulla prima riga clicca i tre puntini **⋯** a destra, poi **Redeploy**, poi di nuovo **Redeploy**.
10. Aspetta un paio di minuti che la riga diventi **Ready**.
11. Chiudi la pagina delle chiavi. La chiave privata non va mai incollata in chat o in un'email.

## Parte C. Provare l'app con due telefoni

Serve un telefono che fa il viaggiatore e uno che fa il capotreno, più un computer per la Regia.

1. **Viaggiatore.** Sul telefono apri l'indirizzo del sito con **/app/** alla fine e scegli **Viaggiatore**.
2. Mettila sulla schermata Home:
    - **iPhone (Safari):** tasto **Condividi** (quadrato con la freccia in su) → **Aggiungi alla schermata Home** → **Aggiungi**. Poi chiudi Safari e apri l'app dall'icona **Coincidenze**. Serve iOS 16.4 o più recente.
    - **Android (Chrome):** tre puntini in alto a destra → **Aggiungi a schermata Home** (o **Installa app**).
3. Nell'app scorri in basso e premi **Attiva le notifiche**, poi **Consenti**. Arriva subito una notifica di prova.
4. **Capotreno.** Sul secondo telefono fai gli stessi passi 1-3, ma scegli **Capotreno**.
5. **Regia.** Sul computer apri l'indirizzo del sito con **/app/#regia** alla fine.
6. Nella Regia premi **6 min**. Al viaggiatore arriva la notifica "Il 6.44 ha 6 minuti di ritardo previsto a Monselice" e il semaforo diventa rosso.
7. Sul telefono del viaggiatore premi **Avvisa il capotreno**, scrivi il nome se vuoi, poi **Sì, avvisa il capotreno**.
8. Al capotreno arriva la notifica. Apre l'app: vede "1 persona deve cambiare". Il viaggiatore vede "Il capotreno ha letto la tua richiesta".
9. Il capotreno preme **Sto chiedendo al capostazione**, poi **Confermata** oppure **Rifiutata**. Al viaggiatore arriva la notifica; se è rifiutata vede subito le alternative.
10. Prova anche il caso "nessuna risposta": invia una richiesta e lascia il capotreno fermo per 3 minuti. Al viaggiatore compare l'avviso e le alternative.
11. Alla fine, nella Regia, premi **Ricomincia la prova da capo**.

## Parte D. Provare la carrozza giusta e l'app senza rete

**La carrozza giusta**
1. Apri l'app come **Viaggiatore** e scorri fino a **Dove stare sul treno**.
2. In alto c'è scritto da quale carrozza conviene scendere a Monselice, vicino alle scale.
3. Tocca la casella **Scegli la carrozza…** e scegli la carrozza dove sei (sul treno vero, il numero è scritto sopra le porte).
4. L'app ti dice, per esempio, "Spostati di 2 carrozze verso la testa del treno". Se sei già in quella giusta, il riquadro diventa verde.

**Senza rete**
1. Apri l'app almeno una volta **con** la rete, dall'icona sulla schermata Home. Così il telefono si salva orari, carrozza e alternative.
2. Metti il telefono in **modalità aereo** (iPhone: scorri dall'angolo in alto a destra e tocca l'aereo; Android: scorri dall'alto e tocca **Modalità aereo**).
3. Chiudi l'app e riaprila dall'icona. Deve aprirsi lo stesso, con la scritta gialla **Senza rete** in alto.
4. Controlla che si vedano orari, carrozza e (se la Regia aveva messo un ritardo) il semaforo.
5. Premi **Avvisa il capotreno**, poi **Sì, avvisa il capotreno**. Compare **In coda: qui non c'è rete**.
6. Togli la modalità aereo e tieni l'app aperta. Entro pochi secondi la richiesta parte da sola e diventa **Richiesta inviata**. Sul telefono del capotreno compare la persona.

Se riapri l'app più tardi, la richiesta in coda parte appena l'app trova la rete. Con l'app chiusa invece resta in attesa fino alla prossima apertura.

## Parte E. Il numero che riceve gli SMS (5 minuti)

Quando il viaggiatore non ha internet, l'app gli prepara un SMS. L'SMS arriva a un telefono del gruppo. Il numero si scrive su Vercel, non nel codice (così non finisce pubblico su GitHub e si cambia senza toccare niente).

1. Scegliete chi tiene il telefono che riceve gli SMS durante le prove (per esempio Stefano).
2. Apri **vercel.com** e clicca sul progetto **decia**.
3. In alto clicca **Settings**, poi a sinistra **Environment Variables**.
4. Clicca **Add Environment Variable** (o **Add New**).
5. Nella casella **Key** scrivi esattamente: `SMS_NUMERO`
6. Nella casella **Value** scrivi il numero con il prefisso, senza spazi. Esempio: `+393331234567`
7. Lascia spuntati **Production**, **Preview**, **Development** e clicca **Save**.
8. In alto clicca **Deployments**. Sulla prima riga clicca i tre puntini **⋯**, poi **Redeploy**, poi di nuovo **Redeploy**.
9. Aspetta che la riga diventi **Ready**. Controllo: apri **/app/#regia**; nel riquadro **È arrivato un SMS?** in fondo c'è scritto il numero.

Costo: 0 € per voi. Il viaggiatore paga l'SMS come un messaggio normale (spesso è compreso nella sua offerta).

## Parte F. Provare SMS, alternative, biglietto e prova del ritardo

**SMS senza internet**
1. Apri l'app come **Viaggiatore** con la rete, poi metti il telefono in **modalità aereo**.
2. Compare il riquadro **Niente internet? Manda un SMS**. Tocca **Prepara l'SMS**.
3. Controlla i due numeri (già scritti: 16955 e 3963) e tocca **Apri Messaggi**. Si apre l'app Messaggi con il testo pronto. In modalità aereo l'SMS non parte: per la prova vera togli solo i **dati mobili** (non la modalità aereo).
4. Tocca **Invia** nell'app Messaggi.
5. Chi ha il telefono del gruppo apre **/app/#regia**, va nel riquadro **È arrivato un SMS?**, copia i due numeri di treno e il **codice** (le 6 lettere e cifre alla fine dell'SMS), poi clicca **Aggiungi la richiesta**.
6. Sul telefono del capotreno compare la richiesta con la scritta **via SMS**, insieme a quelle dell'app.
7. Quando al viaggiatore torna internet, la sua richiesta entra da sola anche nell'app. Grazie al codice non si crea un doppione, e il viaggiatore vede lo stato della risposta.

**Alternative**
1. Nella schermata del viaggiatore tocca **Altri treni per arrivare a Ferrara**, poi **Apri**.
2. Si vedono il treno previsto e i treni dopo. Se il capotreno dice di no, le alternative compaiono da sole in alto.

**Biglietto e prova del ritardo**
1. Tocca **Il tuo biglietto e il rimborso**: ci sono le regole sulla durata del biglietto e sui rimborsi, prese dal sito Trenitalia il 5/12/2026 (da ricontrollare).
2. Dalla Regia metti un ritardo, per esempio **12 min**.
3. Sul telefono del viaggiatore, entro qualche secondo, il riquadro **Prova del ritardo** mostra data, treno, orario previsto e orario reale. È salvato da solo su Supabase (tabella **app_prove_ritardo**) e anche sul telefono.
4. Tocca **Copia il testo** (per incollarlo in un'email o nel modulo di rimborso) oppure **Condividi**. Va bene anche uno screenshot.

## Cosa cambiare a mano

- **Orari, carrozze (quante sono, quale è quella giusta), alternative, turni del capotreno:** file `app/dati.js`. Gli orari dei treni e le alternative sono veri (orario ufficiale Trenitalia, dati aperti). Le righe con `DA VERIFICARE` (binari, carrozza) e i turni del capotreno sono ancora ipotesi.
- **Dal 13 dicembre 2026** cambia l'orario: il treno per Bologna parte da Monselice alle 7.29 e il cambio scende a 8 minuti. L'app lo fa da sola.
- **Minuti per andare dal binario 6 al binario 1** (oggi 4, ipotesi) e **minuti prima dell'avviso "nessuna risposta"** (oggi 3): si cambiano dalla Regia, senza toccare il codice.

## Se qualcosa non va

| Cosa vedi | Cosa vuol dire | Cosa fare |
| --- | --- | --- |
| "Connessione non riuscita: A2 …" | Mancano le tabelle | Rifai la parte A |
| "Connessione non riuscita: A3 …" | Manca il secondo file SQL | Rifai i passi 11-14 della parte A |
| Nel foglio SMS: "Il numero … non è ancora stato impostato" | Manca `SMS_NUMERO` su Vercel | Rifai la parte E |
| "Connessione non riuscita: A1 …" | Mancano le chiavi Supabase su Vercel | Controlla che ci siano ancora `SUPABASE_URL` e `SUPABASE_SECRET_KEY` |
| Nella Regia: "Notifiche: non ancora configurate" | Mancano le chiavi VAPID | Rifai la parte B, compreso il **Redeploy** |
| Su iPhone non c'è il bottone "Attiva le notifiche" | L'app è aperta da Safari, non dall'icona | Rifai il passo 2 della parte C |
| Le notifiche non arrivano più | Il telefono le ha bloccate | Impostazioni del telefono → Notifiche → Coincidenze → attiva |

## Limiti del prototipo (voluti)

- Un solo viaggio, dati scritti a mano, ritardi decisi dalla Regia.
- Gli SMS non entrano da soli: una persona del gruppo li copia nella Regia. Farli entrare in automatico richiederebbe un servizio SMS a pagamento.
- La prova del ritardo usa il ritardo della Regia: è un promemoria per il viaggiatore, non un documento ufficiale. Per il rimborso fa fede Trenitalia.
- Le regole del biglietto e dei rimborsi sono un nostro riassunto: vanno confermate su trenitalia.com.
- Nessun accesso con password: chiunque abbia il link può scegliere qualsiasi ruolo, anche la Regia. Va bene per i test, non per un uso pubblico.
- Costo: 0 €. Le notifiche delle app installate dal sito sono gratuite.

## Parte G. Il nuovo aspetto dell'app (dicembre 2026)

- **Prima pagina**: si sceglie se si è Passeggero o Capotreno. La Regia è il link "Area del gruppo DE CIA" in fondo.
- **Accesso di prova**: il passeggero crea un account (nome, email, password di almeno 8 caratteri); il capotreno entra con la matricola (da 5 a 8 cifre) o con il CID (da 6 a 12 lettere o cifre). Nel prototipo niente viene controllato da un server: i dati restano sul telefono e non costano nulla. I formati di matricola e CID sono da verificare con un capotreno vero.
- **Passeggero, barra in basso**: Home (cerca il viaggio con il numero del treno, 16955 o 3963, oppure con un codice di biglietto di 8-14 lettere o cifre), I miei viaggi (le card dei viaggi salvati; toccandone una si apre il dettaglio con margine, avviso al capotreno, percorso, treni alternativi, prove di ritardo e validità del biglietto), Account (con le regole dei biglietti e dei rimborsi).
- **Capotreno, barra in basso**: Il mio treno (scrive il numero del treno su cui è, nel prototipo 16955, e vede fermate, ritardo e agenda), A bordo (le richieste dei passeggeri in tempo reale; chi ha bisogno di assistenza ha l'icona viola, sta in cima ed è contato a parte; i messaggi in un'altra lingua hanno il bottone "Traduci"), Profilo (numeri utili, impostazioni, aiuto, Esci).
- **Notifiche**: la campanella in alto a destra raccoglie tutti gli avvisi (ritardi, risposte del capotreno, messaggi inviati). Il numero rosso indica quelli non letti.
- **Guida al primo utilizzo**: compare da sola la prima volta (in Home e la prima volta che si apre un viaggio). Si rivede da Account, "Rivedi la guida".
- **Per ricominciare da zero su un telefono** (per esempio prima di un test con un utente): Account, poi "Elimina account" (cancella tutto da quel telefono). "Esci" invece tiene i viaggi salvati.
- **Punto di domanda in alto a sinistra**: apre "Serve aiuto?" con Come funziona l'app (rifà la guida della pagina), Domande frequenti, Contattaci.
- **Account / Profilo**: Impostazioni (Lingua, Aspetto chiaro/scuro/automatico, Accessibilità, Preferenze privacy), Viaggi (Regole), Aiuto (Assistenza e contatti, Reclami, La tua opinione, Domande frequenti, Rivedi la guida, Info sull'app, Elimina account), poi Esci. I messaggi di Assistenza, Reclami e La tua opinione arrivano per email come quelli del modulo del sito.
- **Accessibilità**: dimensione del testo, grassetto, contrasto, forme dei bottoni, riduci il movimento, vibrazione, lampeggio per gli avvisi, lettura ad alta voce, e (passeggero) "Ho bisogno di assistenza per muovermi", che accende da solo l'interruttore assistenza quando si avvisa il capotreno.
- **Viaggio**: sotto il biglietto ci sono Rimborso (riepilogo, motivo, condizioni; nel prototipo prepara solo il testo da copiare), Ricevuta e Condizioni. I numeri utili e le regole di rimborso sono da ricontrollare prima del test.
- **Lingua (italiano / inglese)**: nella prima pagina in alto a destra (IT / EN) e in Account, "Lingua". Alla prima apertura l'app usa la lingua del telefono. Le traduzioni inglesi sono tutte in `app/testi-en.js`: se si cambia un testo italiano in `app/app.js` o `app/dati.js`, va cambiato anche lì (altrimenti in inglese quel testo resta in italiano). Il testo della prova del ritardo da copiare resta in italiano, perché va a Trenitalia. L'SMS e la richiesta al capotreno partono nella lingua del passeggero; il capotreno può toccare "Traduci" (i numeri dei treni non cambiano). In Regia, quando si copia un SMS, si sceglie la lingua e se il passeggero ha bisogno di assistenza.

### G5. Quinto giro (10 dicembre 2026)

1. **Più "app"**: barra in alto con il titolo che compare quando scorri, tasto "indietro" in alto a sinistra, pagine che scorrono di lato.
2. **Lingue**: italiano, inglese, francese, tedesco, spagnolo. Si sceglie dal bottone in basso nella prima pagina o da Account → Lingua. I testi sono nei file `app/testi-en.js`, `testi-fr.js`, `testi-de.js`, `testi-es.js`: se cambiate una frase italiana, va cambiata anche lì.
3. **SMS al capotreno**: partono nella lingua di chi li manda. Il capotreno tocca **Traduci** per leggerli nella sua lingua.
4. **Home**: "Ciao, nome" in grande, sotto "Cerca il tuo treno".
5. **Pagina del viaggio**: Primo treno → Cambio a Monselice (colorato) → Secondo treno. Poi "Il mio biglietto" con il prezzo (ora calcolato dalle tariffe, vedi H29), poi Rimborso e Prove di ritardo, in fondo i treni alternativi. La ricevuta è stata tolta.
6. **Capotreno**: appena entra, l'app chiede "Su che treno sei a bordo?" (per la prova: 16955). Poi vede: un bottone unico Richieste / Con assistenza, le 4 coincidenze a Monselice con quante richieste per ognuna, e la corsa con le fermate di coincidenza evidenziate. L'agenda è stata tolta. In "A bordo" vede solo le richieste, divise per coincidenza.
7. **Da verificare**: i binari delle coincidenze diverse dal 3963 (treni 3960, 17076, 17017) e il prezzo del biglietto.

### G6. Sesto giro (11 dicembre 2026)

1. **Caricamento**: l'omino che rincorre il treno è di nuovo grande e si muove di più.
2. **Pagina del viaggio**: i tre momenti (primo treno, cambio, secondo treno) sono uniti da un tratteggio. Il numero (1, 2) sta sulla stessa riga del titolo, così la scheda è più compatta.
3. **Avvisa il capotreno**: il bottone è subito sotto il riquadro del cambio. È grigio finché il treno è in orario e si attiva col ritardo. Se manca internet, dopo averlo premuto compare anche **Manda un SMS**.
4. **Prove di ritardo**: un solo bottone, sotto il biglietto. Si apre un foglio con le prove.
5. **Fermate**: toccando il primo o il secondo treno si vedono tutte le fermate: quelle già fatte in grigio, quelle da fare in blu, e dove si trova il treno adesso. Se il treno vero non è in viaggio, l'app mostra una posizione di prova (ore 7.04, si cambia in `app/dati.js`, voce `ore_prova`).
6. **Treni alternativi**: toccando un'alternativa l'app chiede "Che biglietto hai?" (di carta o digitale) e risponde: segno verde se vale lo stesso biglietto, oppure "Ti serve un biglietto nuovo" con i bottoni **Compralo online** e **In biglietteria**.
7. **Biglietteria di Monselice**: orari dal sito RFI (tutti i giorni 5.45–12.45 e 13.20–20.20), indicativi e da confermare. Il testo è in `app/dati.js`, voce `biglietterie`.

### G7. Settimo giro (11 dicembre 2026)

1. **Viaggio**: il tratteggio unisce tutto, dal primo treno al cambio, fino al secondo treno.
2. **Caricamento**: treno lungo e sottile; l'omino lo rincorre con un movimento continuo.
3. **Se perdi la coincidenza**: è una zona a parte, con lo sfondo arancione chiaro e il bordo tratteggiato. Diventa più evidente quando con il ritardo il cambio salta. Ogni alternativa mostra in grande l'ora di partenza da Monselice e l'ora di arrivo a Ferrara, con in mezzo "Diretto" o "Cambio a Rovigo", e a destra quanti minuti dopo arrivi.
4. **In biglietteria**: si apre un foglio dal basso con indirizzo e orari (mattina 5.45–12.45, pomeriggio 13.20–20.20, indicativi).
5. **Animazioni**: le schede entrano una dopo l'altra, i fogli e i segni di spunta compaiono in modo morbido. Se in Accessibilità è attivo "Riduci le animazioni", si fermano.
6. **Fermate**: quelle passate sono in grigio chiaro, le altre normali. Nel capotreno la corsa usa la stessa linea: le stazioni con coincidenze hanno il pallino più grande e la pillola sotto il nome; Monselice è evidenziata.

### G8. Ottavo giro (14 dicembre 2026)

**Tono dei testi.** Tutti i testi dell'app, in tutte e 5 le lingue, sono in terza persona o impersonali, con tono istituzionale e sobrio (per esempio "Inserire il numero del treno", "Il capotreno verifica con la stazione"). I messaggi che il passeggero manda al capotreno (anche via SMS) restano in prima persona, perché sono parole del passeggero. Chi aggiunge un testo nuovo deve seguire la stessa regola e aggiungerlo anche in `app/testi-en.js`, `testi-fr.js`, `testi-de.js`, `testi-es.js`.

1. **Home**: saluto in base all'ora, scheda "Come funziona l'app" ben visibile (apre la guida), e in fondo "Lo sapevi che" con 4 informazioni utili che si scorrono. La guida iniziale ha più contrasto, anche in modalità scura.
2. **Risultato della ricerca**: l'icona del cambio è più semplice. Il bottone "Salva il viaggio" ha l'icona del biglietto con una spunta animata; dopo il salvataggio la pagina scende alla sezione "Il viaggio salvato".
3. **Pagina del viaggio**: ogni treno mostra "Primo treno", poi numero e nome, poi gli orari uniti da una linea tratteggiata con due pallini grigi. "Fermate del treno" è una riga ben visibile.
4. **Cambio**: c'è un semaforo (verde = tempo sufficiente, giallo = margine ridotto, rosso = coincidenza a rischio). La frase "Dal binario X al binario Y" compare solo quando i binari sono sicuri: per mostrarla, in `app/dati.js` mettere `binari_certi: true`. La scritta "Si attiva se il treno è in ritardo" sotto il bottone è stata tolta.
5. **Il biglietto**: meno testo, niente "Prezzo di esempio", e tre domande che si aprono con un tocco: "Fino a quando è valido il biglietto?", "Cosa succede se si perde il cambio?", "Spetta un rimborso?".
6. **Se si perde la coincidenza**: la sezione è chiusa e si apre con un tocco. Si apre da sola solo quando il ritardo fa saltare il cambio.
7. **Capotreno, Il mio treno**: sulle stazioni con coincidenze c'è una tendina che si apre verso il basso con l'elenco delle coincidenze (a Monselice è già aperta).
8. **Capotreno, A bordo**: per ogni coincidenza si vedono i tipi di richiesta (attesa della coincidenza, attesa con assistenza) con il numero, e i comandi come bottoni: "Attende" e "Non attende" (le altre sono state tolte, vedi H26). I messaggi dei singoli passeggeri sono in una tendina chiusa.

### G9. Nono giro (14 dicembre 2026)

1. **Se si perde la coincidenza**: non è più un riquadro nella pagina. È una riga-tasto in fondo alla scheda "Il biglietto": toccandola si apre dal basso l'elenco dei treni alternativi. Se il ritardo fa saltare il cambio, il tasto diventa arancione.
2. **Capotreno, Il mio treno**: sistemato l'elenco "Coincidenze a Monselice": gli orari non si sovrappongono più ai nomi dei treni.
3. **Capotreno, A bordo**: in ogni scheda restano solo due bottoni, "Attende" e "Non attende". (Le "Altre risposte" sono state tolte il 30 dicembre, vedi H26.)

## Parte H. Aggiungi treno e stazioni (17 dicembre 2026, caso studio Chuu Chuu)

Per ora solo la tratta **Bevilacqua – Monselice – Ferrara**.

1. **Home, "Aggiungi un treno"**: tre campi come nelle app di viaggio. "Da" e "A" (tocco → elenco delle 3 stazioni con la foto; il tasto con le frecce inverte partenza e arrivo) e "Quando" (tocco → Partenza o Arrivo, Oggi / Domani o una data dal calendario, ora, tasto "Adesso"). Sotto, due filtri: tempo minimo per il cambio e "Tutti i treni / Solo regionali". Poi "Trova treni". Le ultime 3 ricerche restano sotto il bottone. La vecchia ricerca per numero del treno o codice del biglietto è nella tendina in basso.
2. **Risultati**: i treni veri della giornata scelta (diretti o con un cambio), con orari, durata, numeri dei treni e minuti di cambio. "Treni precedenti" / "Treni successivi" per scorrere la giornata. Il viaggio di prova (16955 + 3963) ha l'etichetta verde "Assistenza al cambio".
3. **Riepilogo del viaggio**: scheda della stazione di partenza con la foto, i treni con "N fermate" (tocco → tutte le fermate), il cambio, la scheda della stazione di arrivo, e il bottone "Aggiungi viaggio". Il viaggio di prova apre la pagina completa (avvisa il capotreno, biglietto, alternative); gli altri viaggi si salvano in "I miei viaggi" con il solo riepilogo.
4. **Pagina della stazione** (dalle schede con la foto in Home, nel riepilogo e in "Fermate del treno"): foto grande, mappa con la posizione della stazione e "Apri in Mappe" (Mappe di Apple su iPhone, Google Maps sugli altri telefoni), poi "Partenze" / "Arrivi" di oggi. Le partenze dicono anche "Ferma a Monselice alle…" quando il treno passa da un'altra stazione della tratta. Tocco su un treno → le sue fermate.

**Da dove vengono i dati (tutto gratis)**
- Orari: orario ufficiale Trenitalia, dati aperti GTFS (licenza CC BY 4.0), valido dal 13/12/2026 al 12/06/2027. File `app/orari-tratta.js`, creato da `scripts/aggiorna_orari.py` (istruzioni in cima allo script). Per aggiornarlo, o per aggiungere stazioni quando si allarga l'app all'Italia, si rilancia lo script.
- Mappa: OpenStreetMap (gratuita, senza chiave).
- Foto: Wikimedia Commons, con autore e licenza scritti sotto la foto. Se una foto non si carica compare un riquadro blu con l'icona del treno.
- Limiti: niente ritardi in tempo reale nel tabellone (tranne il ritardo simulato del 16955 dalla Regia) e niente binari. A Ferrara mancano i regionali di Trenitalia Tper e TPER, che non sono nei dati aperti Trenitalia.

### H2. Secondo giro (17 dicembre 2026)

1. **Cerca**: in Home un solo campo "Stazione o numero del treno" con la lente. Scrivendo lettere compaiono le stazioni; scrivendo cifre l'icona diventa un treno e compaiono i treni di oggi con quel numero (16955 e 3963 aprono il viaggio di prova). Funziona ancora anche il codice del biglietto. Scelta la stazione, compaiono "Da / A / Quando".
2. **Stazioni più vicine**: con "Usa la posizione del telefono" le stazioni sono ordinate per distanza (la posizione resta solo sul telefono).
3. **Orari**: tra partenza e arrivo c'è una freccia con sopra la durata, al posto del tratteggio (risultati e pagina del viaggio).
4. **Sigla del treno**: "REG 16955", "RV 3963" con un segno a due strisce verde e rossa. È un disegno ispirato, non il logo ufficiale Trenitalia (marchio registrato).
5. **Mappa**: stile simile a Mappe di iPhone, con lo spillo blu e il nome della stazione; toccandola si apre Mappe. Riquadri gratuiti CARTO (dati OpenStreetMap). Le vere Mappe Apple dentro una pagina web (MapKit JS) richiedono un account Apple Developer a pagamento (99 € l'anno).

### H3. Terzo giro (17 dicembre 2026)

1. **Riepilogo del viaggio come nel caso studio**: in alto il giorno e la durata; la stazione di partenza con la foto; "Partenza da…" con "Partenza tra N min" (oppure "Treno partito") e il **binario**; ogni treno con orari, fermate e **binario di partenza e di arrivo**; il cambio con "Coincidenza tra N min", "Arrivo al binario 6, partenza dal binario 1" e il binario della coincidenza; "Arrivo a…" con "Arrivo tra N min" e il binario; la stazione di arrivo con la foto; "Serve il biglietto?" (apre trenitalia.com); poi Avvisi sul telefono, Viaggio di ritorno, Aggiungi al calendario, Condividi il viaggio. I binari compaiono anche nella pagina del viaggio di prova e nei tabelloni delle stazioni.
2. **Binari: attenzione**. I dati ufficiali non hanno i binari. Quelli mostrati sono **indicativi** (riquadro tratteggiato) e dipendono dalla direzione del treno, con le regole scritte in `app/dati.js`, voce `binari`. Vanno verificati sui monitor delle stazioni e corretti lì. Quando sono sicuri, scrivere `binari_certi: true` e il riquadro diventa pieno.
3. **Mappe**: toccando la mappa o "Apri in Mappe" si apre proprio l'app Mappe dell'iPhone (su Android Google Maps). Il nuovo bottone blu "Indicazioni a piedi dalla posizione attuale" apre Mappe con il percorso dalla posizione del telefono alla stazione. Se il telefono ha già dato la posizione, sulla mappa compare il punto blu (quando si è vicini) e la distanza dalla stazione.
4. **Home**: tolto il blocco "Le stazioni della tratta".
5. **Avvisi sul banner del telefono**. Dopo "Aggiungi viaggio" l'app spiega gli avvisi con un'anteprima del banner e chiede il permesso ("Attiva gli avvisi", poi il telefono chiede "Consenti"). Gli avvisi arrivano anche ad app chiusa e con lo schermo bloccato: 10 minuti prima della partenza, 5 minuti prima del cambio (con il binario e i minuti per cambiare) e 5 minuti prima dell'arrivo. Nella stessa finestra "Prova l'avviso del cambio" lo manda dopo 8 secondi: il tempo di bloccare il telefono e vederlo sul banner.
   - **Una volta sola, su Supabase**: eseguire il file `008_promemoria.sql` (parte A, passo 16). Crea la tabella degli avvisi e un "timer" che ogni minuto chiede al sito di mandare gli avvisi arrivati all'ora giusta. Senza il file la prova funziona, gli avvisi a orario no.
   - **Su iPhone** gli avvisi arrivano solo se l'app è sulla schermata Home (iOS 16.4 o successivo): in Safari **Condividi** → **Aggiungi alla schermata Home** → aprire l'app dall'icona. L'app lo spiega da sola.
   - Il riquadro fisso sulla schermata di blocco e in alto sullo schermo (Attività in tempo reale, allegati 4 e 5) è possibile **solo con un'app vera dell'App Store** (account Apple Developer, 99 € l'anno, e un'app scritta per iPhone). Con l'app web arrivano i banner delle notifiche.

### H4. Quarto giro (17 dicembre 2026)

1. **Fermate del treno** (nel viaggio salvato, tocco sul treno): tolte le due schede delle stazioni in alto.
2. **Cambio come nel caso studio**: "8 min per il cambio" con il binario di arrivo, "Dal binario 6 al binario 1", poi "Partenza tra N min" (oppure "Treno partito") con il binario della coincidenza. Sotto, "Partenze successive per Ferrara": i treni dopo, se si perde la coincidenza.
3. **Arrivo in azzurro**: riquadro "Arrivo a Ferrara · Arrivo tra N min" con il binario, prima della scheda della stazione di arrivo (anche nel viaggio di prova).
4. **Binari**: riquadri più grandi, solo il numero, come nel caso studio. Restano indicativi (vedi H3).
5. **Dati ricontrollati** sull'orario ufficiale Trenitalia più recente (dati aperti, versione del 14/12/2026): orari invariati. Le fermate dei due treni del viaggio di prova ora vengono direttamente dall'orario ufficiale (prima erano scritte a mano, con qualche minuto di differenza a Padova e Mantova Frassine). Il 16955 non circola nei festivi (25 e 26 dicembre).

### H5. Quinto giro (17 dicembre 2026): gerarchia delle scritte

Una sola scala per tutta l'app, come nel caso studio: titolo della pagina (34), nome della stazione nelle schede con la foto (30, extra grassetto), stato principale ("Partenza tra…", "8 min per il cambio", "Arrivo tra…", 20), nome della stazione nel treno (19, grassetto) con l'orario sopra (17), etichette grigie ("Partenza da…", "per Monselice", 15) e note in grigio chiaro (13). Colori di stato: grigio per ciò che è passato, azzurro per l'arrivo, verde per "Treno arrivato". Intestazione del viaggio centrata e compatta; azioni del viaggio come bottoni a contorno (Ritorno, Calendario, Condividi). La scala è in fondo a `app/app.css` (variabili `--t-1` … `--t-6`).

### H6. Sesto giro (17 dicembre 2026): misure uguali al caso studio

Le misure delle scritte sono state prese dagli screenshot del caso studio (altezza delle lettere su iPhone) e riportate nell'app: titolo della pagina 34, nome della stazione nella scheda con la foto 26, nome della stazione nel treno 18, stati, orari e titoli delle schede 16, etichette e dettagli 14, note 12. Riquadro del binario 25 × 27 con la cifra a 20. Variabili in fondo a `app/app.css`.

### H7. Settimo giro (17 dicembre 2026): ricerca del treno come il caso studio

1. **Aggiungi un treno**: X in alto per chiudere, titolo grande, campi a pillola Da / A, tasto "+ Via" (stazione intermedia, si toglie con la X) e tasto per invertire tra i due campi, campo "Quando" solo bordato, tre filtri (numero di cambi, minuti per il cambio, tipo di treni), grande bottone "Trova treni", sotto le ricerche recenti. In questa schermata non compaiono guida e "Lo sapevi che".
2. **Risultati**: scheda in alto con la tratta e la freccia azzurra, data/ora e filtri; pillole per ordinare (Arriva prima, Più tranquillo, Più veloce); "Prima" e "Dopo" per gli altri orari.
3. **Ogni soluzione**: etichette colorate (Diretto viola, Più veloce arancione, Più tranquillo verde, Assistenza al cambio blu), orari con la durata a destra, sigle dei treni, "via" la stazione di cambio, e il blocco **indice di tranquillità** (versione nostra del punteggio del caso studio).
4. **Indice di tranquillità**: da 10 a 95, calcolato solo dall'orario: diretto 95; con un cambio dipende dai minuti per cambiare (15 o più = 90, 10 = 80, 7 = 68, 5 = 52, meno = 35), meno punti con più cambi. Verde da 80, arancione da 50, rosso sotto. **Non** usa i ritardi reali: i dati storici sui ritardi non sono pubblici e gratuiti. La nota in fondo alla pagina lo dice.
5. **Prezzo**: non mostrato. Trenitalia non pubblica i prezzi nei dati aperti; inventarlo sarebbe sbagliato.

### H12. Dodicesimo giro (28 dicembre 2026): app più semplice e cambio come prima

1. **Home**: campo "Numero del treno" (compare solo il treno con quel numero esatto), oppure Partenza, Destinazione e Quando. Sotto, "Ricerche recenti". Tolta la scheda "Come funziona l'app": la guida resta in Account → Rivedi la guida.
2. **Risultati**: solo i treni che devono ancora arrivare. Tolti filtri, ordinamento ed etichette. L'indice di tranquillità è in percentuale.
3. **I miei viaggi**: "Viaggio in corso" in alto, con il ritardo reale; "Prossimi viaggi" sotto, in schede più piccole. I viaggi conclusi non compaiono più. Scorrendo una scheda da destra a sinistra compare il cestino rosso.
4. **Posizione e fermate del treno**: posizione attuale, fermate passate in grigio e barra che avanza con il treno.
5. **Statistiche**: solo per la tratta (ritardo in arrivo), con "Distribuzione dei ritardi" e "Storico dei ritardi".
6. **Cambio**: minuti reali, binari di arrivo e di partenza, colori verde / giallo / rosso e "Avvisa il capotreno" su tutti i viaggi con un cambio, non solo su quello di prova. Se la coincidenza è a rischio o persa, oppure se il capotreno risponde "Non attende", compaiono i treni successivi.
7. **Il mio biglietto** (in fondo al viaggio): validità del biglietto di carta o digitale, treni alternativi, richiesta di rimborso, prove di ritardo. Tolto "Serve il biglietto?" e il collegamento al sito Trenitalia. Se il biglietto non vale, l'app dice che ne occorre uno nuovo.
8. **"Fai spesso questa tratta?"** sostituisce "Avvisi sul telefono": si attivano le notifiche e si scelgono giorni e orario. Alla notifica l'app aggiunge il ritardo del treno in quel momento, se è già partito. Le notifiche sono programmate per 4 settimane e si rinnovano aprendo l'app. Non servono nuovi file SQL: si usa la tabella di `008_promemoria.sql`.

**Da dove vengono ritardo, posizione e binari del giorno**: ViaggiaTreno, letto da `/api/app?azione=adesso&treno=NUMERO`. Se ViaggiaTreno non risponde, l'app usa l'orario ufficiale e lo scrive sotto i minuti ("Minuti da orario"). Le regole su biglietto e rimborso vanno sempre confermate con l'impresa ferroviaria.

### H13. Tredicesimo giro (28 dicembre 2026): meno elementi, servizi delle stazioni

1. **Home**: tolti il numero del treno, "+ Via" e "I miei viaggi". In alto c'è "Titolo", provvisorio: quando il nome dell'app sarà deciso si scrive in `app/dati.js`, voce `nome_app`.
2. **Pagina del viaggio**: tolte le schede "Partenza da…" e "Arrivo a…" (binari e orari sono già nei treni), Ritorno, Calendario e Condividi. Il bottone per salvare è "Aggiungi ai miei viaggi".
3. **Cambio**: minuti e, sotto, solo "Tempo sufficiente", "Margine ridotto" o "Coincidenza a rischio". Tolti i minuti a piedi, che restano nel calcolo del colore.
4. **"Hai perso il treno?"**: contiene validità del biglietto, treni alternativi, rimborso e prove di ritardo. È chiusa e si apre da sola se la coincidenza è persa.
5. **Fermate del treno**: solo la barra che avanza; posizione in poche parole ("Este tra 6 min"); "Salita" verde e "Discesa" rossa accanto al nome; orario previsto e reale della stessa misura; ritardi in rosso. X per chiudere, anche nelle statistiche.
6. **I miei viaggi**: sopra ogni viaggio "Condividi" ed "Elimina", gli stessi tasti scorrendo la scheda verso sinistra. Il cambio da fare è in evidenza, con i minuti e il colore.
7. **Stazione**: orari, servizi (biglietteria, bar, bagni…) e mappa al posto del tabellone. Tolte le indicazioni a piedi. I dati sono in `app/dati.js`, voce `servizi` di ogni stazione, con le fonti. **Da verificare sul posto**: orari del bar di Monselice, orari della biglietteria di Ferrara, sala d'attesa di Bevilacqua.
8. **Viaggio di prova con la Regia**: cercare Bevilacqua → Ferrara la mattina e scegliere il treno delle 6.44.

### H14. Quattordicesimo giro (28 dicembre 2026): nuovi colori

> Superato: i colori di oggi sono in H36.

1. **Regola 60-30-10**: 60% sfondo chiaro e schede bianche, 30% testi neri e grigio scuro, 10% colore primario `#6E95EF` (bottoni principali, elementi attivi, linea del viaggio).
2. **Testo scuro sul colore primario**: il testo bianco su `#6E95EF` ha un contrasto di 2,96 (il minimo leggibile è 4,5); con il testo scuro è 5,4.
3. **Rosso, giallo e verde**: semaforo del cambio, ritardi, statistiche, esiti sì/no. Il rosso resta anche per eliminare e per gli errori. Tolti viola, arancione e azzurro.
4. **Colore di sfondo**: `#FFFCFB`, provvisorio. Il codice ricevuto era `#FFFCGB`, ma nei codici dei colori la lettera G non esiste. Per cambiarlo:
   1. aprire `app/app.css` e cercare `COLORE DI SFONDO`: è la voce `--sfondo`, l'unica che conta per le pagine;
   2. `app/index.html` e `app/manifest.webmanifest` non vanno toccati: contengono il colore primario della schermata iniziale;
   3. in `app/sw.js` aumentare di uno il numero di `coincidenze-v50`.
5. **Tema scuro**: stesso colore primario, sfondo quasi nero, testi chiari.

### H15. Quindicesimo giro (29 dicembre 2026): ritocchi da WhatsApp

1. **Fermate del treno**: "Salita" e "Discesa" in azzurro chiaro, non più verde e rosso. Un solo orario per fermata, già aggiornato con il ritardo; "+N min" compare solo dove si sale e si scende. In grassetto solo quelle due fermate, il resto in grigio.
2. **Home**: Partenza e Destinazione hanno la stessa freccia nel cerchio, stesso contorno e colore.
3. **Viaggio già salvato**: al posto del bottone grande c'è una riga piccola sotto il titolo, "Viaggio salvato". Toccandola si apre il viaggio.
4. **Cambio**: in evidenza l'orario reale con "+N min"; sotto, "Previsto" e l'orario vecchio barrato. Numero del binario più piccolo.
5. **I miei viaggi**: tolto "Avvisa il capotreno", che resta dentro il viaggio. Ritardo e minuti del cambio allineati a destra.

### H16. Sedicesimo giro (29 dicembre 2026): nome "fiuu", logo e viaggio in una sola scheda

1. **Nome**: "fiuu", in `app/dati.js` alla voce `nome_app` (Home, Info, notifiche). Lo stesso nome è scritto anche in `app/index.html`, `app/manifest.webmanifest`, `app/lingua.js` e `app/sw.js`.
2. **Schermata iniziale**: colore primario con "fiuu" al centro, carattere Sora (libero, licenza SIL OFL, file in `app/font`). Resta circa 1 secondo e mezzo all'apertura.
3. **Icona**: il logo ridisegnato in vettoriale è in `app/icone/icona.svg`; i PNG derivano da quello. Chi ha già l'app sulla schermata Home deve toglierla e aggiungerla di nuovo per vedere nome e icona nuovi.
4. **Pagina del viaggio**: una scheda azzurro chiaro contiene tutto il viaggio. In alto il riassunto (orari, partenza, arrivo, durata, cambi), poi le tappe unite dal tratteggio. Il semaforo non cambia.
5. **"Hai perso il treno?"**: con il colore primario; compare solo se la coincidenza è a rischio (rosso) o persa, oppure se il treno è soppresso.
6. **Fermate del treno**: in alto "Ultimo rilevamento", cioè la stazione e l'ora in cui ViaggiaTreno ha visto il treno l'ultima volta. Prima della partenza resta "Parte da…". L'elenco sfuma ai bordi e ha spazio vuoto in cima e in fondo.
7. **I miei viaggi**: scorrendo una scheda, "Condividi" è grigio con il simbolo nero.

### H17. Diciassettesimo giro (29 dicembre 2026): nuovo stile del viaggio e schede tutte uguali

1. **Schermata iniziale**: "fiuu" più grande e con le lettere distanziate; stessa spaziatura per il nome nella Home.
2. **Cambio**: i minuti sono in un rettangolo bianco stondato; anche i numeri dei binari, più piccoli dei minuti.
3. **Schede a comparsa**: niente X. Tutte si chiudono con "Chiudi", sempre visibile in fondo, trascinandole verso il basso o toccando fuori. In `app/app.js` se ne occupa `apriFoglio`: ogni scheda nuova deve finire con `${CHIUDI}`.
4. **"Hai perso il treno?"**: bottone sotto il cambio, al posto del riquadro rosso con i treni successivi. Apre una scheda con, nell'ordine: validità del biglietto, treni successivi, rimborso, prove di ritardo. Compare se la coincidenza è a rischio o persa, se il treno è soppresso o se il capotreno non risponde.
5. **Treni successivi**: una tessera per treno con i minuti che mancano (o l'orario di partenza se mancano più di 99 minuti); sotto, i dettagli di quello scelto.
6. **Pagina del viaggio**: barra spessa con i punti bianchi tra partenza e arrivo, puntini tra una tappa e l'altra, sigla del treno piena, direzione con la freccia nel cerchio. La stessa barra è nell'elenco delle fermate.
7. **Richiesta al capotreno**: tolto l'orario in piccolo accanto a "Richiesta inviata".

### H18. Diciottesimo giro (29 dicembre 2026): rimborso, treni successivi e capotreno

Dove questo punto e H17 dicono cose diverse, vale questo.

1. **Riassunto del viaggio**: scheda con il colore primario, etichette in alto (giorno, durata, cambi) e partenza e arrivo uniti dalla barra bianca.
2. **Cambio**: di nuovo senza rettangolo intorno ai minuti. "Binario" e il numero stanno nello stesso rettangolo, anche nelle schede dei treni.
3. **Posizione e fermate del treno**: di nuovo in fondo alla scheda del treno.
4. **"Hai perso il treno?"**: rosso chiaro, dentro la card "Richiesta al capotreno" e unito al messaggio di risposta. Prima della richiesta sta sotto "Avvisa il capotreno".
5. **Treni successivi**: sono la prima cosa nella scheda, fino a 8 treni. La tessera tagliata e la freccia a destra fanno capire che si scorre. "Il mio biglietto vale?" apre la risposta subito sotto. Tolta la sezione "Validità del mio biglietto".
6. **Rimborso**: tornando indietro si ritrova la scheda com'era. Nella pagina c'è la scelta "Salva le prove del ritardo per un secondo momento": le prove restano sul telefono, in "I miei viaggi", scheda "Prove di ritardo" (vedi H27). Se il ritardo non c'è ancora, la scelta resta registrata e la prova si salva da sola quando il treno arriva in ritardo, aprendo l'app il giorno del viaggio.
7. **Capotreno**: stesso stile in "Il mio treno" (riassunto, riquadri con i numeri grandi, barra delle fermate) e in "A bordo" (sigla, direzione, arrivo e partenza con i minuti per il cambio).

### H19. Diciannovesimo giro (29 dicembre 2026): riassunto, cambio e "Hai perso il treno?"

Dove questo punto e H17-H18 dicono cose diverse, vale questo.

1. **In alto**: di nuovo il titolo semplice "Bevilacqua → Ferrara" con giorno, durata e cambi. Niente scheda blu, niente orari grandi e niente sfondo azzurro chiaro sotto le schede.
2. **Cambio**: i minuti in grassetto ("8 min") sopra, la frase sotto: "Tempo sufficiente per il cambio", "Margine ridotto per il cambio", "Coincidenza a rischio" o "Coincidenza persa". Il ritardo accanto all'orario è semitrasparente.
3. **"Hai perso il treno?"**: colore primario, perché porta avanti. Il rosso resta per "Annulla la richiesta".
4. **Treni successivi**: niente freccia, l'ultima tessera sfuma finché ci sono altri treni. Testi più piccoli, ognuno su una riga.
5. **Capotreno**: stesso titolo semplice, senza scheda blu; minuti sopra e frase sotto.

### H20. Ventesimo giro (30 dicembre 2026): biglietto nel rettangolo azzurro e "Il mio treno"

Dove questo punto e H19 dicono cose diverse, vale questo.

1. **Pagina del viaggio**: tutto il biglietto, dalla partenza all'arrivo, sta dentro un rettangolo stondato azzurro chiaro. Il titolo resta fuori, semplice.
2. **Capotreno, "Il mio treno"**, quattro livelli: il treno in servizio; la stazione di cambio, in un rettangolo stondato con il colore primario; la tendina delle coincidenze, attaccata alla stazione; le singole coincidenze, ognuna in una scheda bianca.
3. **Ogni coincidenza si tocca e si apre**: mostra quante richieste ci sono e quante con assistenza. "Vedi le richieste" porta alla sua scheda in "A bordo".
4. Le altre stazioni con coincidenze restano in grigio, in secondo piano.

### H21. Pagina "Rimborso" più veloce (30 dicembre 2026)

La pagina aspettava la risposta del server perché la scheda "Hai perso il treno?" bloccava lo schermo mentre si chiudeva. Ora la pagina si disegna subito. La correzione vale per tutte le schede che, chiudendosi, aprono un'altra pagina.

### H22. Ventunesimo giro (30 dicembre 2026): capotreno, coincidenze vere e risposta unica

Dove questo punto e H20 dicono cose diverse, vale questo.

1. **"Il mio treno"**: ogni stazione di cambio (Mantova, Legnago, Monselice, Padova, Venezia Mestre) è un rettangolo blu piccolo. Toccandolo, nome compreso, escono le coincidenze su fondo chiaro.
2. **Coincidenze vere**: treni Trenitalia che partono entro 60 minuti, dall'orario ufficiale. File `app/coincidenze-ct.js`, creato da `scripts/aggiorna_coincidenze.py`. Italo non c'è, perché non è in quei dati. A Mantova il 16955 parte: i minuti sono contati dalla sua partenza.
3. **"A bordo"**: le stazioni di cambio sono sempre visibili, con il numero di persone (senza e con assistenza). Dentro, una coincidenza alla volta, con "Attende" e "Non attende". Niente richieste singole.
4. **Risposta unica**: vale per tutta la coincidenza e per tutto il giorno. Chi manda la richiesta dopo la riceve in automatico. Se il capotreno la cambia, cambia per tutti. Per ricominciare una prova da zero: Regia, "Ricomincia la prova da capo".
5. **Dove sta la risposta**: in una riga segnaposto di `app_richieste` (`viaggiatore_id = risposta-capotreno`, stato `annullata`, nome `risposta|stazione`). Nessun file SQL da eseguire. Le richieste dei passeggeri sono tutte di Monselice, perché i viaggi dell'app cambiano lì.
6. **"Cambia treno"**: rosso, con conferma.
7. **Schede a comparsa**: la pagina sotto resta ferma. Treni successivi con dissolvenza più leggera.

### H23. Pagina Privacy e avviso iniziale (30 dicembre 2026)

1. **Avviso iniziale**: una scheda che si apre da sola all'avvio, anche per chi è già entrato, una volta per telefono. Si conferma con "Ho capito" oppure si tocca "Leggi la privacy". Per rivederla: Account, "Elimina account". Non è un banner per i cookie, perché fiuu non li usa.
2. **Pagina Privacy**: si legge anche senza entrare, oppure da Account, "Privacy" (prima "Preferenze privacy"). Indirizzo diretto: `/app/#privacy`.
3. **Tolti gli interruttori** "Statistiche", "Personalizzazione", "Posizione" e "Notizie": non erano collegati a niente.
4. **Consenso**: vicino a "Assistenza necessaria" è scritto che attivandola si acconsente a comunicarlo. Sotto i moduli dei messaggi è scritto dove arrivano i dati.
5. **Bozza per l'esame** (scelta di Stefano): responsabile "gruppo DE CIA", email di esempio `gruppodecia@gmail.com` (non attiva), dati cancellati entro un mese dopo l'esame. La cancellazione va fatta a mano su Supabase. Prima di un lancio vero servono nomi ed email reali. I testi sono in `app/app.js`, elenco `PRIVACY`, con le traduzioni in fondo ai file `testi-*.js`.
6. Se si aggiunge un servizio o un dato nuovo, va aggiornata anche questa pagina.

### H24. Quando si attiva "Avvisa il capotreno" (30 dicembre 2026)

1. Il bottone si può toccare con "Margine ridotto" (giallo), "Coincidenza a rischio" o "Coincidenza persa" per il ritardo (rosso), finché il secondo treno non è partito.
2. Con "Tempo sufficiente" (verde) resta visibile ma spento, con la riga "Si attiva quando il margine per il cambio è ridotto."
3. È spento anche se un treno è soppresso o se il secondo treno è già partito, con la riga che lo spiega.

### H25. Accesso con Google (30 dicembre 2026)

Per il passeggero, in aggiunta a email e password. È l'accesso vero di Google, gratis. Il capotreno continua a entrare con il codice.

**Per accenderlo (una volta sola, da computer):**

1. Apri **console.cloud.google.com/auth/overview** ed entra con il tuo account Google.
2. Se chiede un progetto, crealo con nome `fiu`.
3. Tocca **Get started** (Inizia).
4. In **App name** scrivi `fiuu`. In **User support email** scegli la tua email. Tocca **Next**.
5. In **Audience** scegli **External** (Esterno). Tocca **Next**.
6. In **Contact information** scrivi la tua email. Tocca **Next**, accetta le condizioni e tocca **Create**.
7. A sinistra apri **Clients**, poi tocca **Create client**.
8. In **Application type** scegli **Web application**.
9. Sotto **Authorized redirect URIs** tocca **Add URI** e incolla `https://decia-theta.vercel.app/app/` (con la barra finale).
10. Tocca **Create** e copia il **Client ID**: finisce con `.apps.googleusercontent.com`. Il **Client secret** non serve: non va mandato a nessuno.
11. Il Client ID va scritto in `app/dati.js`, voce `google.client_id`. Fatto il 30 dicembre 2026: il bottone è acceso.

**Da sapere**

- Finché il Client ID è vuoto, il bottone e la voce nella pagina Privacy non compaiono. Il bottone non compare nemmeno nelle anteprime di Vercel, perché Google accetta solo l'indirizzo registrato.
- Non caricare il logo nella pagina di Google: farebbe partire una verifica.
- Se Google dice che l'app è in prova e blocca qualcuno: pagina **Audience**, **Publish app**.
- Google cancella i Client ID non usati per sei mesi, avvisando prima per email.
- Nome ed email restano sul telefono. Le richieste al capotreno non cambiano.

### H26. Capotreno: solo "Attende" e "Non attende" (30 dicembre 2026)

1. Tolte le "Altre risposte" ("Verifica in corso con la stazione" e "Non serve più: ritardo recuperato"). Restano due bottoni: "Attende", verde, e "Non attende", rosso.
2. Per il viaggiatore i passaggi della richiesta sono tre: inviata, letta, risposta.

### H27. "Prove di ritardo" dentro "I miei viaggi" (30 dicembre 2026)

1. In alto in "I miei viaggi" ci sono due schede: "Prossimi viaggi", aperta di partenza, e "Prove di ritardo", con il numero delle prove salvate.
2. Una scelta fatta prima del ritardo compare nella stessa scheda come "In attesa": la prova si salva da sola se il treno arriva in ritardo, aprendo l'app il giorno del viaggio.
3. Dopo il salvataggio, nella pagina del rimborso, un messaggio dice dove si trova la prova e un bottone ci porta.
4. La voce "Prove di ritardo" non è più in Account. Le prove dei viaggi veri restano solo sul telefono.

### H28. La prova di ritardo più chiara (30 dicembre 2026)

1. **In grande** il ritardo totale all'arrivo. Sotto, affiancati, "Arrivo previsto" e l'orario di arrivo.
2. **Con la coincidenza persa** l'arrivo è quello del treno successivo, preso dall'orario ufficiale: l'app non sa se il passeggero l'ha preso davvero, quindi è scritto "Arrivo con il treno successivo". Negli altri casi è "Arrivo effettivo" se ViaggiaTreno l'ha registrato, "Arrivo stimato" se il treno era ancora in viaggio. Si aggiorna all'arrivo, se l'app è aperta quel giorno.
3. **"Causa del ritardo"**: a tappe, primo treno in ritardo, coincidenza persa, treno successivo.
4. **"Copia il testo"** copia la prova intera: giorno, viaggio, treni, orari, ritardo, causa e fonte. Resta in italiano.
5. **A tendina**: ogni prova è chiusa e mostra giorno, tratta e ritardo totale. Toccandola si apre con tutto il resto. Arrivando da "Vedi le prove", quella del viaggio è già aperta.

### H29. Prezzo del biglietto e indennizzo previsto o non previsto (30 dicembre 2026)

1. **Il prezzo**: l'app lo sa per i viaggi regionali tra le tre stazioni. Bevilacqua-Ferrara 8,50 €, Monselice-Ferrara 6,55 €, Bevilacqua-Monselice 4,05 €. Sono **stime** calcolate dalle tabelle ufficiali 2026 (Veneto 39/21, Emilia-Romagna 39/6) e da distanze ricavate dalle mappe. Vanno confrontate con il prezzo sull'app Trenitalia. Si cambiano in `app/dati.js`, voce `tariffe`, e vanno ricontrollate ogni gennaio.
2. **Il passeggero può correggere** il prezzo nella pagina "Rimborso". Per Frecce e Intercity il prezzo cambia ogni giorno: va scritto a mano.
3. **La regola** (regionali): ritardo alla destinazione del biglietto. Da 60 minuti il 25% con un biglietto da almeno 16 €, da 120 minuti il 50% con un biglietto da almeno 8 €. Sotto i 4 € non si paga.
4. **Per la nostra tratta**: Bevilacqua-Ferrara dà diritto a 4,25 € solo da 120 minuti in su. Le altre due mai.
5. **Dove si legge**: in "Hai perso il treno?", in "Rimborso", in ogni prova di ritardo e nel testo copiato.
6. **Salvare la prova**: l'opzione compare solo se l'indennizzo è previsto, se manca il prezzo per dirlo, oppure se un treno è soppresso o non ci sono altri treni (rinunciando al viaggio il biglietto è rimborsato). Vale anche per le prove salvate in automatico.
7. **Per mostrarlo all'esame**: Regia, ritardo 12 min (non previsto) oppure 120 min (previsto), poi il viaggio di prova Bevilacqua-Ferrara delle 6.44.

### H30. Marchio definitivo (30 dicembre 2026)

1. **Da dove viene**: file Figma "Marchio FIUU", pagina "Marchio · Linee guida", marchio positivo (scuro). Colori: segno `#1C1B19`, fondo `#6E95EF`. La versione chiara non si usa sul nostro azzurro: il contrasto è 2,96 a 1 e le linee guida chiedono almeno 3 a 1.
2. **Icona**: il segno è alto il 75% del riquadro, come nel file di esportazione del Figma (area di rispetto di 2M). Il vettoriale è `app/icone/icona.svg`, i PNG derivano da quello.
3. **Android** ritaglia l'icona in tondo o in altre forme: usa `icona-maskable-512.png`, con il segno alto il 56%, così non viene tagliato.
4. **Notifiche su Android**: la barra di stato vuole un segno bianco su trasparente, `badge-96.png`.
5. **Dentro l'app** il segno è in `app/app.js`, voce `logo`: scelta del profilo, Info sull'app, anteprima degli avvisi.
6. **Per vedere la nuova icona su iPhone** va tolta e aggiunta di nuovo l'app: i viaggi salvati e l'accesso sul telefono si perdono.
7. Le linee guida chiedono una versione semplificata sotto i 24 px (linguetta del browser): non è ancora disegnata.

### H31. Ingresso animato e nome "fiuu" (30 dicembre 2026)

1. **Nome**: da "fiù" a "fiuu", sempre minuscolo, con il carattere Quicksand Bold dove compare da solo (vedi H32). Si scrive in `app/dati.js` (`nome_app`), `app/index.html`, `app/manifest.webmanifest`, `app/lingua.js`, `app/sw.js` e nei testi della privacy, anche in `app/testi-*.js`. Le voci salvate sul telefono (`coinc_...`) non sono cambiate: viaggi e accesso restano.
2. **Nella pagina di accesso di Google** il nome si cambia a mano: console.cloud.google.com/auth/branding, casella **App name**, poi **Save**.
3. **La scena**: una stazione vista dall'alto con due treni, dietro alla scelta del profilo e all'accesso. Uno è fermo; l'altro arriva dopo la schermata iniziale e l'avviso privacy. È un disegno nostro, in `app/ingresso.js`; misure e tempi sono in fondo ad `app/app.css`, sezione "Ingresso".
4. **Accesso riuscito** (email, Google o capotreno): la scheda scende, il treno arrivato riparte e si apre l'app. Dura circa 2 secondi e sostituisce il caricamento di prima. Con Google succede al ritorno.
5. **Chi è già entrato** non la vede: dopo la schermata iniziale si apre subito l'app. Torna dopo "Esci".
6. **Riduci il movimento** (dell'app o del telefono): i treni sono già fermi e l'app si apre con una dissolvenza.

### H32. Icona più ariosa, Quicksand e prima pagina più semplice (30 dicembre 2026)

1. **Icona**: il segno è alto il 64% del riquadro (52% nella versione per Android, che viene ritagliata) ed è centrato. Vale al posto delle misure della parte H30, anche nei riquadri dentro l'app.
2. **Nome**: "fiuu" in Quicksand Bold, come nel Figma "Marchio FIUU", pagina "Font · Quicksand". File in `app/font`, licenza SIL OFL. Sora non si usa più. Gli altri testi restano in Inter.
3. **Prima pagina**: treni, icona, "fiuu" e scelta tra Passeggero e Capotreno. In fondo, sempre visibili, "Leggi la privacy" e l'area della regia. Tolti "Assistenza alle coincidenze", la frase sotto e la nota sul viaggio di prova: Stefano dirà se aggiungere altre frasi.

### H33. Centro ottico dell'omino (30 dicembre 2026)

Il segno era centrato sulla misura esterna, ma quasi tutto il suo peso è a destra e sembrava spostato. Ora è più a sinistra di circa il 3% della sua altezza, nell'icona e in tutti i riquadri dell'app. Il disegno del marchio non cambia.

### H34. "A bordo": messaggio dopo la risposta (30 dicembre 2026)

1. Quando il capotreno risponde, "Attende" e "Non attende" spariscono. Al loro posto c'è "Risposta già inviata" con la risposta: verde se il treno attende, rosso se non attende, e l'orario.
2. **"Cambia risposta"** fa tornare i due bottoni, per correggere un errore. La nuova risposta arriva a tutti; "Annulla" lascia quella di prima.
3. La risposta vale ancora per tutto il giorno, anche per chi manda la richiesta dopo.
4. A scheda chiusa la risposta resta scritta in piccolo sotto il nome del treno.

### H35. Risultati della ricerca: salvati, anteprima e niente prezzi (30 dicembre 2026)

1. **Treno già salvato**: bordo e fascia piena con "Salvato". La fascia dice "Vai al mio viaggio": toccandolo si apre subito il viaggio intero.
2. **Treno non salvato**: si apre un'anteprima a tendina con partenza, cambio e arrivo, sulla stessa barra della scheda del treno (azzurra, con i pallini bianchi); il cambio è una fermata come le altre, con i minuti in piccolo, e il bottone "Aggiungi ai miei viaggi". Ne resta aperta una alla volta. Prima si apriva la pagina completa, che ora si vede dopo il salvataggio.
3. **Prezzi**: compaiono solo dove si parla di rimborso o indennizzo, comprese le prove di ritardo. Tolti dal titolo del viaggio e dalla nota sotto i risultati.

### H36. Palette definitiva (30 dicembre 2026)

Presa dal Figma "Marchio FIUU", pagina "Palette · App". I colori sono tutti all'inizio di `app/app.css`.

1. **60% grigio ghiaccio** `#EFF0F4`: sfondo delle pagine.
2. **30% blu notte** `#11358B`, testo bianco (contrasto 11): marchio, icona, ingresso, barra in basso, bottoni principali, scheda del cambio.
3. **7% azzurro** `#6192FC`, testo sempre scuro (contrasto 6,2; il bianco sarebbe 3): barra del percorso, selezioni, bottone secondario.
4. **3% bianco**: schede e accenti sul blu notte.
5. **Stati**: verde `#1FB25A`, giallo `#FFC21A`, rosso `#E8382E`, con testo nero. La scheda del cambio non è più tutta colorata: lo stato è nel semaforo e nell'etichetta.
6. **Tema scuro**: stessa palette, con le tonalità più scure del blu notte (`#071538`, `#0C2561`); i bottoni principali diventano azzurri.
7. **Icona**: omino bianco su blu notte. Chi ha già l'app sulla schermata Home deve toglierla e aggiungerla di nuovo.

### H37. Ritocchi alla palette (30 dicembre 2026)

1. **Schermata con l'omino che insegue il treno**: tolta. Le pagine si aprono subito. Resta l'ingresso con i due treni (H31).
2. **Barra in basso**: vetro chiaro sfocato; solo la voce selezionata è colorata, simbolo compreso. Colori in `app/app.css`: `--vetro-schede`, `--tab`, `--tab-scelta`, `--fondo-tab`.
3. **Riquadro del cambio**: di nuovo tutto verde, giallo o rosso (sostituisce la regola del punto 5 di H36). Verde `#1C7F4A` e rosso `#C5342F` sono più profondi di quelli delle etichette, così il testo bianco si legge.
4. **Tema scuro**: sfondo quasi nero e schede grigio antracite; l'azzurro resta solo su bottoni, percorso e voci scelte (sostituisce il punto 6 di H36).

### H38. Aspetto di vetro (30 dicembre 2026)

Scelto da Stefano con le prove a schermo in `palette/`. Contenuti e funzioni non cambiano. Quasi tutto sta in `app/vetro.css`, che si carica dopo `app.css`.

1. **Sfondo**: aloni sfumati, solo blu della palette. Verde, giallo e rosso restano riservati al semaforo.
2. **Schede**: semitrasparenti. Quelle che stanno sopra ad altro contenuto (fogli dal basso, messaggi, guida) restano piene, per leggerle bene.
3. **Azzurro**: `#B0C9FE` al posto di `#6192FC`. Nel tema chiaro la barra della tratta, i puntini, le voci scelte e "Aggiungi un viaggio" sono blu notte `#11358B`, perché l'azzurro non si staccava dallo sfondo.
4. **Barra in basso**: un solo strato sfocato, pillola semplice e icona piena sulla voce scelta (`ICONE_PIENE` in `app.js`).
5. **Riquadro del cambio**: vetro verde, giallo o rosso con un cerchio dello stesso colore sfocato all'interno, in basso a sinistra. Il semaforino ha il fondo bianco.
6. **Rosso nel tema scuro**: più acceso.
7. **Accessibilità**: con "Contrasto" attivo, o se il telefono chiede meno trasparenze, le schede tornano piene.
8. **Per tornare alla grafica di prima**: annullare la pull request di questo passo (Revert). La versione precedente è il commit `fd6ec59`.

### H39. Semafori meno accesi (30 dicembre 2026)

Verde più spento, giallo e rosso un po' meno accesi, nel riquadro del cambio, nel semaforino, nell'indice di tranquillità e nei bottoni del capotreno. I colori sono in `app/vetro.css`: `--verde`, `--giallo`, `--rosso`, `--k-…` (tinta del vetro) e `--c-…` (cerchio). Il rosso delle scritte non cambia.

### H40. Capotreno più leggibile e icona di vetro (30 dicembre 2026)

1. **"A bordo"**: sono colorate solo le stazioni con richieste; quelle a zero sono schede di vetro. I numeri delle richieste hanno i colori invertiti rispetto al riquadro, mai bianco su azzurro.
2. **"Il mio treno"**: le coincidenze con richieste sono schede azzurre piene, anche da chiuse; le altre restano di vetro. Dentro, il riquadro con almeno una richiesta è blu notte, quello a zero ha solo il contorno.
3. **Dove si cambia**: in fondo a `app/vetro.css`; le classi `con-r` e `senza-r` le mette `app/app.js`.
4. **Icona dell'app**: fondo blu sfumato, riflesso e bordo luminoso, senza cerchi (`app/icone/`). Sull'iPhone l'icona già installata non cambia da sola: bisogna togliere l'app dalla Home e aggiungerla di nuovo, e si perdono i viaggi salvati e l'accesso.

### H41. "I miei viaggi": pulsanti tondi (30 dicembre 2026)

Le schede "Prossimi viaggi" e "Prove di ritardo", "Aggiungi un viaggio" e, a pagina vuota, "Cerca un viaggio" hanno la forma del pulsante "Partenza" della Home. Colori e funzioni non cambiano. Le regole sono in fondo a `app/vetro.css`.

### H42. Foto nuova per Ferrara (31 dicembre 2026)

La foto della stazione di Ferrara è quella data da Stefano, salvata in `app/stazioni/ferrara.jpg`: si vede anche senza rete. Il credito della foto precedente (Wikimedia) è stato tolto, perché non vale per questa. Per scrivere l'autore: aggiungere `foto_crediti: 'Foto: Nome Cognome'` alla stazione in `app/dati.js`.
