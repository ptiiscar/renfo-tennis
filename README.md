# Renfo Tennis

Appli web installable (PWA) pour suivre les séances du programme « Renforcement tennis » sur iPhone : séance du jour, vidéo du mouvement, validation des séries, chrono de repos, prise de notes des charges, suggestion de charge pour la séance suivante, historique et courbes de progression.

Pas besoin de Mac ni de l'App Store : l'appli s'ajoute à l'écran d'accueil depuis Safari, s'ouvre en plein écran et fonctionne hors-ligne.

## Structure

| Fichier | Rôle |
| --- | --- |
| `index.html` | Page unique de l'appli |
| `js/program.js` | **Le programme** : séances, échauffements, catalogue d'exercices (c'est ici qu'on ajoute des séances) |
| `js/store.js` | Stockage sur le téléphone, historique, règles de progression |
| `js/app.js` | Écrans et chronos |
| `css/style.css` | Style |
| `sw.js` | Mode hors-ligne |
| `manifest.webmanifest`, `icons/` | Installation sur l'écran d'accueil |

## Tester sur l'ordinateur

```powershell
py -m http.server 5500
```

Puis ouvrir http://localhost:5500.

## Mettre l'appli sur l'iPhone

L'iPhone doit charger l'appli depuis une adresse **https**. Le plus simple et gratuit : GitHub Pages.

1. Créer un compte sur github.com (gratuit) et un dépôt **public** vide, par ex. `renfo-tennis`.
2. Envoyer le dossier (depuis ce dossier) :
   ```powershell
   git init
   git add .
   git commit -m "Renfo Tennis"
   git branch -M main
   git remote add origin https://github.com/<ton-pseudo>/renfo-tennis.git
   git push -u origin main
   ```
3. Sur GitHub : **Settings → Pages → Source : Deploy from a branch → main / (root) → Save**. Après 1 à 2 minutes, l'appli est en ligne sur `https://<ton-pseudo>.github.io/renfo-tennis/`.
4. Sur l'iPhone, ouvrir cette adresse dans **Safari** → bouton **Partager** → **Sur l'écran d'accueil**.
5. Toujours lancer l'appli depuis l'icône de l'écran d'accueil (et pas depuis Safari) : les données de l'appli installée et celles de Safari sont séparées.

## Mettre à jour l'appli

1. Modifier les fichiers.
2. Dans `sw.js`, changer `VERSION` (ex. `renfo-v2`) pour que le téléphone recharge les fichiers.
3. `git add . ; git commit -m "..." ; git push`
4. Sur l'iPhone, ouvrir l'appli, la fermer complètement puis la rouvrir : la nouvelle version s'affiche.

## À savoir

- **Données** : tout est stocké sur le téléphone (rien sur un serveur). Supprimer l'icône de l'écran d'accueil efface l'historique. Fais un **export** de temps en temps (Réglages → Exporter → Enregistrer dans Fichiers / iCloud Drive). L'import fusionne sans créer de doublons.
- **Chrono de repos** : il est basé sur l'heure, donc il reste juste même si tu changes d'appli. En revanche, iOS ne laisse pas une appli web sonner quand elle est en arrière-plan ou écran verrouillé : l'option « Garder l'écran allumé » est là pour ça. Le bip peut être coupé si l'iPhone est en mode silencieux.
- **Vidéos** : le bouton ouvre une vidéo de démonstration choisie pour chaque exercice (liste `REF_VIDEOS` dans `js/program.js`). Touche ✎ pour la remplacer par ton propre lien (une autre vidéo, un reel Instagram…) ou chercher d'autres vidéos sur YouTube.
- **Suggestion de charge** :
  - Force (trap bar, squat bulgare, landmine…) : quand toutes les séries atteignent le haut de la plage de reps, l'appli propose +5 kg (trap bar), +2 kg par haltère ou +2,5 kg, et repart au bas de la plage.
  - Coiffe des rotateurs (rotation externe, Y/T) : +1 rep par séance réussie jusqu'à 20, puis +0,5 kg.
  - Copenhagen plank : +5 s quand les 3 séries sont tenues, jusqu'à 40 s.
  - Explosivité : on reprend la même charge ; c'est la vitesse qui compte.
  - Ressenti « Dur » sur un exercice : pas de hausse proposée la fois suivante.
  - Les incréments se règlent dans `js/program.js` (`progression`).

## Écarts par rapport au document du programme

Ajustements orientés performance (exercices, séries et reps inchangés) :
- A1 : développé landmine en 4e position, avant le Pallof et les lombaires.
- A2 : rowing haltère en 3e position.
- B2 : pas chassés réactifs sur 3 m (qui remplacent le sprint 5-10-5, faute de place pour courir) en 2e position, juste après les box jumps.
- B1 / B2 : 120 s de repos sur les lateral bounds, le freinage et les pas chassés réactifs, 90 s sur les lancers de médecine-ball.
- Entre deux exercices, le repos est le plus long des deux (celui de l'exercice fini ou celui du suivant).

## Ajouter une séance

Dans `js/program.js` :
1. Ajouter les nouveaux exercices dans `catalog` (nom, zone, matériel, consigne, `video`, `metric`, `progression`).
2. Ajouter la séance dans `sessions` (même format que A1).
3. Si elle fait partie du cycle, l'ajouter dans `schedule` : la « séance du jour » suit l'ordre de `schedule` après la dernière séance enregistrée.
