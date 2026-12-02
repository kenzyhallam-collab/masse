# Module IA (désactivé)

L'appli fonctionne entièrement sans IA. Ce dossier prépare le jour où l'on voudra :

- reconnaître une machine de muscu à partir de sa photo ;
- reconnaître les aliments d'une photo du frigo ;
- proposer des plats sur mesure (calories, protéines, budget, halal, ce qu'il y a dans le frigo).

## Comment on le branchera

1. Créer un petit serveur « proxy » gratuit au départ (par exemple Cloudflare Workers).
   La clé API Claude est stockée **sur ce serveur uniquement**, jamais dans l'appli.
2. Écrire `claude-provider.ts` qui implémente l'interface `AIProvider` (voir `types.ts`)
   en appelant ce proxy.
3. Dans `index.ts`, renvoyer ce provider quand l'utilisateur active l'IA dans les réglages.

Pour une version publique avec abonnement, le proxy vérifiera aussi que l'utilisateur est abonné.
