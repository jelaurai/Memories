# Conserver ses connaissances

## Avant de mettre à jour ou de changer d’adresse

1. Ouvrez la version dans laquelle vos cartes apparaissent. Sur iPhone, vérifiez si vous l’utilisiez dans Safari ou depuis l’icône installée.
2. Dans **Paramètres**, touchez **Exporter ma sauvegarde**. Sur iPhone, vérifiez dans Fichiers que le fichier `.memories.json` est présent, daté et non vide.
3. Gardez une seconde copie dans un emplacement privé indépendant de l’appareil. Le JSON est en clair et inclut les images. Ne le transmettez ni à ChatGPT ni au dépôt Git. Pour ChatGPT, utilisez [la référence publique](ChatGPT-Memories.md).
4. Pour vérifier une sauvegarde, restaurez-la dans un profil de navigateur vierge avec une version compatible. Vérifiez notamment une photo, un favori, les réglages et les dates de révision. Conservez la sauvegarde d’origine.

Répétez l’export après les ajouts importants. Le navigateur peut supprimer le stockage local en cas de manque d’espace ou de suppression des données du site. Une adresse de prévisualisation et le domaine final ont des espaces différents. Même sur un seul iPhone, Safari et l’application installée peuvent avoir des bibliothèques distinctes. Aucune synchronisation automatique.

## Restaurer

Ouvrez l’installation cible. Exportez d’abord son contenu si nécessaire. Choisissez **Paramètres → Restaurer une sauvegarde**, sélectionnez le fichier puis contrôlez le nombre de cartes avant de confirmer. La restauration remplace toute la bibliothèque, préférences comprises. Le logiciel valide le lot et décode les images avant l’enregistrement. Une sauvegarde invalide doit être refusée. En cas d’échec, gardez les deux copies, vérifiez l’espace libre et la compatibilité de version, puis réessayez. Ne supprimez pas les données du site pour dépanner.

Pour **ajouter** de nouvelles connaissances, utilisez **Ajouter** avec un lot d’import. Cette opération attribue de nouveaux identifiants. Pour conserver les UUID et les révisions, utilisez la restauration.

## Contrat de stockage de la version 1.2.0

- Base IndexedDB `memories`, version **1**, magasin `library`, clé `current`. La valeur est `{revision, data}`. La révision technique est un UUID de contrôle de concurrence indépendant des révisions d’apprentissage.
- `data` contient la sauvegarde complète `{format:"memories",version:1,dark,weights,cards}`. Voir les schémas de sauvegarde dans `src/model.ts`. Les images sont des URL de données. Les dates historiques sont indépendantes de la date d’apprentissage.
- À la première création, le magasin est créé dans la transaction de changement de version. Les exemples sont initialisés uniquement si la clé est absente. Une bibliothèque vide reste vide. La lecture valide les données. Une valeur illisible ne doit jamais provoquer une réinitialisation.
- Chaque enregistrement relit la révision dans la transaction d’écriture. Un conflit entre onglets bloque la modification. Gardez une copie de votre saisie avant de recharger. La validation de la transaction précède la mise à jour de la révision en mémoire.
- La version 1.2.0 ne nécessite aucune conversion. Le service worker gère les fichiers publics dans Cache Storage, séparément de la bibliothèque. Le numéro du logiciel, la version IndexedDB et les versions des formats évoluent indépendamment.

## Procédure pour une migration future

1. Décrire les changements et les versions encore lisibles. Créer des jeux de test anonymes pour chaque version, avec bibliothèque vide, images, favoris, poids, UUID et historiques.
2. Pour une modification de structure, incrémenter la version IndexedDB dans `src/storage.ts`. Ajouter des étapes ordonnées gardées par `oldVersion < N` dans `upgrade`. Faire fermer les anciennes connexions au changement de version et indiquer à l’utilisateur comment débloquer un autre onglet.
3. Pour une évolution du format des données, conserver les anciens validateurs. Lire, valider, convertir et revalider avant remplacement atomique. Appliquer aussi les conversions aux restaurations. Refuser les versions futures inconnues. Ne pas effectuer d’appel réseau dans une transaction. Annuler la transaction en cas d’erreur.
4. Simuler interruption, quota insuffisant, onglets concurrents et second démarrage. Vérifier la restauration d’une sauvegarde antérieure, puis comparer les exports en excluant seulement les changements prévus. Interdire la publication si une information est perdue.
5. Documenter la compatibilité descendante dans le journal des versions. Une ancienne application peut être incapable de lire une nouvelle base. Préférer une correction compatible en avant si le retour à une ancienne compilation compromet les données.
