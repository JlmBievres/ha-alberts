"""Écran Températures : températures et humidités des pièces et de dehors, avec historique.

Lecture seule. L'historique vient des statistiques longue durée de Home Assistant
(recorder/statistics_during_period : moyenne, minimum et maximum), sans InfluxDB :
  - 24 h     : statistiques 5 minutes (gardées 10 jours par HA) ;
  - 7 jours  : statistiques horaires ;
  - 30 jours : statistiques par jour ;
  - 12 mois  : statistiques par semaine.
Les capteurs sont ceux d'entities.yaml (pièce.temperature / pièce.humidite, meteo.temperature_exterieure /
meteo.humidite_exterieure). Les requêtes passent par la même file d'attente que l'écran Énergie
(un seul calcul de statistiques à la fois), avec cache et pause après échec.
"""
import time
from datetime import date, timedelta

import ha
import maison
import energie

# période -> (nombre de jours, pas des statistiques, durée du cache en secondes)
PERIODES = {"24h": (1, "5minute", 300), "7j": (7, "hour", 600), "30j": (30, "day", 1800), "12m": (365, "week", 3600)}
PAR_DEFAUT = "7j"
# Niveau de chaque pièce si entities.yaml ne le donne pas (champ « niveau »)
NIVEAUX = {"entree": "Rez-de-chaussée", "atelier": "Rez-de-chaussée", "sdb": "Rez-de-chaussée", "salon": "Rez-de-chaussée",
           "sejour": "Étage", "douche": "Étage", "meije": "Étage", "ecrins": "Étage", "refuge": "Étage"}
ORDRE_NIVEAUX = ["Rez-de-chaussée", "Étage"]
MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]
MOIS_C = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."]
JOURS = ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."]

_CACHE = {}       # clé -> (horodatage, durée, résultat)
_ECHECS = {}      # clé -> horodatage du dernier échec


def periode_valide(p):
    return p if p in PERIODES else PAR_DEFAUT


def capteurs(CFG):
    """Pièces mesurées (dans l'ordre d'entities.yaml) et capteur extérieur."""
    pieces = []
    for p in CFG["pieces"]:
        if p.get("masquer_temperatures") or not (p.get("temperature") or p.get("humidite")):
            continue
        pieces.append({"id": p["id"], "nom": p["nom"], "niveau": p.get("niveau") or NIVEAUX.get(p["id"], "Autres pièces"),
                       "t": p.get("temperature"), "h": p.get("humidite")})
    m = CFG.get("meteo") or {}
    ext = {"id": "exterieur", "nom": "Dehors", "niveau": "Dehors",
           "t": m.get("temperature_exterieure"), "h": m.get("humidite_exterieure")}
    return pieces, (ext if ext["t"] or ext["h"] else None)


def _fenetre(periode, fin):
    """Début et fin de la période : elle se termine à la fin du jour « fin » (au plus tard maintenant)."""
    now = maison.maintenant()
    j0 = now.replace(hour=0, minute=0, second=0, microsecond=0)
    try:
        jf = date.fromisoformat(fin) if fin else j0.date()
    except ValueError:
        jf = j0.date()
    jf = max(min(jf, j0.date()), j0.date() - timedelta(days=800))
    dfin = min(j0 + timedelta(days=1 + (jf - j0.date()).days), now)
    debut = dfin - timedelta(days=PERIODES[periode][0])
    return debut, dfin, jf, now


def _requetes(reqs):
    if maison.DEMO:
        import demo
        return [demo.stats(q["statistic_ids"], maison._instant(q["start_time"]), maison._instant(q["end_time"]), q["period"], q["types"])
                for q in reqs]
    return ha.ws_requetes(reqs, timeout=90)


def _avec_verrou(cle, duree, calcul):
    """Cache, pause de 2 minutes après un échec, et un seul calcul de statistiques à la fois
    (verrou partagé avec l'écran Énergie : ces requêtes chargent beaucoup le Pi)."""
    v = _CACHE.get(cle)
    if v and time.time() - v[0] < v[1]:
        return v[2]
    if time.time() - _ECHECS.get(cle, 0) < 120:
        raise RuntimeError("dernier calcul en échec, nouvel essai dans 2 minutes")
    if not energie._VERROU.acquire(timeout=100):
        raise RuntimeError("calcul déjà en cours")
    try:
        v = _CACHE.get(cle)
        if v and time.time() - v[0] < v[1]:
            return v[2]
        r = calcul()
    except Exception:
        _ECHECS[cle] = time.time()
        raise
    finally:
        energie._VERROU.release()
    if len(_CACHE) > 60:
        _CACHE.clear()
    _CACHE[cle] = (time.time(), duree, r)
    _ECHECS.pop(cle, None)
    return r


def _nombre(x):
    try:
        v = float(x)
        return v if v == v else None
    except (TypeError, ValueError):
        return None


