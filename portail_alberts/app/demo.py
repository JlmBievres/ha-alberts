"""Données de démonstration (DEMO=1) : valeurs relevées le 14/11/2026, plus des
statistiques et prévisions simulées. Permet de tester le portail sans Home Assistant."""
import math, random
from datetime import datetime, timedelta


def _e(state, **attributes):
    return {"state": state, "attributes": attributes}


OPTS = ["Comfort", "ComfortMinus1", "ComfortMinus2", "Eco", "FrostProtection", "Off"]
DIM = {"supported_color_modes": ["brightness"]}


def etats():
    E = {
        **{f"sensor.convecteur_{c}_consommation": _e(v) for c, v in
           (("chambre_meije", "402.1"), ("ecrins", "388.7"), ("entree_bas", "513.9"), ("atelier", "635.3"), ("sdb_cave", "357.3"), ("refuge", "0.023"))},
        "select.convecteur_chambre_meije_mode_du_fil_pilote": _e("ComfortMinus1", options=OPTS),
        "sensor.convecteur_chambre_meije_demande_instantanee": _e("2.0"), "switch.convecteur_chambre_meije": _e("on"),
        "sensor.capteur_ch_meije_temperature": _e("15.1"), "sensor.capteur_ch_meije_humidite": _e("49.43"),
        "select.convecteur_ecrins_mode_du_fil_pilote": _e("ComfortMinus1", options=OPTS),
        "sensor.convecteur_ecrins_demande_instantanee": _e("0.0"), "switch.convecteur_ecrins": _e("on"),
        "sensor.capteur_ch_parents_temperature": _e("17.4"), "sensor.capteur_ch_parents_humidite": _e("51.81"),
        "select.convecteur_entree_bas_mode_du_fil_pilote": _e("Comfort", options=OPTS),
        "sensor.convecteur_entree_bas_demande_instantanee": _e("0.0"), "switch.convecteur_entree_bas": _e("on"),
        "sensor.capteur_entree_temperature": _e("17.42"), "sensor.capteur_entree_humidite": _e("63.52"),
        "select.convecteur_atelier_mode_du_fil_pilote": _e("Comfort", options=OPTS),
        "sensor.convecteur_atelier_demande_instantanee": _e("904"), "switch.convecteur_atelier": _e("on"),
        "sensor.capteur_atelier_temperature": _e("15.11"), "sensor.capteur_atelier_humidity": _e("64.05"),
        "select.convecteur_sdb_cave_mode_du_fil_pilote": _e("ComfortMinus1", options=OPTS),
        "sensor.convecteur_sdb_cave_demande_instantanee": _e("0.0"), "switch.convecteur_sdb_cave": _e("on"),
        "sensor.capteur_sdbcave_temperature": _e("17.76"), "sensor.capteur_sdbcave_humidity": _e("78.19"),
        "sensor.capteur_sejour_temperature": _e("18.61"), "sensor.capteur_sejour_humidity": _e("49.73"),
        "sensor.capteur_salon_temperature": _e("19.2"), "sensor.capteur_salon_humidity": _e("61.26"),
        "sensor.capteur_douche_etage_temperature": _e("18.18"), "sensor.capteur_douche_etage_humidity": _e("50.92"),
        "select.convecteur_refuge_mode_du_fil_pilote": _e("ComfortMinus2", options=OPTS),
        "sensor.convecteur_refuge_demande_instantanee": _e("1.0"), "switch.convecteur_refuge": _e("on"),
        "sensor.capteur_ch_refuge_temperature": _e("17.44"), "sensor.capteur_ch_refuge_humidite": _e("41.05"),
        "sensor.capteur_exterieur_temperature": _e("3.75"),
        "weather.val_des_pres": _e("rainy", temperature=4.1, humidity=90, pressure=1007.5, wind_speed=10.8, wind_bearing=202, cloud_coverage=90),
        "sensor.05_weather_alert": _e("Jaune"),
        "sun.sun": _e("below_horizon", next_dawn=_iso(7, 0), next_rising=_iso(7, 32), next_noon=_iso(12, 20),
                      next_setting=_iso(17, 8), next_dusk=_iso(17, 40), elevation=21.6, azimuth=192.9),
        "input_boolean.booleen_convecteur_tarif_nuit": _e("on"),
        "switch.atelier_chauffe_eau": _e("on"),
        "switch.prise_chauffe_eau_switch_3": _e("on"),
        "switch.prise_wi_fi_tableau_commutateur": _e("on"),
        "switch.prise_wi_fi_sejour_commutateur": _e("on"),
        "switch.prise_television_switch_3": _e("on"),
        "switch.livebox_nautilus_wifi": _e("on"), "switch.livebox_nautilus_guest_wifi": _e("on"),
        "sensor.prise_poele_salon_active_power_3": _e("42.0"), "sensor.tz3000_2putqrmw_ts011f_active_power": _e("0.0"),
        "switch.prise_poele_salon_switch_3": _e("on"),
        "switch.tz3000_2putqrmw_ts011f_switch": _e("off"),
        "switch.prise_entree_basse_switch": _e("off"),
        "switch.prise_wi_fi_salon_commutateur": _e("off"),
        "light.escalier": _e("off", **DIM),
        "light.chambre_refuge_groupe": _e("on", brightness=180, **DIM),
        "light.chambre_a_coucher": _e("on", brightness=255, **DIM),
        "light.sejour": _e("on", brightness=200, **DIM),
        "light.salon": _e("off", **DIM),
        "light.salle_de_bain_cave": _e("on", brightness=180, **DIM),
        "light.strip_entree_lumiere": _e("off", **DIM),
        "light.strip_bureau_light": _e("unavailable"),
        "light.hue_go_1": _e("off", **DIM),
        "light.hue_lightstrip_1": _e("off", **DIM),
        "light.commande_vmc": _e("off", supported_color_modes=["onoff"]),
        "binary_sensor.ouverture_haut_ouverture": _e("off"), "binary_sensor.ouverture_haut_ouverture_2": _e("off"),
        "binary_sensor.ouverture_bas_ouverture": _e("on"), "binary_sensor.ouverture_bas_ouverture_2": _e("unavailable"),
        "switch.prise_deshumidificateur_switch_3": _e("off"), "switch.atelier_chauffe_eau": _e("on"),
    }
    # 0.4 : données du 23/11 (maison en veille), lampes réelles, scènes, menu fil pilote
    for k, v in {"sensor.capteur_sejour_temperature": "14.22", "sensor.capteur_salon_temperature": "13.95",
                 "sensor.capteur_ch_meije_temperature": "11.17", "sensor.capteur_ch_parents_temperature": "14.35",
                 "sensor.capteur_ch_refuge_temperature": "13.88", "sensor.capteur_entree_temperature": "13.12",
                 "sensor.capteur_atelier_temperature": "10.26", "sensor.capteur_sdbcave_temperature": "12.46",
                 "sensor.capteur_douche_etage_temperature": "15.57", "sensor.capteur_exterieur_temperature": "2.41",
                 "sensor.capteur_exterieur_humidite": "66.95", "sensor.val_des_pres_freeze_chance": "70",
                 "sensor.capteur_sdbcave_humidity": "76.09", "sensor.capteur_entree_humidite": "67.61"}.items():
        E[k] = _e(v)
    for m in ("chambre_meije", "ecrins", "entree_bas", "sdb_cave", "refuge"):
        E[f"select.convecteur_{m}_mode_du_fil_pilote"] = _e("Off", options=OPTS)
        E[f"sensor.convecteur_{m}_demande_instantanee"] = _e("0.0")
    E["select.convecteur_atelier_mode_du_fil_pilote"] = _e("FrostProtection", options=OPTS)
    E["sensor.convecteur_atelier_demande_instantanee"] = _e("0.0")
    E["input_select.fil_pilote"] = _e("Arrêt", options=["Confort", "Confort -1°", "Confort -2°", "Eco", "Hors-gel", "Arrêt"])
    E["automation.mise_en_chauffe_convecteurs_tarif_nuit"] = _e("off")
    E["switch.prise_television_switch_3"] = _e("off")
    E["switch.prise_chauffe_eau_switch_3"] = _e("off")
    E["switch.atelier_chauffe_eau"] = _e("unavailable")
    E["switch.prise_poele_salon_switch_3"] = _e("off"); E["switch.tz3000_2putqrmw_ts011f_switch"] = _e("off")
    E["sensor.prise_poele_salon_active_power_3"] = _e("0.0")
    for l in ("sejour", "salon", "hue_go_1", "hue_ambiance_lamp_1", "hue_lightstrip_1", "tv_2", "hue_color_light_1",
              "chambre_a_coucher", "hue_filament_bulb_1", "chambre_refuge", "strip_entree_lumiere", "strip_bureau_light"):
        E[f"light.{l}"] = _e("unavailable")
    for l in ("lampe_lit_ch_refuge_light", "lampe_2_ch_refuge_light", "sourcing_creation_eb_e14_p45_rgbw_light", "light_a11_light",
              "ampoule_1_sdb_light", "ampoule_2_sdb_light", "escalier"):
        E[f"light.{l}"] = _e("off", **DIM)
    for s in ("sejour", "salon", "chambre_refuge"):
        for n in ("lecture", "detente", "lumiere_naturelle", "veilleuse"):
            E[f"scene.{s}_{n}"] = _e("unknown")
    for n in ("lecture", "detente", "veilleuse"):
        E[f"scene.bar_salon_{n}"] = _e("unknown")
    for n in ("lumineux", "attenue", "veilleuse"):
        E[f"scene.chambre_a_coucher_{n}"] = _e("unknown")
    for k in ("sensor.prise_entree_basse_active_power", "sensor.prise_wi_fi_salon_puissance", "sensor.prise_television_active_power_3",
              "sensor.prise_deshumidificateur_active_power_3"):
        E[k] = _e("0.0")
    return E


