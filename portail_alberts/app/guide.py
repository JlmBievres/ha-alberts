"""Guide de la maison : lecture seule dans le portail.

Source, par ordre de priorité :
  1. /data/guide/guide.yaml   copie du dépôt GitHub PRIVÉ, synchronisée au démarrage
                               de l'application puis chaque nuit (option guide_depot)
  2. /config/guide.yaml       fichier déposé à la main dans /addon_configs/<id>_portail_alberts/
  3. guide_exemple.yaml       exemple livré avec l'application (sans contenu privé)

Les informations sensibles ne sont jamais dans le dépôt : le guide contient des repères
comme {telephone_proprietaire}, remplacés par les valeurs de secrets.yaml (dépôt privé, puis /config),
fichier qui reste sur le Pi.
"""
import json, os, re, shutil, subprocess, threading, time
from pathlib import Path
import yaml

ICI = Path(__file__).parent
DATA, CONFIG = Path("/data"), Path("/config")
CLONE = DATA / "guide"
OPTIONS = DATA / "options.json"
ETAT = {"source": None, "synchro": None, "erreur": None, "version": None}
REPERE = re.compile(r"\{([a-z0-9_]+)\}")


def options():
    try:
        return json.loads(OPTIONS.read_text())
    except Exception:
        return {}


SECRETS = (CLONE / "secrets.yaml", CONFIG / "secrets.yaml")   # dépôt privé, puis fichier local (prioritaire)


def _secrets():
    S, sources = {}, []
    for p in SECRETS:
        try:
            if p.exists():
                S.update(yaml.safe_load(p.read_text(encoding="utf-8")) or {})
                sources.append("dépôt privé" if p.is_relative_to(CLONE) else "fichier local")
        except Exception as exc:
            print(f"{p.name} illisible ({p.parent}) : {exc}", flush=True)
    ETAT["secrets"] = " + ".join(sources) or "aucun"
    return S


def _remplacer(x, S):
    if isinstance(x, str):
        return REPERE.sub(lambda m: str(S.get(m.group(1), "• • •")), x)
    if isinstance(x, list):
        return [_remplacer(v, S) for v in x]
    if isinstance(x, dict):
        return {k: _remplacer(v, S) for k, v in x.items()}
    return x


def visiteurs(demo=False):
    """WiFi et adresse du portail pour les QR codes du panneau mural (mêmes valeurs que la fiche WiFi du guide)."""
    if demo:
        return {"wifi_nom": "Exemple", "wifi_cle": "Exemple;de:cle1234", "adresse": "http://chezmartin.home"}
    S = _secrets()
    adresse = str(S.get("portail_adresse") or "").split()
    return {"wifi_nom": str(S.get("wifi_nom") or ""), "wifi_cle": str(S.get("wifi_cle") or ""), "adresse": adresse[0] if adresse else ""}


def _fichier():
    for p, src in ((CLONE / "guide.yaml", "dépôt privé"), (CONFIG / "guide.yaml", "fichier local"),
                   (ICI / "guide_exemple.yaml", "exemple livré")):
        if p.exists():
            return p, src
    return None, None


_MEMO = {"mtime": None, "guide": None}


def charger():
    p, src = _fichier()
    if not p:
        return {"themes": [], "depannages": []}
    cle = (str(p), p.stat().st_mtime) + tuple(s.stat().st_mtime if s.exists() else 0 for s in SECRETS)
    if _MEMO["mtime"] != cle:
        g = yaml.safe_load(p.read_text(encoding="utf-8")) or {}
        _MEMO.update(mtime=cle, guide=_remplacer(g, _secrets()))
        ETAT["source"] = src
    return _MEMO["guide"]


def photo(nom):
    """Image d'une fiche : uniquement des noms simples, dans le dossier images/ ou photos/ du guide."""
    if not re.fullmatch(r"[A-Za-z0-9_.-]+\.(jpg|jpeg|png|webp)", nom or ""):
        return None
    for base in (CLONE / "images", CLONE / "photos", CONFIG / "images", CONFIG / "photos"):
        f = base / nom
        if f.is_file():
            return f
    return None


def _heure_locale():
    try:
        from datetime import datetime
        from zoneinfo import ZoneInfo
        return datetime.now(ZoneInfo(os.environ.get("TZ") or "Europe/Paris")).strftime("%d/%m %H:%M")
    except Exception:
        return time.strftime("%d/%m %H:%M")


# ------------------------------------------------------------ synchronisation git
def synchroniser():
    o = options()
    depot, branche = (o.get("guide_depot") or "").strip(), (o.get("guide_branche") or "main").strip()
    if not depot:
        ETAT.update(synchro="non configurée", erreur=None)
        return
    cle_src = CONFIG / "guide_deploy_key"
    if not cle_src.exists():
        ETAT.update(synchro="échec", erreur="Clé de déploiement absente : /addon_configs/<id>_portail_alberts/guide_deploy_key")
        return
    cle = DATA / "deploy_key"
    try:
        shutil.copyfile(cle_src, cle)
        os.chmod(cle, 0o600)
    except Exception as exc:
        ETAT.update(synchro="échec", erreur=f"Clé de déploiement illisible : {exc}")
        return
    env = dict(os.environ, GIT_SSH_COMMAND=f"ssh -i {cle} -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new "
                                           f"-o UserKnownHostsFile={DATA / 'known_hosts'}")
    try:
        if (CLONE / ".git").exists():
            cmds = [["git", "-C", str(CLONE), "fetch", "--depth", "1", "origin", branche],
                    ["git", "-C", str(CLONE), "reset", "--hard", f"origin/{branche}"]]
        else:
            shutil.rmtree(CLONE, ignore_errors=True)
            cmds = [["git", "clone", "--depth", "1", "--branch", branche, depot, str(CLONE)]]
        for c in cmds:
            r = subprocess.run(c, env=env, capture_output=True, text=True, timeout=120)
            if r.returncode:
                raise RuntimeError((r.stderr or r.stdout).strip().splitlines()[-1])
        v = subprocess.run(["git", "-C", str(CLONE), "log", "-1", "--format=%h %cd", "--date=short"],
                           capture_output=True, text=True).stdout.strip()
        ETAT.update(synchro=_heure_locale(), erreur=None, version=v)
        _MEMO["mtime"] = None
        print(f"Guide synchronisé : {v}", flush=True)
    except Exception as exc:
        ETAT.update(synchro="échec", erreur=str(exc))
        print(f"Synchronisation du guide impossible : {exc}", flush=True)


def demarrer_synchro():
    """Au démarrage puis chaque nuit à l'heure guide_heure (4 h par défaut)."""
    def boucle():
        synchroniser()
        while True:
            h = int(options().get("guide_heure", 4))
            t = time.localtime()
            attente = ((h - t.tm_hour) % 24 or 24) * 3600 - t.tm_min * 60 - t.tm_sec
            time.sleep(max(60, attente))
            synchroniser()
    threading.Thread(target=boucle, daemon=True).start()