def _serie(rows, debut, dfin):
    """Lignes de statistiques -> [[position 0..1, moyenne, min, max], ...]."""
    tot = (dfin - debut).total_seconds() or 1
    out = []
    for x in rows or []:
        try:
            t = maison._instant(x["start"])
        except (KeyError, TypeError, ValueError):
            continue
        moy = _nombre(x.get("mean"))
        if moy is None:
            continue
        mn, mx = _nombre(x.get("min")), _nombre(x.get("max"))
        out.append([round(max(0.0, min(1.0, (t - debut).total_seconds() / tot)), 4), round(moy, 2),
                    round(mn if mn is not None else moy, 2), round(mx if mx is not None else moy, 2)])
    return out


def _resume(serie):
    if not serie:
        return None
    return {"min": round(min(s[2] for s in serie), 1), "max": round(max(s[3] for s in serie), 1),
            "moy": round(sum(s[1] for s in serie) / len(serie), 1)}


def _axe(periode, debut, dfin):
    """Repères de l'axe horizontal : [{x: 0..1, lab}]."""
    tot = (dfin - debut).total_seconds() or 1
    pos = lambda t: round((t - debut).total_seconds() / tot, 4)
    out = []
    if periode == "24h":
        t = debut.replace(minute=0, second=0, microsecond=0) + timedelta(hours=1)
        while t < dfin:
            if t.hour % 4 == 0:
                out.append({"x": pos(t), "lab": f"{t.hour} h"})
            t += timedelta(hours=1)
    elif periode == "7j":
        t = debut.replace(hour=12, minute=0, second=0, microsecond=0)
        while t < dfin:
            if t > debut:
                out.append({"x": pos(t), "lab": f"{maison.JOURS[t.weekday()]} {t.day}"})
            t += timedelta(days=1)
    elif periode == "30j":
        t = debut.replace(hour=0, minute=0, second=0, microsecond=0) + timedelta(days=1)
        i = 0
        while t < dfin:
            if i % 5 == 0:
                out.append({"x": pos(t), "lab": f"{t.day} {MOIS_C[t.month - 1]}"})
            t += timedelta(days=1); i += 1
    else:
        t = debut.replace(day=15, hour=0, minute=0, second=0, microsecond=0)
        while t < dfin:
            if t > debut:
                out.append({"x": pos(t), "lab": MOIS_C[t.month - 1].capitalize()})
            t = (t + timedelta(days=32)).replace(day=15)
    return out


def _long(d):
    return f"{JOURS[d.weekday()]} {d.day} {MOIS_C[d.month - 1]}"


def historique(CFG, periode, fin=None):
    """Séries de toutes les pièces et de dehors sur la période (mis en cache)."""
    periode = periode_valide(periode)
    debut, dfin, jf, now = _fenetre(periode, fin)
    pieces, ext = capteurs(CFG)
    tous = pieces + ([ext] if ext else [])
    ids = sorted({e for c in tous for e in (c["t"], c["h"]) if e})
    _, pas, duree = PERIODES[periode]
    if jf < now.date():
        duree = 86400                                  # période passée : ne change plus
    cle = f"{periode}/{jf.isoformat()}/{'|'.join(ids)}"

    def calcul():
        r = _requetes([{"type": "recorder/statistics_during_period", "start_time": debut.isoformat(), "end_time": dfin.isoformat(),
                        "statistic_ids": ids, "period": pas, "types": ["mean", "min", "max"]}])[0]
        if isinstance(r, dict) and r.get("erreur"):
            raise RuntimeError(r["erreur"])
        r = r or {}
        sortie = []
        for c in tous:
            st, sh = _serie(r.get(c["t"]), debut, dfin), _serie(r.get(c["h"]), debut, dfin)
            sortie.append({"id": c["id"], "nom": c["nom"], "niveau": c["niveau"], "t": st, "h": sh,
                           "rt": _resume(st), "rh": _resume(sh)})
        fin_lib = dfin - timedelta(seconds=1)
        lib = (f"Du {_long(debut)} à {debut.hour} h au {_long(fin_lib)} à {dfin.hour} h" if periode == "24h"
               else f"Du {_long(debut)} {debut.year} au {_long(fin_lib)} {fin_lib.year}" if periode == "12m"
               else f"Du {_long(debut)} au {_long(fin_lib)}")
        return {"periode": periode, "fin": jf.isoformat(), "aujourdhui": now.date().isoformat(), "pas": pas,
                "lib": lib + (" · moyennes par semaine" if periode == "12m" else " · moyennes par jour" if periode == "30j" else ""),
                "axe": _axe(periode, debut, dfin), "series": sortie, "calcule": now.strftime("%H:%M")}

    return _avec_verrou(cle, duree, calcul)


def _actuel(c):
    return {"t_now": maison.num(c["t"]) if c.get("t") else None, "h_now": maison.num(c["h"]) if c.get("h") else None}


