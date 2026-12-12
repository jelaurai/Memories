# Memories · Consignes de développement

## Projet

- Travailler dans le dépôt existant jelaurai/Memories. Vérifier git status, la branche et les consignes locales. Conserver les changements de l’utilisateur. Ne pas créer de worktree sauf demande explicite.
- Utiliser une branche de développement. Demander l’autorisation explicite avant publication, déploiement Vercel, envoi distant ou fusion dans main. Un push peut déclencher un déploiement automatique.
- Répondre en français simple. Interface en français, mobile d’abord. Conserver le style, les cinq rubriques, l’accessibilité, les thèmes et les zones de sécurité iPhone. Ne pas changer inutilement les parcours.
- Maintenir la licence MIT et les mentions d’origine. Aucun paiement, publicité, télémétrie, profilage, CDN ou appel à une IA. ChatGPT fonctionne par copier-coller. Ne jamais inventer de sources, chiffres ou dates.
- Ne jamais déposer de bibliothèque privée, de sauvegarde utilisateur, de clé ou de donnée sensible dans Git, les fichiers publics ou les captures. Employer des données de test isolées.

## Architecture

Node 24 et npm avec verrou de dépendances. PWA React, TypeScript strict, Vite. src/main.tsx porte le fil et la navigation. src/Add.tsx assure édition et prévisualisation. src/model.ts définit les contrats Zod, les révisions et le fil. src/visual-model.ts et src/history-model.ts décrivent les visualisations. Visual, Plot, Diagram et HistoryView assurent le rendu. Chart.js et Dagre sont embarqués. Utiliser du texte et des structures validées, jamais du code, du HTML ou du SVG fourni par l’import. Ne pas charger d’images distantes.

- src/storage.ts conserve la bibliothèque dans IndexedDB. Suivre docs/donnees.md pour toute migration. Préserver UUID, images, favoris, préférences, historiques et dates. La consultation seule ne compte pas comme une révision. Garder les dates historiques indépendantes de learning_date.
- Maintenir le format d’import V1 et les anciens graphiques. Valider le lot entier, vérifier les images, exposer les erreurs et exiger une confirmation avant remplacement ou suppression. Mettre à jour le prompt, les exemples, les tests et la référence ChatGPT ensemble.
- offline.mjs construit le service worker. Séparer fichiers applicatifs et données utilisateur. Ne jamais effacer IndexedDB à l’activation, forcer un rechargement pendant une saisie ou activer silencieusement une mise à jour sur une page ouverte.
- Une version livrée doit avoir un numéro dans package.json et une entrée CHANGELOG.md. Ne pas modifier dist, artifacts ou node_modules à la main.

## Vérifications

- npm ci, npm run dev pour développer. Lire docs/production.md pour les commandes de validation. Utiliser npm run preview après compilation pour tester la PWA et ses mises à jour, jamais le serveur de développement pour valider le hors ligne.
- Exécuter le lint, les types, les tests unitaires, le build, les parcours mobile et visuel, les tests de mise à jour et l’audit. Comparer les sauvegardes avant et après migration, tester les données invalides et l’absence de réseau.
- Distinguer dans le rapport les tests exécutés, les simulations et les appareils physiques. Signaler toute limite sans présenter une vérification locale comme un déploiement réel.
