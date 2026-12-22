"""Écran Énergie : compteur Linky (via l'application HA Linky) et radiateurs pilotés.

- Toute la maison : statistique longue durée importée par HA Linky (ex. « linky:<PRM> »), en Wh,
  données de la veille transmises chaque matin par Enedis. Le PRM n'est jamais écrit dans le dépôt :
  la statistique est trouvée automatiquement, ou donnée par l'option « linky_statistique » de l'application.
- Chauffage électrique : compteurs kWh des convecteurs (entities.yaml, convecteur.consommation).
Tout est lu en lecture seule par les statistiques de Home Assistant (recorder/statistics_during_period).
"""
import threading, time
from datetime import date, timedelta

import ha
import maison
from guide import options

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
    return ha.ws_requetes(reqs, timeout=90)   # statistiques : requêtes lentes sur le Pi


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


def appareils(CFG):
    """Appareils mesurés hors chauffage (ex. déshumidificateur) : (nom, statistique, pièce, id)."""
    return [(i["nom"], i["consommation"], p["id"], i["id"]) for p in CFG["pieces"] for i in p.get("infos") or []
            if i.get("consommation") and i.get("id")]


def piece_de(CFG, conso):
    return next((p["id"] for p in CFG["pieces"] if (p.get("convecteur") or {}).get("consommation") == conso), "")


def _par_cle(rows, cle, fin):
    """Variations cumulées par jour, avant « fin » : pour la période « day », Home Assistant arrondit la fin
    au jour suivant et renvoie donc un jour de trop quand on demande jusqu'à minuit."""
    out = {}
    for x in rows or []:
        t = maison._instant(x["start"])
        if t >= fin:
            continue
        k = cle(t)
        out[k] = out.get(k, 0) + (x.get("change") or 0)
    return out


def prix_kwh():
    try:
        return float(options().get("prix_kwh") or 0.237)
    except (TypeError, ValueError):
        return 0.237


def euros(kwh):
    return None if kwh is None else "≈ " + f"{kwh * prix_kwh():.2f}".replace(".", ",") + " €"


def calculer(CFG, fin=None, n=7):
    """Période de n jours (1 à 90) se terminant le jour « fin » (date ISO), au plus tard hier."""
    now = maison.maintenant()
    j0 = now.replace(hour=0, minute=0, second=0, microsecond=0)
    hier = (j0 - timedelta(days=1)).date()
    try:
        n = max(1, min(90, int(n)))
    except (TypeError, ValueError):
        n = 7
    try:
        jf = date.fromisoformat(fin) if fin else hier
    except ValueError:
        jf = hier
    jf = min(jf, hier)
    jf = max(jf, hier - timedelta(days=400))
    dfin = j0 - timedelta(days=(hier - jf).days)          # minuit qui suit le jour « fin »
    debut = dfin - timedelta(days=n)
    cles = [(debut + timedelta(days=i)).date() for i in range(n)]
    cle = lambda t: t.date()
    rads = radiateurs(CFG)
    lid = statistique_linky()
    apps = appareils(CFG)
    ids = [i for _, i in rads] + [a[1] for a in apps] + ([lid] if lid else [])
    q = lambda deb, fi, p: {"type": "recorder/statistics_during_period", "start_time": deb.isoformat(), "end_time": fi.isoformat(),
                             "statistic_ids": ids, "period": p, "types": ["change"], "units": {"energy": "kWh"}}
    r_per, r_auj = _requetes([q(debut, dfin, "day"), q(j0, now, "hour")])
    for r in (r_per, r_auj):
        if isinstance(r, dict) and r.get("erreur"):
            raise RuntimeError(r["erreur"])
    tot = _par_cle((r_per or {}).get(lid), cle, dfin) if lid else {}
    par_rad = {i: _par_cle((r_per or {}).get(i), cle, dfin) for _, i in rads}
    ch = {k: sum(par_rad[i].get(k, 0) for _, i in rads) for k in cles}
    lab = (lambda k: maison.JOURS[k.weekday()] + f" {k.day}") if n <= 10 else (lambda k: f"{k.day}/{k.month}")
    par_app = {a[1]: _par_cle((r_per or {}).get(a[1]), cle, dfin) for a in apps}
    ap = {k: sum(par_app[a[1]].get(k, 0) for a in apps) for k in cles}
    jours = [{"lab": lab(k), "tot": None if k not in tot else round(tot[k], 2), "ch": round(ch[k], 2), "ap": round(ap[k], 2)} for k in cles]
    T = sum(tot.values()) if tot else None
    C = sum(ch.values())
    jt, jc = tot.get(jf), ch.get(jf, 0)
    auj = sum(sum(x.get("change") or 0 for x in (r_auj or {}).get(i) or []) for _, i in rads)
    pct = lambda c, t: None if not t else f"{round(100 * c / t)} %"
    f1 = lambda x: None if x is None else maison.fmt(x, 1)
    long = lambda d: f"{maison.JOURS[d.weekday()].rstrip('.').lower()} {d.day} {MOIS[d.month - 1]}"
    deb_d = cles[0]
    return {"fin": jf.isoformat(), "n": n, "hier": hier.isoformat(), "linky": bool(lid), "jours": jours,
            "lib": ("le " + long(jf)) if n == 1 else f"les {n} jours du {long(deb_d)} au {long(jf)}",
            "jour_lib": "Hier" if jf == hier else "Le " + long(jf),
            "total": f1(T), "total_e": euros(T), "chauffage": f1(C), "chauffage_e": euros(C), "pct": pct(C, T),
            "jour": {"tot": f1(jt), "tot_e": euros(jt), "ch": f1(jc), "ch_e": euros(jc), "pct": pct(jc, jt)},
            "rad": sorted([{"nom": nom, "piece": piece_de(CFG, i), "kwh": round(sum(par_rad[i].values()), 1), "texte": f1(sum(par_rad[i].values()))}
                           for nom, i in rads], key=lambda x: -x["kwh"]),
            "app": [{"nom": nom, "piece": pid, "id": aid, "kwh": round(sum(par_app[i].values()), 1), "texte": f1(sum(par_app[i].values())),
                     "e": euros(sum(par_app[i].values())), "hier": f1(par_app[i].get(jf, 0)), "hier_e": euros(par_app[i].get(jf, 0))}
                    for nom, i, pid, aid in apps],
            "aujourdhui": f1(auj), "aujourdhui_e": euros(auj), "prix": f"{prix_kwh():.3f}".replace(".", ","),
            "calcule": now.strftime("%H:%M")}


