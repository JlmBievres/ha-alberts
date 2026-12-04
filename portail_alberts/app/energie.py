"""Écran Énergie : compteur Linky (via l'application HA Linky) et radiateurs pilotés.

- Toute la maison : statistique longue durée importée par HA Linky (ex. « linky:<PRM> »), en Wh,
  données de la veille transmises chaque matin par Enedis. Le PRM n'est jamais écrit dans le dépôt :
  la statistique est trouvée automatiquement, ou donnée par l'option « linky_statistique » de l'application.
- Chauffage électrique : compteurs kWh des convecteurs (entities.yaml, convecteur.consommation).
Tout est lu en lecture seule par les statistiques de Home Assistant (recorder/statistics_during_period).
"""
import threading, time
from datetime import timedelta

import ha
import maison
from guide import options

PERIODES = {"j7": ("7 jours", "7 jours"), "j30": ("30 jours", "30 jours"), "m12": ("12 mois", "12 mois")}
MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."]
_CACHE = {}            # periode -> (horodatage, résultat)
_LINKY = {"id": None, "t": 0}
_ACCUEIL = {"en_cours": False}


def _requetes(reqs):
    if maison.DEMO:
        import demo
        out = []
        for q in reqs:
            if q["type"] == "recorder/list_statistic_ids":
                out.append([{"statistic_id": "linky:00000000000000", "source": "linky"}])
            else:
                deb = maison._instant(q["start_time"])
                fin = maison._instant(q["end_time"])
                out.append(demo.stats(q["statistic_ids"], deb, fin, q["period"], ["change"]))
        return out
    return ha.ws_requetes(reqs)


def statistique_linky():
    """Identifiant de la statistique Linky : option de l'application, sinon recherche automatique (1 fois par heure)."""
    o = (options().get("linky_statistique") or "").strip()
    if o:
        return o
    if _LINKY["id"] is None or time.time() - _LINKY["t"] > 3600:
        try:
            r = _requetes([{"type": "recorder/list_statistic_ids", "statistic_type": "sum"}])[0] or []
            ids = sorted(s["statistic_id"] for s in r if isinstance(s, dict) and str(s.get("statistic_id", "")).startswith("linky:")
                         and "prod" not in s["statistic_id"])
            _LINKY["id"] = ids[0] if ids else ""
        except Exception as exc:
            print(f"Recherche de la statistique Linky impossible : {exc}", flush=True)
            _LINKY["id"] = ""
        _LINKY["t"] = time.time()
    return _LINKY["id"] or None


def radiateurs(CFG):
    return [(p["nom"], (p.get("convecteur") or {}).get("consommation")) for p in CFG["pieces"]
            if (p.get("convecteur") or {}).get("consommation")]


def _par_cle(rows, cle):
    out = {}
    for x in rows or []:
        k = cle(maison._instant(x["start"]))
        out[k] = out.get(k, 0) + (x.get("change") or 0)
    return out


def calculer(CFG, periode):
    if periode not in PERIODES:
        periode = "j7"
    now = maison.maintenant()
    j0 = now.replace(hour=0, minute=0, second=0, microsecond=0)
    if periode == "m12":
        m = j0.replace(day=1)
        for _ in range(11):
            m = (m - timedelta(days=1)).replace(day=1)
        debut, fin, pas = m, now, "month"
        cles, d = [], m
        while d <= now:
            cles.append((d.year, d.month))
            d = (d + timedelta(days=32)).replace(day=1)
        cle = lambda t: (t.year, t.month)
        lab = lambda k: MOIS[k[1] - 1]
    else:
        n = 7 if periode == "j7" else 30
        debut, fin, pas = j0 - timedelta(days=n), j0, "day"
        cles = [(debut + timedelta(days=i)).date() for i in range(n)]
        cle = lambda t: t.date()
        lab = lambda k: (maison.JOURS[k.weekday()] + f" {k.day}") if n == 7 else f"{k.day}/{k.month}"
    rads = radiateurs(CFG)
    lid = statistique_linky()
    ids = [i for _, i in rads] + ([lid] if lid else [])
    q = lambda deb, fi, p: {"type": "recorder/statistics_during_period", "start_time": deb.isoformat(), "end_time": fi.isoformat(),
                             "statistic_ids": ids, "period": p, "types": ["change"], "units": {"energy": "kWh"}}
    r_per, r_hier, r_auj = _requetes([q(debut, fin, pas), q(j0 - timedelta(days=7), j0, "day"), q(j0, now, "hour")])
    for r in (r_per, r_hier, r_auj):
        if isinstance(r, dict) and r.get("erreur"):
            raise RuntimeError(r["erreur"])
    tot = _par_cle((r_per or {}).get(lid), cle) if lid else {}
    par_rad = {i: _par_cle((r_per or {}).get(i), cle) for _, i in rads}
    ch = {k: sum(par_rad[i].get(k, 0) for _, i in rads) for k in cles}
    jours = [{"lab": lab(k), "tot": None if k not in tot else round(tot[k], 2), "ch": round(ch[k], 2)} for k in cles]
    T = sum(v for v in tot.values()) if tot else None
    C = sum(ch.values())
    # Hier : dernier jour complet transmis par le Linky (sinon la veille, radiateurs seuls)
    t7 = _par_cle((r_hier or {}).get(lid), lambda t: t.date()) if lid else {}
    c7 = {}
    for _, i in rads:
        for k, v in _par_cle((r_hier or {}).get(i), lambda t: t.date()).items():
            c7[k] = c7.get(k, 0) + v
    jh = max(t7) if t7 else (j0 - timedelta(days=1)).date()
    ht, hc = t7.get(jh), c7.get(jh, 0)
    auj = sum(sum(x.get("change") or 0 for x in (r_auj or {}).get(i) or []) for _, i in rads)
    pct = lambda c, t: None if not t else f"{round(100 * c / t)} %"
    f1 = lambda x: None if x is None else maison.fmt(x, 1)
    return {"periode": periode, "lib": PERIODES[periode][1], "linky": bool(lid), "jours": jours,
            "total": f1(T), "chauffage": f1(C), "pct": pct(C, T),
            "rad": sorted([{"nom": nom, "kwh": round(sum(par_rad[i].values()), 1), "texte": f1(sum(par_rad[i].values()))}
                           for nom, i in rads], key=lambda x: -x["kwh"]),
            "hier": {"date": f"{maison.JOURS[jh.weekday()]} {jh.day}", "tot": f1(ht), "ch": f1(hc), "pct": pct(hc, ht)},
            "aujourdhui": f1(auj), "calcule": now.strftime("%H:%M")}


def energie(CFG, periode):
    """Résultat mis en cache 10 minutes par période."""
    v = _CACHE.get(periode)
    if v and time.time() - v[0] < 600:
        return v[1]
    r = calculer(CFG, periode)
    _CACHE[r["periode"]] = (time.time(), r)
    return r


def resume_accueil(CFG):
    """Énergie d'hier pour la tuile de l'accueil : jamais bloquant (calcul dans un fil séparé)."""
    v = _CACHE.get("j7")
    if (not v or time.time() - v[0] > 600) and not _ACCUEIL["en_cours"] and radiateurs(CFG):
        _ACCUEIL["en_cours"] = True

        def fil():
            try:
                energie(CFG, "j7")
            except Exception as exc:
                print(f"Énergie indisponible : {exc}", flush=True)
            finally:
                _ACCUEIL["en_cours"] = False
        threading.Thread(target=fil, daemon=True).start()
    return v[1]["hier"] if v else None