def temperatures(CFG, periode=None, fin=None):
    """Vue d'ensemble : historique (cache) + valeurs en ce moment (toujours fraîches)."""
    H = historique(CFG, periode, fin)
    pieces, ext = capteurs(CFG)
    par_id = {c["id"]: c for c in pieces + ([ext] if ext else [])}
    series = [dict(s, **_actuel(par_id.get(s["id"], {}))) for s in H["series"]]
    return dict(H, series=series, niveaux=ORDRE_NIVEAUX + sorted({c["niveau"] for c in pieces} - set(ORDRE_NIVEAUX)))


def piece(CFG, pid, periode=None, mois=None):
    """Détail d'une pièce : courbes de la période (avec dehors) et calendrier du mois (min, max, humidité moyenne par jour)."""
    pieces, ext = capteurs(CFG)
    c = next((x for x in pieces if x["id"] == pid), None)
    if not c:
        return None
    periode = periode_valide(periode)
    H = historique(CFG, periode)
    s = next((x for x in H["series"] if x["id"] == pid), None) or {"t": [], "h": [], "rt": None, "rh": None}
    e = next((x for x in H["series"] if x["id"] == "exterieur"), None)

    now = maison.maintenant()
    j0 = now.replace(hour=0, minute=0, second=0, microsecond=0)
    try:
        a, m = (int(x) for x in (mois or "").split("-"))
        debm = j0.replace(year=a, month=m, day=1)
    except ValueError:
        debm = j0.replace(day=1)
    if debm > j0:
        debm = j0.replace(day=1)
    finm = (debm + timedelta(days=32)).replace(day=1)
    passe = finm <= j0
    ids = [x for x in (c["t"], c["h"]) if x]

    def calcul():
        r = _requetes([{"type": "recorder/statistics_during_period", "start_time": debm.isoformat(), "end_time": min(finm, now).isoformat(),
                        "statistic_ids": ids, "period": "day", "types": ["mean", "min", "max"]}])[0]
        if isinstance(r, dict) and r.get("erreur"):
            raise RuntimeError(r["erreur"])
        jours = {}
        for eid, k in ((c["t"], "t"), (c["h"], "h")):
            for x in (r or {}).get(eid) or []:
                try:
                    t = maison._instant(x["start"])
                    if t >= finm:      # Home Assistant renvoie aussi le 1er du mois suivant
                        continue
                    d = t.day
                except (KeyError, TypeError, ValueError):
                    continue
                j = jours.setdefault(d, {})
                if k == "t":
                    j["tmin"], j["tmax"] = _nombre(x.get("min")), _nombre(x.get("max"))
                else:
                    j["hmoy"] = _nombre(x.get("mean"))
        n = (finm - debm).days
        return [({k: (round(v, 1) if k != "hmoy" else round(v)) for k, v in jours[d].items() if v is not None} if d in jours else None)
                for d in range(1, n + 1)]

    cal = _avec_verrou(f"cal/{pid}/{debm:%Y-%m}", 86400 if passe else 600, calcul)
    connus = [(i + 1, j) for i, j in enumerate(cal) if j]
    extreme = lambda k, f: (lambda r: r and {"jour": r[0], "v": r[1][k]})(f(((d, j) for d, j in connus if k in j), key=lambda x: x[1][k], default=None))
    prec = (debm - timedelta(days=1)).replace(day=1)
    return {"id": pid, "nom": c["nom"], "niveau": c["niveau"], "periode": periode, "lib": H["lib"], "axe": H["axe"],
            "t": s["t"], "h": s["h"], "rt": s["rt"], "rh": s["rh"], "ext": e["t"] if e else [],
            **_actuel(c), "ext_now": maison.num(ext["t"]) if ext and ext.get("t") else None,
            "cal": {"jours": cal, "premier": debm.weekday(), "mois": f"{debm:%Y-%m}", "mois_lib": f"{MOIS[debm.month - 1].capitalize()} {debm.year}",
                    "prec": f"{prec:%Y-%m}", "suiv": None if not passe else f"{finm:%Y-%m}", "aujourdhui": now.day if not passe else None,
                    "froid": extreme("tmin", min), "chaud": extreme("tmax", max), "humide": extreme("hmoy", max)},
            "calcule": now.strftime("%H:%M")}


def resume(CFG, pid):
    """Carte « Températures » d'une page de pièce : en ce moment, et les 7 derniers jours
    (moyenne, min, max, courbe). Réutilise l'historique 7 jours de l'écran Températures (même cache)."""
    pieces, ext = capteurs(CFG)
    c = next((x for x in pieces if x["id"] == pid), None)
    if not c:
        return None
    H = historique(CFG, "7j")
    s = next((x for x in H["series"] if x["id"] == pid), None) or {"t": [], "rt": None, "rh": None}
    t = s["t"]
    if len(t) > 84:                                   # une valeur toutes les 2 heures suffit pour la petite courbe
        t = [t[round(i * (len(t) - 1) / 83)] for i in range(84)]
    return {"id": pid, "nom": c["nom"], "t": [[p[0], p[1]] for p in t], "rt": s["rt"], "rh": s["rh"], "axe": H["axe"],
            **_actuel(c), "ext_now": maison.num(ext["t"]) if ext and ext.get("t") else None, "calcule": H["calcule"]}
