"""DE CIA · Aggiorna gli orari della tratta per l'app (app/orari-tratta.js).

Legge l'orario ufficiale Trenitalia in formato GTFS (dati aperti, licenza CC BY 4.0,
github.com/deryclem/trenitalia-gtfs) e tiene solo i treni che fermano nelle stazioni
scelte in STAZIONI. Per allargare l'app ad altre tratte (o a tutta Italia) basta
aggiungere qui i codici delle stazioni e rilanciare lo script.

Uso:
  git clone --depth 1 https://github.com/deryclem/trenitalia-gtfs.git
  unzip trenitalia-gtfs/gtfs-trenitalia.zip -d gtfs
  python3 scripts/aggiorna_orari.py gtfs app/orari-tratta.js
"""
import collections
import csv
import json
import os
import sys

# Codice della stazione nei dati Trenitalia → nome breve usato dall'app
STAZIONI = {'830002391': 'bevilacqua', '830005703': 'monselice', '830005712': 'ferrara'}

PICCOLE = {'di', 'del', 'della', 'in', 'al', 'sul', 'e', 'd'}
NOMI_SPECIALI = {'VENEZIA S.LUCIA': 'Venezia Santa Lucia', 'BOLOGNA C.LE': 'Bologna Centrale', 'MILANO C.LE': 'Milano Centrale',
                 'TERME EUGANEE-ABANO-MONTEGROTTO': 'Terme Euganee-Abano-Montegrotto', 'ROMA TERMINI': 'Roma Termini',
                 'S.PIETRO IN CASALE': 'San Pietro in Casale', 'S.ELENA-ESTE': "Sant'Elena-Este", 'BOSCHI S.ANNA': "Boschi Sant'Anna",
                 'FIRENZE S.MARIA NOVELLA': 'Firenze Santa Maria Novella', 'VILLA S.GIOVANNI': 'Villa San Giovanni',
                 "S.DONA' DI PIAVE": 'San Donà di Piave', "ARQUA'": 'Arquà Polesine', "FORLI'": 'Forlì', 'PC CANARO': 'Canaro',
                 'NA AFRAGOLA PES': 'Napoli Afragola', 'RIMINIFIERA': 'Rimini Fiera', "CASTEL D'ARIO": "Castel d'Ario"}


def bel_nome(n):
    if n in NOMI_SPECIALI:
        return NOMI_SPECIALI[n]
    parole = []
    for i, p in enumerate(n.lower().replace('c.le', 'centrale').split(' ')):
        p = '-'.join(x[:1].upper() + x[1:] for x in p.split('-'))
        p = "'".join(x[:1].upper() + x[1:] if j else x for j, x in enumerate(p.split("'")))
        parole.append(p.lower() if i and p.lower() in PICCOLE else p)
    return ' '.join(parole)


def leggi(cartella, nome):
    return csv.DictReader(open(os.path.join(cartella, nome), encoding='utf-8'))


def minuti(t):
    h, m, _ = t.split(':')
    return int(h) * 60 + int(m)


def main(cartella, uscita):
    nomi, coord = {}, {}
    for r in leggi(cartella, 'stops.txt'):
        if r['location_type'] == '0':
            nomi[r['stop_id']] = bel_nome(r['stop_name'])
        if r['stop_code'] in STAZIONI and r['location_type'] == '1':
            coord[STAZIONI[r['stop_code']]] = [float(r['stop_lat']), float(r['stop_lon'])]
    categorie = {r['route_id']: r['route_short_name'] for r in leggi(cartella, 'routes.txt')}
    corse_gtfs = {r['trip_id']: r for r in leggi(cartella, 'trips.txt')}
    fermate_di = collections.defaultdict(list)
    utili = set()
    for r in leggi(cartella, 'stop_times.txt'):
        fermate_di[r['trip_id']].append((int(r['stop_sequence']), r['stop_id'], r['arrival_time'], r['departure_time']))
        if r['stop_id'].split(':')[-1] in STAZIONI:
            utili.add(r['trip_id'])
    servizi, indice_nomi, corse = {}, {}, []

    def n_id(n):
        return indice_nomi.setdefault(n, len(indice_nomi))
    for tid in utili:
        t = corse_gtfs[tid]
        if categorie.get(t['route_id']) == 'BUS':
            continue
        servizi.setdefault(t['service_id'], len(servizi))
        f = [[n_id(nomi[s[1]]), minuti(s[2]), minuti(s[3])] for s in sorted(fermate_di[tid])]
        corse.append({'n': t['trip_short_name'], 'c': categorie[t['route_id']], 's': servizi[t['service_id']], 'f': f})
    cal = {}
    for r in leggi(cartella, 'calendar.txt'):
        if r['service_id'] in servizi:
            giorni = ''.join(r[d] for d in ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'])
            cal[r['service_id']] = [giorni, r['start_date'], r['end_date'], [], []]
    for r in leggi(cartella, 'calendar_dates.txt'):
        if r['service_id'] in servizi:
            c = cal.setdefault(r['service_id'], ['0000000', '', '', [], []])
            c[3 if r['exception_type'] == '1' else 4].append(r['date'])
    elenco_servizi = [None] * len(servizi)
    for sid, i in servizi.items():
        elenco_servizi[i] = cal.get(sid, ['0000000', '', '', [], []])
    for s in elenco_servizi:
        # date come differenza in giorni non serve: le teniamo come testo AAAAMMGG, compatte
        s[3] = ','.join(sorted(s[3]))
        s[4] = ','.join(sorted(s[4]))
    corse.sort(key=lambda c: (c['f'][0][2], c['n']))
    elenco_nomi = [None] * len(indice_nomi)
    for n, i in indice_nomi.items():
        elenco_nomi[i] = n
    info = next(leggi(cartella, 'feed_info.txt'))
    dati = {
        'fonte': 'Orario ufficiale Trenitalia (dati aperti GTFS, CC BY 4.0, github.com/deryclem/trenitalia-gtfs)',
        'versione': info['feed_version'], 'dal': info['feed_start_date'], 'al': info['feed_end_date'],
        'coord': coord, 'nomi': elenco_nomi, 'servizi': elenco_servizi, 'corse': corse,
    }
    with open(uscita, 'w', encoding='utf-8') as f:
        f.write('// DE CIA · Orari dei treni della tratta (FILE GENERATO: non modificarlo a mano).\n')
        f.write('// Creato da scripts/aggiorna_orari.py con l\'orario ufficiale Trenitalia (dati aperti GTFS, CC BY 4.0).\n')
        f.write('// corse: n = numero, c = categoria, s = giorni di circolazione (servizi), f = [stazione, arrivo, partenza] in minuti.\n')
        f.write('window.ORARI = ')
        json.dump(dati, f, separators=(',', ':'), ensure_ascii=False)
        f.write(';\n')
    print(len(corse), 'treni,', os.path.getsize(uscita), 'byte', file=sys.stderr)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
