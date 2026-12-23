#!/usr/bin/env python3
"""Répartit les kWh qu'un radiateur a remontés d'un coup après un blocage de sa mesure (21/12/2026).

  python3 repartir_rattrapage.py                     aperçu, ne modifie rien
  python3 repartir_rattrapage.py appliquer           sauvegarde, demande confirmation, puis corrige
  python3 repartir_rattrapage.py annuler FICHIER     remet les valeurs sauvegardées

Seules les statistiques horaires situées entre le début du blocage et le saut sont réécrites :
le saut et tout ce qui le suit gardent leur cumul, donc aucun kWh n'est perdu.
Les valeurs réparties sont des estimations : elles suivent, heure par heure, les radiateurs dont la mesure
fonctionnait, plus les pics horaires du Linky les jours où ces radiateurs étaient à l'arrêt (essais de commande),
sans jamais dépasser la consommation Linky du jour.
Demande un jeton d'accès longue durée d'un compte administrateur (saisi à l'écran, jamais enregistré).
"""
import base64, getpass, json, os, socket, struct, sys, time
from datetime import datetime, timedelta, timezone
from urllib.parse import urlparse

RADIATEURS = {f"sensor.convecteur_{c}_consommation": n for c, n in (
    ("entree_bas", "Entrée basse"), ("sdb_cave", "SDB cave"), ("ecrins", "Écrins"),
    ("atelier", "Atelier"), ("chambre_meije", "Meije"), ("refuge", "Refuge"))}
PARIS = timezone(timedelta(hours=1))      # heure d'hiver : toute la période est après le 25/10/2026
RECHERCHE = datetime(2026, 12, 19, tzinfo=PARIS), datetime(2026, 12, 23, tzinfo=PARIS)
DEBUT_MAX = datetime(2026, 11, 1, tzinfo=PARIS)
SAUT_MIN = 4.0        # kWh en une heure : impossible pour un seul radiateur
FIGE = 0.02           # kWh en une heure : en dessous, le compteur est considéré comme figé
PIC = 0.3            # kWh en une heure au-dessus du fond du jour : essai de radiateur probable
DOSSIER = "/share" if os.path.isdir("/share") else "."


class HA:
    """Client WebSocket minimal de Home Assistant (bibliothèque standard)."""

    def __init__(self, url, jeton):
        u = urlparse(url)
        self.s = socket.create_connection((u.hostname, u.port or 8123), timeout=120)
        cle = base64.b64encode(os.urandom(16)).decode()
        self.s.sendall((f"GET /api/websocket HTTP/1.1\r\nHost: {u.hostname}:{u.port or 8123}\r\nUpgrade: websocket\r\n"
                        f"Connection: Upgrade\r\nSec-WebSocket-Key: {cle}\r\nSec-WebSocket-Version: 13\r\n\r\n").encode())
        tete = b""
        while b"\r\n\r\n" not in tete:
            bloc = self.s.recv(1024)
            if not bloc:
                raise ConnectionError("connexion fermée par Home Assistant")
            tete += bloc
        ligne, self.reste = tete.split(b"\r\n")[0], tete.split(b"\r\n\r\n", 1)[1]
        if b" 101 " not in ligne:
            raise ConnectionError(ligne.decode(errors="replace"))
        self.n = 0
        self._recevoir()
        self._envoyer({"type": "auth", "access_token": jeton})
        if self._recevoir().get("type") != "auth_ok":
            raise PermissionError("jeton refusé par Home Assistant")

    def _lire(self, n):
        while len(self.reste) < n:
            bloc = self.s.recv(65536)
            if not bloc:
                raise ConnectionError("connexion fermée par Home Assistant")
            self.reste += bloc
        d, self.reste = self.reste[:n], self.reste[n:]
        return d

    def _trame(self, op, data):
        n, m = len(data), os.urandom(4)
        t = bytes([0x80 | op]) + (bytes([0x80 | n]) if n < 126 else bytes([0xFE]) + struct.pack(">H", n) if n < 65536
                                  else bytes([0xFF]) + struct.pack(">Q", n))
        self.s.sendall(t + m + bytes(b ^ m[i % 4] for i, b in enumerate(data)))

    def _envoyer(self, obj):
        self._trame(1, json.dumps(obj).encode())

    def _recevoir(self):
        tout = b""
        while True:
            b1, b2 = self._lire(2)
            n = b2 & 0x7F
            n = struct.unpack(">H", self._lire(2))[0] if n == 126 else struct.unpack(">Q", self._lire(8))[0] if n == 127 else n
            data, op = self._lire(n), b1 & 0x0F
            if op == 9:
                self._trame(10, data)
            elif op == 8:
                raise ConnectionError("connexion fermée par Home Assistant")
            elif op in (0, 1):
                tout += data
                if b1 & 0x80:
                    return json.loads(tout)

    def demander(self, **q):
        self.n += 1
        self._envoyer(dict(q, id=self.n))
        while True:
            m = self._recevoir()
            if m.get("id") == self.n and m.get("type") == "result":
                if not m.get("success"):
                    raise RuntimeError(f"{q['type']} : {m.get('error')}")
                return m.get("result")


