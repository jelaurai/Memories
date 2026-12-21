# Memories 1.2 — N’oublie rien.

Un fil privé pour retrouver ce que vous apprenez. L’application fonctionne en français, sans compte, publicité, connexion à une IA ou abonnement.

[Référence à joindre à ChatGPT](docs/ChatGPT-Memories.md) · [Schéma JSON](docs/import.schema.json) · [Sauvegardes et migrations](docs/donnees.md) · [Préparation Vercel](docs/production.md) · [Versions](CHANGELOG.md)

## Première utilisation

1. Sur iPhone, ouvrez l’adresse HTTPS de l’application dans Safari. Touchez **Partager**, puis **Sur l’écran d’accueil** et **Ajouter**. Ouvrez l’icône Memories en ligne une première fois avant de passer hors ligne. Commencez à saisir vos cartes dans cette version installée. Le stockage peut être distinct de celui de Safari.
2. Les cinq premières cartes sont des exemples. Pour repartir de zéro, ouvrez la roue dentée puis **Supprimer les cartes d’exemple**. Modifier un exemple le convertit en carte personnelle.
3. Dans **Ajouter**, touchez **Copier le prompt pour ChatGPT**. Dans une conversation ChatGPT, collez le texte, ajoutez vos notes à la voix ou au clavier et envoyez le message. Ne transmettez que ce que vous acceptez de partager avec ce service externe.
4. Copiez le bloc reçu, collez-le dans Memories et touchez **Prévisualiser**. Un fichier JSON ouvre directement l’aperçu. Vérifiez les informations et les sources, modifiez ou retirez des cartes, puis confirmez le lot. Un titre ou un contenu identique après normalisation signale un doublon possible. Les doublons sont conservés si vous confirmez leur importation.
5. Pour une photo, utilisez **Créer une carte manuellement** ou modifiez une carte dans l’aperçu. Le bouton de partage envoie uniquement le texte. Les trois points donnent accès à la modification et à la suppression.
6. **Journal** utilise la date d’apprentissage. Dans **Archives**, combinez la recherche et les filtres.

## Garder ses données

Les cartes, images et révisions résident dans IndexedDB sur cet appareil et à cette adresse. Effacer les données du site, perdre le téléphone ou manquer d’espace peut les faire disparaître. Évitez la navigation privée. Dans **Paramètres**, choisissez **Exporter ma sauvegarde** régulièrement et avant de changer d’appareil, de navigateur ou d’adresse. Conservez le fichier .memories.json en lieu sûr. Il est lisible en clair.

**Restaurer une sauvegarde** remplace toute la bibliothèque après validation et confirmation. Pour ajouter des cartes à la bibliothèque existante, passez par **Ajouter**. Le stockage local dépend de l’espace disponible. Les grandes images augmentent la taille du fichier et la mémoire nécessaire. Il n’y a pas de synchronisation automatique.

## Révision

Les nouvelles cartes sont dues le lendemain de l’apprentissage. Essayez de répondre avant de révéler le contenu. **Bien retenu** avance sur les paliers de 1, 3, 7, 14, 30 puis 90 jours. **Partiellement retenu** recule d’un palier et **Oublié** reprend à un jour. Seules les réponses explicites comptent. Le pourcentage de Mémoire est la part des réponses « Bien retenu » dans l’historique des cartes conservées.

Le fil affiche une seule carte. Balayez vers la gauche pour avancer et vers la droite pour revenir, y compris au tour précédent. Faites défiler verticalement les cartes longues. Les boutons et les flèches gauche et droite du clavier complètent le geste tactile. Dans **Tous les thèmes**, choisissez une catégorie ou un mot-clé. Le filtre reste actif quand vous changez de rubrique. Pour revenir au fil complet, sélectionnez **Pour toi** et **Tous les thèmes**.

Le tirage est aléatoire, sans répétition avant la fin du tour. Un nouveau tour repousse le dernier tiers des cartes vers la fin. Les priorités des réglages favorisent les apprentissages récents, les révisions dues, les cartes anciennes ou les favoris. À zéro partout, le tirage est uniforme. Le changement de filtre ou de pondération relance le tirage. Après un ajout, la première nouvelle carte apparaît en tête si elle correspond au thème. Lire une carte ne compte jamais comme révision.

Le fil reprend à la même carte après un rechargement de l’onglet. L’ordre, la position et le thème sont conservés pour la session de cet onglet. Les cartes récemment affichées restent un repère local pour le tirage d’une nouvelle session. Ce repère est indépendant des sauvegardes et des révisions.

## Format d’import version 1

```json
{
  "version": 1,
  "cards": [{
    "type": "text",
    "title": "La lumière du Soleil",
    "category": "Sciences",
    "tags": ["Astronomie"],
    "learning_date": "2026-12-11",
    "content": "La lumière solaire met environ **8 minutes** à atteindre la Terre.",
    "question": "Quel est le temps de trajet approximatif ?",
    "answer": "Huit minutes.",
    "importance": 4
  }]
}
```

