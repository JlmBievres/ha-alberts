# Applications Home Assistant - Les Alberts

## Portail Les Alberts (0.21.0)
Portail voyageurs pour tablette murale et smartphone, sur le réseau local uniquement.

Fonctions :
- **Pièces** : température, humidité, chauffage, lumières, portes ; scènes Hue et
  pilotage lampe par lampe ; picto (i) vers la section du guide correspondante ;
  carte Températures (en ce moment, 7 derniers jours, petite courbe) avec lien
  vers l'historique de la pièce (0.11).
- **Chauffage de la maison** : toutes les pièces d'un coup (menu Fil pilote) ;
  détail par radiateur (puissance, humidité, consommation par mois).
- **Températures** (0.10) : températures et humidités de toutes les pièces avec
  historique, à partir des statistiques de Home Assistant (sans InfluxDB).
- **Énergie** : consommation Linky (Enedis) et chauffage électrique, en kWh et en € estimés.
- **Une question sur la maison ?** (0.19) : bouton en haut de l'accueil, qui ouvre une fenêtre (0.21) : question écrite ou dictée, réponse en texte (voir plus bas).
- **Panneau mural** (0.15) : page `/panneau` dédiée au NSPanel Pro (voir plus bas).
- **Météo**, **guide** de la maison, **état des prises** (lecture seule).

Les entités suivent `documentation/reference-portail-entites.md` (projet Claude).

Adresses (remplacer `<ip-ha>` par l'IP du Pi Home Assistant actif, ou par son alias local s'il est défini sur la box) :
- Portail : `http://<ip-ha>` (port 80 choisi dans Configuration > Réseau ; 8099 par défaut)
- Panneau mural : `http://<ip-ha>/panneau`
- Diagnostic : `http://<ip-ha>/sante`

### Options de l'application
| Option | Rôle | Défaut |
|---|---|---|
| `guide_depot` | dépôt Git privé du guide (voir plus bas) | vide |
| `guide_branche` | branche du dépôt du guide | `main` |
| `guide_heure` | heure de la mise à jour nocturne du guide (0-23) | `4` |
| `linky_statistique` | statistique Linky à utiliser ; vide = détection automatique | vide |
| `prix_kwh` | prix du kWh pour les estimations en € | `0.237` |
| `ia_cle_api` | clé API Mistral ; vide = zone de question masquée | vide |
| `ia_modele` | modèle Mistral | `mistral-5-nano` |
| `ia_region` | lieu de traitement : `eu` (Europe, +10 %) ou `monde` | `eu` |
| `ia_questions_par_jour` | nombre maximal de questions par jour | `100` |
| `ia_actions` | l'IA peut commander lumières, ambiances et chauffage | `true` |

### Installer (une seule fois)
HA > Paramètres > Applications > Boutique > ⋮ > Dépôts > ajouter
`https://github.com/JlmBievres/ha-alberts` > Portail Les Alberts > Installer > Démarrer.

### Mettre à jour
1. Modifier le code dans `portail_alberts/`, incrémenter `version` dans
   `portail_alberts/config.yaml` ET `VERSION` dans `app/app.py`
   (et le numéro dans le titre de ce README).
2. `git commit` + `git push`.
3. HA : Terminal `ha store reload`, puis Applications > Portail Les Alberts > Mettre à jour.

### Décrire la maison sans toucher au code
Copier `portail_alberts/app/entities.yaml` dans
`/addon_configs/<id>_portail_alberts/entities.yaml`. Relu automatiquement.
Vérifier `/sante` : `entites_absentes` doit être vide.
Le portail n'agit QUE sur ce qui est décrit dans ce fichier (liste blanche).
Ne jamais y décrire la prise de la box, des Pi ou du coordinateur Zigbee.

### Guide de la maison (dépôt privé)
Le guide n'est PAS dans ce dépôt public. Il vit dans un dépôt GitHub privé
(ex. `ha-alberts-guide`, fichier `guide.yaml` + dossier `photos/`).
1. Sur le PI500 : `ssh-keygen -t ed25519 -N "" -f guide_deploy_key`
2. GitHub > dépôt privé > Settings > Deploy keys > Add : coller `guide_deploy_key.pub`,
   **sans** cocher « Allow write access ».
3. Copier `guide_deploy_key` (la clé privée) dans `/addon_configs/<id>_portail_alberts/`.
4. Options de l'application : `guide_depot: git@github.com:JlmBievres/ha-alberts-guide.git`.
5. Redémarrer l'application : le guide est récupéré, puis chaque nuit à `guide_heure`.
   Pour forcer une mise à jour du guide : redémarrer l'application (admins HA seulement).

Informations sensibles (téléphones, WiFi...) : uniquement dans
`/addon_configs/<id>_portail_alberts/secrets.yaml`, jamais dans un dépôt.
Le guide contient des repères `{telephone_proprietaire}` remplacés à l'affichage.

### Une question sur la maison ? (`app/demander.py`)
- L'IA reçoit le guide, l'état utile de la maison (températures, chauffage, lumières, portes) et la question.
  Les valeurs de `secrets.yaml` ne partent jamais : elle ne voit que les repères comme `{wifi_cle}`,
  remplacés sur le Pi après la réponse. Ne pas écrire de donnée sensible en clair dans `guide.yaml`.
- Feu, fumée, malaise, fuite d'eau : consigne fixe, sans IA (`URGENCES`).
- Actions (0.20) : lumières et ambiances tout de suite ; chauffage et « tout éteindre » après confirmation (bouton, ou « oui »,
  valable 3 minutes). L'IA choisit dans des listes tirées d'`entities.yaml`, puis tout passe par `maison.action`.
  Poêles, eau chaude, prises, WiFi et ventilation ne sont jamais commandés. `alias` d'une lampe : ses autres noms courants.
- Sans Internet ou au-delà du plafond : renvoi vers les fiches du guide.
- Les questions ne sont ni enregistrées ni écrites dans le journal. `/sante` > `assistant` : modèle, nombre du jour, dernière erreur.
- La clé se saisit dans Configuration, jamais dans un dépôt. Fixer aussi un plafond de dépense chez Mistral.

### Panneau mural (NSPanel Pro 120)
Page dédiée : `http://<ip-ha>/panneau` (`?piece=<id>` change la pièce d'accueil), à ouvrir par l'adresse IP
dans un navigateur plein écran (Fully Kiosk Browser).
- Écrans : accueil (lumières de la pièce), pièces, chauffage, météo, WiFi et appli, veille.
- Le paysage suit la maison : fenêtres jaunes = lumière allumée, fumée = poêle en marche, ciel selon l'heure
  du soleil, flocons s'il neige. Couleurs sombres la nuit.
- Veille : le paysage suit l'heure du soleil (aube, jour, soir) ; sombre seulement la nuit (0.18.3).
- Retour à l'accueil après 2 min, veille après 5 min (`RETOUR_S` et `VEILLE_S` dans `panneau.js`).
- QR codes : `wifi_nom`, `wifi_cle` et `portail_adresse` de `secrets.yaml`. `wifi_nom` doit être le nom exact
  du réseau, espaces compris (le mettre entre guillemets) ; sinon le téléphone cherche sans fin.
- La page se recharge seule à chaque nouvelle version. `qrcode.js` : Kazuhiko Arase, licence MIT ;
  police Figtree : licence OFL 1.1.

### Tester sans Home Assistant (PI500)
    cd portail_alberts/app && pip install pyyaml --break-system-packages && DEMO=1 python3 app.py
puis http://localhost:8099
