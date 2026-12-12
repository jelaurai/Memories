# Préparation de Memories 1.2.0 sur Vercel

Ce guide décrit une préparation locale. Aucune mise en ligne n’est requise pour les contrôles ci-dessous.

## Reproduire les tests

Avec Node.js 24 récent, npm et Chromium, depuis la racine du dépôt, exécuter les commandes suivantes. Définir `CHROMIUM_PATH` si l’exécutable est ailleurs que dans `/usr/bin/chromium`.

```sh
npm ci --include=dev
npm run lint
npm run typecheck
npm test
npm run build
npm audit
npm run test:update
npm run preview -- --port 4173 --strictPort
```

Dans un second terminal, exécuter `npm run test:mobile` puis `npm run test:visual`. Ces parcours utilisent des profils de test indépendants. Pour simuler aussi la transition depuis une installation sans bouton, fournir le dossier compilé de la version historique compatible, par exemple `OLD_DIST=/tmp/memories-before-release npm run test:update`. Le test sert les deux versions successivement sur la même origine locale. Le dossier antérieur doit contenir son propre sw.js.

Le contrat de publication vient des schémas Zod. Après tout changement, exécuter `npm run reference`, relire la référence et relancer les tests. Les 24 exemples incluent les anciennes barres et le diagramme de causalité appliqué à l’histoire. Les [15 premiers exemples](../public/visualisations.json) et les [9 historiques](../public/histoire.json) sont directement importables avec leurs données. La référence ChatGPT allège la carte géographique en laissant son image à joindre dans l’aperçu.

## Paramétrage prévu

- Attendre l’accord explicite du propriétaire avant toute connexion Git à Vercel, publication, fusion ou envoi distant. L’import du dépôt peut déclencher immédiatement une compilation publique. Vérifier la branche et le commit validés. La branche de travail est `develop/memories-pwa`. Ne pas sélectionner automatiquement `main`.
- Projet statique personnel, racine du dépôt, framework Vite, Node 24.x. Utiliser `vercel.json` avec le verrou npm et la sortie `dist`. Aucune variable secrète, API, fonction, analyse d’audience ou extension payante nécessaire. Vérifier les conditions du forfait gratuit avant activation. Ne jamais téléverser de sauvegardes.
- Réserver une origine HTTPS stable et dédiée à la racine. Conserver les chemins `/`, `/galerie.html`, `/manifest.webmanifest` et `/sw.js`. Pas de redirection générale vers HTML. Ne pas injecter de barre d’outils ni transformer le HTML ou les images après compilation. Une injection peut invalider les empreintes et bloquer l’installation hors ligne.
- Les scripts, polices et connexions sont locaux. La politique CSP autorise les styles intégrés pour la mise en page et les images en URL de données. Les cadres sont interdits. Utiliser une fenêtre de premier niveau. Les fichiers sous `/assets/` sont nommés par empreinte et cachés un an. Les pages sont revalidées et le service worker n’est pas conservé dans le cache HTTP.
- Après autorisation, vérifier sur l’hôte cible le statut HTTP, les types MIME et les en-têtes de ces chemins, puis répéter les parcours sur des données fictives. Vérifier que le navigateur ne contacte aucun tiers au démarrage. Une adresse de test distincte ne transfère pas les données vers le domaine final.

## Mises à jour et incidents

Le numéro visible dans Paramètres provient de package.json. Pour chaque livraison, mettre à jour ce numéro, le verrou npm et le [journal](../CHANGELOG.md). La détection repose sur les empreintes des fichiers compilés et du service worker. Une correction du contenu est ainsi détectable même à numéro identique.

Memories vérifie à l’ouverture, au retour au premier plan, à la reconnexion et toutes les heures lorsque la page est visible. **Paramètres → Vérifier les mises à jour** permet un contrôle manuel. Le navigateur télécharge les ressources et contrôle leurs empreintes SHA-256 avant de valider le nouveau cache. Un échec laisse la version active utilisable. La première installation exige une connexion.

Terminer les saisies et [exporter la bibliothèque](donnees.md). Choisir **Mettre à jour Memories**. Seul l’onglet demandeur recharge immédiatement. Dans un autre onglet, sauvegarder son travail puis recharger. Le cache précédent reste disponible pour les anciens modules. Après fermeture de toutes les fenêtres, le navigateur peut activer la version en attente sans clic. Pour une version ancienne sans bouton, ouvrir en ligne, laisser finir le téléchargement, fermer toutes les fenêtres et rouvrir.

Si la notification n’apparaît pas, contrôler la connexion, le stockage disponible, les autres fenêtres et la réponse de sw.js. Vérifier l’absence de fichier manquant ou modifié. Ne jamais vider les données du site. En cas de régression, suspendre la diffusion, vérifier que la version antérieure accepte la base et les contenus, puis faire autoriser le rétablissement de la compilation compatible sur la même origine. Les appareils déconnectés ne changent de version qu’après reconnexion.

## Validation Safari sur iPhone avant lancement

La compilation cible Safari 16.4 et versions ultérieures. WebKitGTK sous Linux permet des contrôles partiels. Effectuer aussi les vérifications suivantes sur un appareil physique avec une adresse HTTPS autorisée.

1. Ouvrir dans Safari, partager, ajouter à l’écran d’accueil, puis lancer depuis l’icône. Vérifier la zone de sécurité, la barre de navigation, le clavier, les deux thèmes et le défilement.
2. Importer les exemples, joindre une photo, agrandir un graphique, enregistrer un favori, modifier un réglage et faire une révision. Exporter dans Fichiers.
3. Passer en mode avion, quitter et relancer depuis l’icône. Vérifier la galerie, les images et la création d’une publication.
4. Réactiver le réseau et exporter de nouveau. Sur la même origine, tester une mise à jour puis comparer l’export. Restaurer une copie dans une installation de test indépendante et vérifier les historiques. Confirmer la conservation des réglages après redémarrage.