Le tableau cards doit contenir au moins une carte. Les six premiers champs de l’exemple sont requis. Les étiquettes sont une liste de chaînes, éventuellement vide. La date suit AAAA-MM-JJ. importance est un entier de 1 à 5, par défaut 3. question et answer vont ensemble. Les sources facultatives sont source (titre), author, url (HTTP ou HTTPS) et reference. Omettre les informations inconnues. Les clés supplémentaires et les textes vides sont refusés. Un bloc Markdown entouré de trois accents graves est accepté. Les images distantes et le HTML intégré au Markdown sont désactivés.

| type | Données complémentaires |
|---|---|
| text | Texte court ou long |
| quote | Citation dans content |
| reflection | Réflexion libre |
| qa | question et answer obligatoires |
| quiz | question, answer et choices telles que ["Oui","Non"]. La réponse correspond exactement à un choix |
| image | image obligatoire au format data URL base64 PNG, JPEG, WebP ou GIF. Ajout manuel conseillé. Une illustration est aussi possible sur tout autre format |
| diagram | Diagramme décrit par des nœuds et des liens. Voir le guide des visualisations |
| chart | Objet avancé ou chart comme [["Janvier",4],["Février",6]], valeurs positives ou nulles |
| table | table comme [["Ville","Pays"],["Québec","Canada"]], lignes de même longueur, textes uniquement |
| timeline | timeline comme [["2000","Début"],["2005","Fin"]] |

Pour les formats structurés, le champ de données de l’éditeur attend directement le tableau JSON indiqué. Chaque import crée de nouveaux UUID. Le format de sauvegarde distinct memories v1 conserve les UUID, les images, les préférences et l’historique.

## Développement et installation web

Depuis la racine avec Node.js 24 et npm, exécuter successivement les commandes suivantes.

```sh
npm ci
npm test
npm run build
npm run preview
```

Pour développer, utiliser `npm run dev`. Le mode hors ligne est activé uniquement dans la compilation de production. Publier le contenu de dist à la racine d’un hébergement statique HTTPS dédié, sans chemin supplémentaire. Aucun serveur de données, secret ou service payant requis. Un site accessible publiquement distribue le code et les exemples, jamais la bibliothèque locale.

La branche web remplace Expo par React, TypeScript et Vite pour éviter les dépendances natives de DoomStudy. La logique du fil et les schémas sont dans src/model.ts. Les opérations IndexedDB sont isolées dans src/storage.ts avec vérification de révision entre fenêtres. Une future synchronisation pourra réutiliser les UUID et devra gérer les conflits et les suppressions.

Dérivé de DoomStudy, copyright © 2026 Jalal Fatouaki. Licence MIT originale conservée dans LICENSE. Illustration de paysage générée pour la carte d’exemple.

### Vérification du parcours mobile

Avec la prévisualisation de production en cours sur le port 4173, exécuter `npm run test:mobile` dans un deuxième terminal. Le test emploie Chromium dans un profil temporaire indépendant à 390 × 844 pixels. Définir CHROMIUM_PATH si Chromium se trouve ailleurs que dans /usr/bin/chromium. Ce contrôle ne remplace pas une vérification sur Safari et iPhone.

## Graphiques et diagrammes

Consulter le [guide JSON](docs/visualisations.md) et les [quinze exemples importables](public/visualisations.json). Après compilation, ouvrir **Ajouter → Explorer les graphiques, diagrammes et frises**. Le fichier autonome `artifacts/galerie.html` fonctionne également hors connexion et ne modifie aucune bibliothèque.

Lancer `npm run lint`, `npm run typecheck`, `npm test` et `npm run build`. Avec la prévisualisation de production sur le port 4173, exécuter `npm run test:mobile`, `npm run test:feed` et `npm run test:visual`. Le deuxième parcours vérifie les gestes et les thèmes. Le dernier parcours teste l’import d’une ancienne sauvegarde, les vingt-quatre visuels sur mobile, le mode sombre, le rechargement hors connexion, la restauration dans un profil vierge et l’égalité des données réexportées.

## Histoire V1.2

Dans **Ajouter → Explorer les graphiques, diagrammes et frises**, sélectionner **Histoire**. Le [guide des dates historiques](docs/histoire.md) et les [neuf exemples importables](public/histoire.json) couvrent les frises, les cartes géographiques, les biographies, les comparaisons, les familles, les dynasties et les institutions.

La date d’apprentissage reste le jour où vous avez découvert le sujet. Les années historiques utilisent BC ou AD sans année zéro. Le format `timeline` d’origine reste disponible. Les cartes géographiques sont des images stockées localement avec leur source et leur légende.