def quand(x):
    return datetime.fromtimestamp(x["start"] / 1000, PARIS)


def lire(ha, ids, deb, fin, periode="hour"):
    r = ha.demander(type="recorder/statistics_during_period", start_time=deb.isoformat(), end_time=fin.isoformat(),
                    statistic_ids=ids, period=periode, types=["change", "state", "sum"], units={"energy": "kWh"})
    return {i: [x for x in r.get(i, []) if quand(x) < fin] for i in ids}


def analyser(ha):
    """-> liste de corrections {id, nom, saut, kwh, lignes (index du saut exclu), jours, nouveau}, et tableau par jour."""
    liste = ha.demander(type="recorder/list_statistic_ids", statistic_type="sum")
    connus = {s["statistic_id"] for s in liste}
    linky = sorted(i for i in connus if i.startswith("linky:") and "prod" not in i)
    if not linky:
        raise RuntimeError("statistique Linky introuvable")
    rads = [i for i in RADIATEURS if i in connus]
    H = lire(ha, rads, DEBUT_MAX, RECHERCHE[1])
    L = {quand(x).date(): x.get("change") or 0 for x in lire(ha, linky[:1], DEBUT_MAX, RECHERCHE[1], "day")[linky[0]]}
    corr = []
    for i in rads:
        lignes = H[i]
        sauts = [k for k, x in enumerate(lignes) if RECHERCHE[0] <= quand(x) and (x.get("change") or 0) > SAUT_MIN and k > 0]
        if not sauts:
            continue
        if len(sauts) > 1:
            print(f"Attention, {RADIATEURS[i]} : {len(sauts)} sauts, seul le plus grand est traité.")
        k = max(sauts, key=lambda k: lignes[k]["change"])
        normal = min(2.0, (lignes[k + 1].get("change") or 0) if k + 1 < len(lignes) else 0)   # vraie conso de cette heure-là
        d = k
        while d > 0 and (lignes[d - 1].get("change") or 0) < FIGE:
            d -= 1
        if d == k:
            print(f"{RADIATEURS[i]} : saut trouvé, mais aucun blocage avant : ignoré.")
            continue
        corr.append({"id": i, "nom": RADIATEURS[i], "saut": quand(lignes[k]), "depuis": quand(lignes[d]),
                     "kwh": lignes[k]["change"] - normal, "lignes": lignes[d:k]})
    # place disponible par jour : Linky moins le chauffage déjà mesuré (hors sauts)
    deja = {}
    for i in rads:
        for x in H[i]:
            deja[quand(x).date()] = deja.get(quand(x).date(), 0) + (x.get("change") or 0)
    for c in corr:
        deja[c["saut"].date()] -= c["kwh"]
    if corr:
        place = {j: max(0, L[j] - deja.get(j, 0)) for j in L}
        malades, poids = {c["id"] for c in corr}, {}
        for i in rads:
            if i not in malades:
                for x in H[i]:
                    if (x.get("change") or 0) >= FIGE:
                        poids[x["start"]] = poids.get(x["start"], 0) + x["change"]
        # essais de commande maison vide : pics du Linky horaire, les jours où les radiateurs sains n'ont pas chauffé
        horaire, sain = {}, {}
        for x in lire(ha, linky[:1], min(c["depuis"] for c in corr), RECHERCHE[1])[linky[0]]:
            horaire.setdefault(quand(x).date(), []).append(x)
        for h, p in poids.items():
            j = quand({"start": h}).date()
            sain[j] = sain.get(j, 0) + p
        sans = [j for j in sorted(horaire) if len(horaire[j]) < 20]
        if sans:
            print(f"Linky sans détail horaire avant le {max(sans) + timedelta(days=1):%d/%m} : pas de recherche de pics sur ces jours.")
        for j, xs in sorted(horaire.items()):
            if len(xs) < 20 or sain.get(j, 0) >= 1:
                continue
            fond = sorted(x.get("change") or 0 for x in xs)[len(xs) // 2]
            for x in xs:
                e = (x.get("change") or 0) - fond
                if e >= PIC:
                    poids[x["start"]] = poids.get(x["start"], 0) + e
                    print(f"Pic Linky le {quand(x):%d/%m à %Hh} : {e:.1f} kWh au-dessus du fond, compté comme essai de radiateur")
        partager(corr, place, poids)
    return corr, L, deja


def partager(corr, place, poids):
    """Répartition par petits pas selon l'usage des radiateurs sains, tant qu'il reste de la place sous le Linky du jour."""
    reste, pas = dict(place), 400
    for c in corr:
        c["heures"] = {x["start"]: 0 for x in c["lignes"]}
    for _ in range(pas):
        for c in corr:
            q = c["kwh"] / pas
            ok = {h: poids[h] for h in c["heures"] if h in poids and reste.get(quand({"start": h}).date(), 0) > q}
            t = sum(ok.values())
            if not t:
                raise RuntimeError("pas assez de place sous le Linky pour répartir ces kWh : rien n'est proposé")
            for h, p in ok.items():
                c["heures"][h] += q * p / t
                reste[quand({"start": h}).date()] -= q * p / t
    for c in corr:
        c["jours"] = {}
        for h, v in c["heures"].items():
            j = quand({"start": h}).date()
            c["jours"][j] = c["jours"].get(j, 0) + v


def nouvelles(c):
    """Nouveaux cumuls des heures de blocage."""
    ajout, out = 0, []
    for x in c["lignes"]:
        ajout += c["heures"][x["start"]]
        out.append(dict(x, sum=x["sum"] + ajout))
    return out


def ecrire(ha, sid, lignes):
    m = ha.demander(type="recorder/get_statistics_metadata", statistic_ids=[sid])[0]
    f = {"kWh": 1, "Wh": 1000, "MWh": 0.001}[m["statistics_unit_of_measurement"]]
    ha.demander(type="recorder/import_statistics",
                metadata={"mean_type": m.get("mean_type", 0), "has_sum": True, "name": m.get("name"), "source": m["source"],
                          "statistic_id": sid, "unit_class": m.get("unit_class"), "unit_of_measurement": m["statistics_unit_of_measurement"]},
                stats=[{"start": quand(x).isoformat(), "sum": x["sum"] * f, **({"state": x["state"] * f} if x.get("state") is not None else {})}
                       for x in lignes])


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else "apercu"
    if mode not in ("apercu", "appliquer", "annuler") or (mode == "annuler" and len(sys.argv) < 3):
        return print(__doc__)
    url = os.environ.get("HA_URL", "http://homeassistant:8123")
    ha = HA(url, os.environ.get("HA_TOKEN") or getpass.getpass("Jeton Home Assistant (rien ne s'affiche) : ").strip())
    if mode == "annuler":
        with open(sys.argv[2]) as fic:
            for sid, lignes in json.load(fic).items():
                ecrire(ha, sid, lignes)
        return print("Anciennes valeurs remises.")
    corr, L, deja = analyser(ha)
    if not corr:
        return print("Aucun saut à répartir.")
    print()
    for c in corr:
        print(f"{c['nom']} : {c['kwh']:.1f} kWh, figé du {c['depuis']:%d/%m %Hh} au {c['saut']:%d/%m %Hh}")
    print("\nJour   Linky  avant  après   (chauffage, kWh) | détail ajouté : " + ", ".join(c["nom"] for c in corr))
    for j in sorted(L):
        a = sum(c["jours"].get(j, 0) for c in corr)
        saut = sum(c["kwh"] for c in corr if c["saut"].date() == j)
        if a >= 0.05 or saut:
            print(f"{j:%d/%m}  {L[j]:6.1f} {deja.get(j, 0) + saut:6.1f} {deja.get(j, 0) + a:6.1f}   | " + " ".join(f"{c['jours'].get(j, 0):5.1f}" for c in corr))
    print(f"\nTotal déplacé : {sum(c['kwh'] for c in corr):.1f} kWh, aucun perdu.")
    if mode == "apercu":
        return print("Aperçu seulement : rien n'a été modifié.")
    if input("Tapez OUI pour appliquer : ").strip() != "OUI":
        return print("Abandon : rien n'a été modifié.")
    fic = f"{DOSSIER}/stats_radiateurs_{datetime.now():%Y%m%d_%H%M%S}.json"
    with open(fic, "w") as f:
        json.dump({c["id"]: c["lignes"] for c in corr}, f)
    print(f"Anciennes valeurs : {fic}")
    for c in corr:
        ecrire(ha, c["id"], nouvelles(c))
    time.sleep(float(os.environ.get("ATTENTE", 10)))
    restants = analyser(ha)[0]
    print("À vérifier : un saut est encore visible, relancez l'aperçu dans une minute." if restants else "Fait et relu : plus aucun saut.")


if __name__ == "__main__":
    try:
        main()
    except (OSError, RuntimeError, PermissionError) as e:
        sys.exit(f"Arrêt : {e}")