def _iso(h, m):
    d = datetime.now().astimezone().replace(hour=h, minute=m, second=0, microsecond=0)
    if d < datetime.now().astimezone():
        d += timedelta(days=1)
    return d.isoformat()


def service(E, dom, nom, data):
    if isinstance(data["entity_id"], list):
        for i in data["entity_id"]:
            service(E, dom, nom, dict(data, entity_id=i))
        return
    eid = data["entity_id"]
    e = E.setdefault(eid, {"state": None, "attributes": {}})
    if e["state"] == "unavailable":
        return                                   # simule une lampe coupée au mur
    if dom == "scene":
        e["state"] = "2026-11-23T22:00:00"
        return
    if dom == "automation":
        e["state"] = "on" if nom == "turn_on" else "off"
        return
    if nom == "select_option":
        e["state"] = data["option"]
    elif nom in ("turn_on", "turn_off"):
        e["state"] = "on" if nom == "turn_on" else "off"
        if "brightness_pct" in data:
            e["attributes"]["brightness"] = round(data["brightness_pct"] * 255 / 100)


def stats(ids, debut, fin, periode, types):
    pas = {"5minute": timedelta(minutes=5), "hour": timedelta(hours=1), "day": timedelta(days=1), "week": timedelta(days=7), "month": timedelta(days=30)}[periode]
    out = {}
    for n, eid in enumerate(ids):
        rnd = random.Random(eid)
        rows, t = [], debut
        while t < fin:
            if "min" in types and ("temperature" in eid or "humid" in eid):
                rows.append(_mesure(eid, t, pas))
                t += pas
                continue
            nuit = t.hour >= 23 or t.hour < 6 or (t.hour == 22 and t.minute >= 30) or (t.hour == 6 and t.minute < 30)
            if "mean" in types and "deshumidificateur" in eid:
                rows.append({"start": t.timestamp() * 1000, "mean": (176 + rnd.random() * 10) if nuit else 0})
            elif "mean" in types and "humidity" in eid:
                h = t.hour + t.minute / 60
                v = 66 - (h - 18) * 0.9 if h >= 18 else (62 - h * 0.6 if h < 7 else 57.8 + (h - 7) * 0.45)
                rows.append({"start": t.timestamp() * 1000, "mean": v + rnd.random() * 0.4})
            elif "deshumidificateur" in eid:
                k = {"hour": 0.18 if nuit else 0, "day": 0 if t.day % 9 == 3 else 1.35 + rnd.random() * 0.2}.get(periode, 40)
                rows.append({"start": t.timestamp() * 1000, "change": k})
            elif "mean" in types:
                cyc = (t.hour * 60 + t.minute) / 60
                on = (int(cyc * 3 + n) % 4 == 0) and not (eid.endswith("meije_demande_instantanee") and t > fin - timedelta(hours=10))
                rows.append({"start": t.timestamp() * 1000, "mean": 1000 * on + rnd.random() * 5})
            else:
                base = 0.35 if t.hour < 6 or t.hour >= 22 else 0.15
                k = base * (1 + 0.6 * math.sin(n + t.day)) * {"day": 24, "month": 720}.get(periode, 1)
                if eid.startswith("linky:"):
                    if periode != "month" and t >= datetime.now().astimezone().replace(hour=0, minute=0, second=0, microsecond=0):
                        t += pas
                        continue   # Enedis : pas encore de données pour aujourd'hui
                    k = k * 4.5 + {"day": 6, "month": 180}.get(periode, 0.25)
                rows.append({"start": t.timestamp() * 1000, "change": max(0, k + rnd.random() * 0.1)})
            t += pas
        out[eid] = rows
    return out