_VERROU = threading.Lock()
_ECHECS = {}           # clé -> horodatage du dernier échec


def energie(CFG, fin=None, n=7):
    """Résultat mis en cache 10 minutes par couple (jour de fin, nombre de jours).
    Un seul calcul à la fois (les requêtes de statistiques chargent beaucoup le Pi), et après un échec
    on attend 2 minutes avant de réessayer, pour ne jamais saturer Home Assistant."""
    try:
        n = max(1, min(90, int(n)))
    except (TypeError, ValueError):
        n = 7
    cle = f"{fin or ''}/{n}"
    v = _CACHE.get(cle)
    if v and time.time() - v[0] < 600:
        return v[1]
    if time.time() - _ECHECS.get(cle, 0) < 120:
        raise RuntimeError("dernier calcul en échec, nouvel essai dans 2 minutes")
    if not _VERROU.acquire(timeout=100):
        raise RuntimeError("calcul déjà en cours")
    try:
        v = _CACHE.get(cle)
        if v and time.time() - v[0] < 600:
            return v[1]
        r = calculer(CFG, fin, n)
    except Exception:
        _ECHECS[cle] = time.time()
        raise
    finally:
        _VERROU.release()
    if len(_CACHE) > 50:
        _CACHE.clear()
    _CACHE[cle] = (time.time(), r)
    _ECHECS.pop(cle, None)
    return r


def resume_accueil(CFG):
    """Énergie d'hier pour la tuile de l'accueil : jamais bloquant (calcul dans un fil séparé)."""
    v = _CACHE.get("/7")
    if (not v or time.time() - v[0] > 600) and not _ACCUEIL["en_cours"] and radiateurs(CFG):
        _ACCUEIL["en_cours"] = True

        def fil():
            try:
                energie(CFG, None, 7)
            except Exception as exc:
                print(f"Énergie indisponible : {exc}", flush=True)
            finally:
                _ACCUEIL["en_cours"] = False
        threading.Thread(target=fil, daemon=True).start()
    if not v:
        return None
    r = v[1]
    # dernier jour transmis par le Linky (Enedis livre la veille le matin)
    j = next((x for x in reversed(r["jours"]) if x["tot"] is not None), None)
    if j is None:
        d = r["jours"][-1] if r["jours"] else None
        return d and {"date": d["lab"], "tot": None, "ch": maison.fmt(d["ch"], 1)}
    return {"date": j["lab"], "tot": maison.fmt(j["tot"], 1), "ch": maison.fmt(j["ch"], 1), "tot_e": euros(j["tot"])}


