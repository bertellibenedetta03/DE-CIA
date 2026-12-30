"""DE CIA · Coincidenze del treno del capotreno (app/coincidenze-ct.js).

Per ogni stazione di cambio del treno 16955 scrive i treni veri che partono entro 60 minuti
dal suo orario, con i giorni in cui circolano. I dati sono gli stessi di aggiorna_orari.py
(orario ufficiale Trenitalia, GTFS). Italo e gli altri operatori non sono in questi dati.

Uso (dopo aver scaricato e aperto il GTFS, vedi aggiorna_orari.py):
  python3 scripts/aggiorna_coincidenze.py gtfs app/coincidenze-ct.js
"""
import collections
import json
import os
import sys

from aggiorna_orari import bel_nome, leggi, minuti

TRENO = '16955'
FINESTRA = 60
# Stazioni di cambio: codice nei dati Trenitalia → nome usato dall'app
CAMBI = {'830002336': 'Mantova', '830002366': 'Legnago', '830005703': 'Monselice',
         '830002581': 'Padova', '830002589': 'Venezia Mestre'}


def main(cartella, uscita):
    nomi = {r['stop_id']: bel_nome(r['stop_name']) for r in leggi(cartella, 'stops.txt')}
    categorie = {r['route_id']: r['route_short_name'] for r in leggi(cartella, 'routes.txt')}
    corse = {r['trip_id']: r for r in leggi(cartella, 'trips.txt')}
    fermate = collections.defaultdict(list)
    for r in leggi(cartella, 'stop_times.txt'):
        fermate[r['trip_id']].append((int(r['stop_sequence']), r['stop_id'].split(':')[-1], r['stop_id'], r['arrival_time'], r['departure_time']))
    # Quando il treno del capotreno è in ogni stazione di cambio
    mio = {}
    for tid, f in fermate.items():
        if corse[tid]['trip_short_name'] == TRENO:
            for _, codice, _, arrivo, _ in f:
                if codice in CAMBI:
                    mio.setdefault(codice, set()).add(minuti(arrivo))
    assert set(mio) == set(CAMBI) and all(len(v) == 1 for v in mio.values()), mio
    servizi, stazioni = {}, {n: [] for n in CAMBI.values()}
    for tid, f in fermate.items():
        t = corse[tid]
        cat = categorie[t['route_id']]
        if cat == 'BUS' or t['trip_short_name'] == TRENO:
            continue
        f.sort()
        for k, (_, codice, _, _, partenza) in enumerate(f[:-1]):
            if codice not in CAMBI:
                continue
            ora, base = minuti(partenza), next(iter(mio[codice]))
            if base < ora <= base + FINESTRA:
                s = servizi.setdefault(t['service_id'], len(servizi))
                stazioni[CAMBI[codice]].append([t['trip_short_name'], cat, ora, nomi[f[-1][2]], s])
    cal = {}
    for r in leggi(cartella, 'calendar.txt'):
        if r['service_id'] in servizi:
            giorni = ''.join(r[d] for d in ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'])
            cal[r['service_id']] = [giorni, r['start_date'], r['end_date'], [], []]
    for r in leggi(cartella, 'calendar_dates.txt'):
        if r['service_id'] in servizi:
            cal.setdefault(r['service_id'], ['0000000', '', '', [], []])[3 if r['exception_type'] == '1' else 4].append(r['date'])
    elenco = [None] * len(servizi)
    for sid, i in servizi.items():
        g, dal, al, piu, meno = cal.get(sid, ['0000000', '', '', [], []])
        elenco[i] = [g, dal, al, ','.join(sorted(piu)), ','.join(sorted(meno))]
    for righe in stazioni.values():
        righe.sort(key=lambda x: (x[2], x[0]))
    info = next(leggi(cartella, 'feed_info.txt'))
    dati = {'treno': TRENO, 'versione': info['feed_version'], 'dal': info['feed_start_date'], 'al': info['feed_end_date'],
            'servizi': elenco, 'stazioni': stazioni}
    with open(uscita, 'w', encoding='utf-8') as f:
        f.write('// DE CIA · Coincidenze del treno 16955 in ogni stazione di cambio (FILE GENERATO: non modificarlo a mano).\n')
        f.write('// Creato da scripts/aggiorna_coincidenze.py con l\'orario ufficiale Trenitalia (dati aperti GTFS, CC BY 4.0).\n')
        f.write('// stazioni: [numero, categoria, partenza in minuti, destinazione, giorni di circolazione (servizi)].\n')
        f.write('window.COINCIDENZE_CT = ')
        json.dump(dati, f, separators=(',', ':'), ensure_ascii=False)
        f.write(';\n')
    print({k: len(v) for k, v in stazioni.items()}, os.path.getsize(uscita), 'byte', file=sys.stderr)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