def _valeur(eid, t):
    """Température ou humidité simulée : cycle du jour, saison, séjour du 29/11 au 5/12 (chauffage)."""
    k = sum(map(ord, eid)) % 97 / 10
    j = t.timestamp() / 86400
    jour = math.sin(2 * math.pi * ((t.hour + t.minute / 60 - 9) / 24))
    saison = math.cos(2 * math.pi * (t.timetuple().tm_yday - 200) / 365)
    sejour = 1 if datetime(2026, 11, 29, tzinfo=t.tzinfo) <= t < datetime(2026, 12, 6, tzinfo=t.tzinfo) else 0
    bruit = 0.35 * math.sin(j * 53.1 + k) + 0.25 * math.sin(j * 117.7 + 2 * k)
    dehors = "exterieur" in eid
    if "temperature" in eid:
        if dehors:
            return 6 + 9 * saison + 4 * jour + 2 * bruit
        return 13 + k / 5 + 4 * saison + 0.6 * jour + 6 * sejour + 0.6 * bruit
    humide = "sdbcave" in eid or "douche" in eid
    if dehors:
        return max(20, min(98, 70 - 12 * jour + 5 * bruit))
    return max(20, min(95, 42 + k * 2 + (12 if humide else 0) + 4 * math.sin(j * 0.9 + k) - 6 * sejour + 2 * bruit))


