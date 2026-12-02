# Masse — appli muscu & nutrition (prise de masse)

Appli web installable sur téléphone (PWA), 100 % gratuite. Les données restent sur le téléphone.

## Ce qui marche (étape 1)

- Premier lancement : profil, alimentation (halal toujours appliqué), matériel de cuisine.
- Objectif calorique calculé tout seul (Mifflin-St Jeor × activité + surplus), recalculé si le poids ou le nombre de séances change.
- Séances : 4 types prêts (Pecs-Biceps, Dos-Triceps, Épaules-bras, Poids du corps lesté) + séance libre.
- Bibliothèque de ~50 exercices par muscle, création d'exercices avec photo de la machine.
- Saisie des séries (charge, reps, lest) + saisie rapide tapée ou dictée : « 4x8 60 », « 4 séries de 8 à 60 kg ».
- Conseils de progression (augmenter la charge, stagnation sur 3 séances), records 🏆, courbes (1RM Epley, charge, volume).
- Créatine du jour, rappel de sauvegarde, export/import de sauvegarde.
- Marche hors connexion une fois installée.

## À venir

- Étape 2 : recettes halal, planning batch cooking du dimanche, liste de courses, suivi kcal/protéines.
- Étape 3 : pesées, moyenne hebdo, ajustements automatiques des calories.

## Pour le développeur

Node.js est installé dans `~/.local/node` (sans droits admin).

```bash
export PATH="$HOME/.local/node/bin:$PATH"
npm run dev        # appli de test sur http://localhost:5173
npm run dev:tel    # pareil, accessible depuis le téléphone sur le même Wi-Fi
npm test           # tests automatiques
npm run build      # version finale dans dist/
```

Mise en ligne : chaque envoi sur la branche `main` de GitHub déclenche `.github/workflows/deploy.yml`,
qui publie l'appli sur GitHub Pages.

Organisation du code :

- `src/db/` : base de données locale (Dexie / IndexedDB) — point unique d'accès aux données.
- `src/core/` : calculs (objectifs, dates), sauvegarde, navigation, photos.
- `src/features/` : écrans (accueil, séances, réglages, premier lancement…).
- `src/ai/` : module IA désactivé, prêt à brancher l'API Claude via un serveur proxy.