# ------------------------------------------------------------- détail d'un radiateur
# Lecture légère, indépendante du verrou de l'écran Énergie :
#  - puissance sur 24 h : statistiques 5 minutes (moyennes), 288 points au plus ;
#  - consommation par jour du mois : statistiques jour (variation).
# Cache : 2 min pour la puissance et le mois en cours, 1 jour pour un mois passé.
_RAD = {}                         # clé -> (horodatage, durée, résultat)
_RAD_VERROU = threading.Lock()    # une seule lecture radiateur à la fois


def _cache(cle):
    v = _RAD.get(cle)
    return v[2] if v and time.time() - v[0] < v[1] else None


def radiateur(CFG, pid, mois=None, aid=None):
    """Détail d'un radiateur piloté, ou d'un appareil mesuré (aid) : puissance sur 24 h et consommation par jour du mois."""
    p = next((x for x in CFG["pieces"] if x["id"] == pid), None)
    if not p:
        return None
    if aid:
        c = next((i for i in p.get("infos") or [] if i.get("id") == aid and i.get("consommation")), None)
    else:
        c = p.get("convecteur")
    if not c:
        return None
    hum = p.get("humidite") if aid else None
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
    d24 = now - timedelta(hours=24)
    cm, cp, ch = f"m/{pid}/{aid}/{debm:%Y-%m}", f"p/{pid}/{aid}", f"h/{pid}"
    with _RAD_VERROU:
        rm, rp, rh = _cache(cm), _cache(cp), (_cache(ch) if hum else [])
        reqs, quoi = [], []
        if rh is None:
            reqs.append({"type": "recorder/statistics_during_period", "start_time": d24.isoformat(), "end_time": now.isoformat(),
                         "statistic_ids": [hum], "period": "5minute", "types": ["mean"]})
            quoi.append("h")
        if rm is None and c.get("consommation"):
            reqs.append({"type": "recorder/statistics_during_period", "start_time": debm.isoformat(), "end_time": min(finm, now).isoformat(),
                         "statistic_ids": [c["consommation"]], "period": "day", "types": ["change"], "units": {"energy": "kWh"}})
            quoi.append("m")
        if rp is None and c.get("puissance"):
            reqs.append({"type": "recorder/statistics_during_period", "start_time": d24.isoformat(), "end_time": now.isoformat(),
                         "statistic_ids": [c["puissance"]], "period": "5minute", "types": ["mean"]})
            quoi.append("p")
        if reqs:
            if maison.DEMO:
                import demo
                res = [demo.stats([q["statistic_ids"][0]], debm if k == "m" else d24, min(finm, now) if k == "m" else now,
                                  q["period"], q["types"]) for q, k in zip(reqs, quoi)]
            else:
                res = ha.ws_requetes(reqs, timeout=30)
            for r, k in zip(res, quoi):
                if isinstance(r, dict) and r.get("erreur"):
                    raise RuntimeError(r["erreur"])
                if k == "m":
                    jours = _par_cle((r or {}).get(c["consommation"]), lambda t: t.day, finm)
                    rm = [round(jours[d], 1) if d in jours else None for d in range(1, (finm - debm).days + 1)]
                    _RAD[cm] = (time.time(), 86400 if passe else 120, rm)
                else:
                    sid = c["puissance"] if k == "p" else hum
                    pts = []
                    for x in (r or {}).get(sid, []) or []:
                        try:
                            t = maison._instant(x["start"])
                            pts.append([round((t - d24).total_seconds() / 3600, 3), round(float(x["mean"]), 1)])
                        except (KeyError, TypeError, ValueError):
                            continue
                    if k == "p":
                        rp = pts
                        _RAD[cp] = (time.time(), 120, rp)
                    else:
                        rh = pts
                        _RAD[ch] = (time.time(), 120, rh)
    vals = rm or []
    connus = [x for x in vals if x is not None]
    M = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]
    prec = (debm - timedelta(days=1)).replace(day=1)
    return {"piece": pid, "nom": p["nom"], "modele": c.get("modele") or "", "jours": vals, "premier": debm.weekday(),
            "total": maison.fmt(sum(connus), 1) if connus else None,
            "max_jour": (vals.index(max(connus)) + 1) if connus else None, "max": max(connus) if connus else None,
            "puissance": rp or [], "humidite": rh or [], "prix_kwh": prix_kwh(), "mois": f"{debm:%Y-%m}", "mois_lib": f"{M[debm.month - 1].capitalize()} {debm.year}",
            "prec": f"{prec:%Y-%m}", "suiv": None if not passe else f"{finm:%Y-%m}",
            "aujourdhui": now.day if not passe else None}