def _mesure(eid, t, pas):
    n = max(1, min(24, int(pas.total_seconds() // 3600) or 1))
    vals = [_valeur(eid, t + pas * i / n) for i in range(n)]
    ecart = 0.2 if pas <= timedelta(hours=1) else 1.2
    return {"start": t.timestamp() * 1000, "mean": sum(vals) / n, "min": min(vals) - ecart, "max": max(vals) + ecart}


def previsions():
    now = datetime.now().astimezone().replace(minute=0, second=0, microsecond=0)
    heures = [{"datetime": (now + timedelta(hours=i + 1)).isoformat(), "condition": "rainy", "temperature": 4.4 + i * 0.3,
               "precipitation": [1.6, 1.4, 1.9, 0.9, 0.1, 0.0][i]} for i in range(6)]
    jours = [{"datetime": (now + timedelta(days=i)).isoformat(), "condition": c, "temperature": mx, "templow": mn, "precipitation": mm}
             for i, (c, mx, mn, mm) in enumerate([("rainy", 6.1, -1.4, 15.4), ("cloudy", 3.6, -0.9, 0.4),
                                                  ("rainy", 7.1, -3.1, 4.8), ("snowy", 2.3, -1.1, 24.1), ("partlycloudy", 4.0, -4.2, 0.0)])]
    return {"hourly": heures, "daily": jours}
