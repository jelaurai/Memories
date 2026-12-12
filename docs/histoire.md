# Memories 1.2 · Histoire

## Essayer la galerie

Ouvrez **Ajouter → Explorer les graphiques, diagrammes et frises**, puis sélectionnez **Histoire**. Les neuf exemples se consultent sans modifier votre bibliothèque. **Agrandir** ouvre le visuel. Sur un grand arbre, faites glisser le dessin pour le parcourir. Sur une carte géographique, **Zoom × 2** permet de lire les détails.

Pour ajouter un exemple, ouvrez **JSON à importer** sous le visuel, puis copiez le bloc entier dans **Ajouter**. Le [lot historique](../public/histoire.json) contient les neuf exemples, y compris l’image de la carte grecque. Vérifiez la date d’apprentissage avant confirmation.

## Deux dates différentes

- **learning_date** est le jour où vous avez appris la connaissance, au format AAAA-MM-JJ. Ce champ pilote le journal, les filtres de dates et le calendrier de révision. Changer cette date dans l’aperçu ne déplace pas les événements.
- **period** est un objet avec un début obligatoire `start` et une fin facultative `end`. Sans fin, il s’agit d’un repère sur une année. Une période inclut ses deux années extrêmes. La fin ne peut pas précéder le début.
- Chaque borne comporte `year`, un entier de 1 à 999999, et `era`, exactement `BC` pour avant J.-C. ou `AD` pour après J.-C. L’an 1 av. J.-C. est suivi de l’an 1 apr. J.-C. N’utilisez ni zéro ni année négative.
- Chaque borne peut avoir une `precision` distincte. Sans précision supplémentaire, l’année est affichée seule. Si l’année est inconnue, choisissez une carte texte, une chronologie libre ou un diagramme non daté. Une date incertaine ne définit pas automatiquement une marge d’erreur.

| precision | Exemple affiché |
|---|---|
| exact ou champ omis | 44 av. J.-C. |
| circa | vers 44 av. J.-C. |
| uncertain | 44 av. J.-C. ? |
| circa_uncertain | vers 44 av. J.-C. ? |

Les frises se trient par année de début, sans changer l’ordre du fichier d’origine. À année égale, elles gardent l’ordre fourni. Sur une frise parallèle, les barres utilisent la même échelle, de l’année la plus ancienne à la plus récente. Le trait vertical marque le changement d’ère. Les bornes approximatives restent signalées dans le texte. La largeur représente les années calendaires couvertes, sans calcul au mois ou au jour près.

## Format JSON

Le fichier d’import conserve `version` égal à 1 et une liste `cards` non vide. Les champs communs sont `type`, `title`, `category`, `tags` (liste de textes éventuellement vide), `learning_date` et `content`. Ajoutez l’objet `history` pour le type history ou `diagram` pour le type diagram. Ils ont leur propre version 1. Le champ title du visuel est facultatif. Les textes doivent être non vides. Les clés inconnues sont refusées. Les options habituelles restent utilisables, notamment source, author, reference, url, importance et le couple question/answer.

### Frise traversant le changement d’ère

```json
{
  "version": 1,
  "cards": [{
    "type": "history",
    "title": "Auguste et les Han",
    "category": "Antiquité",
    "tags": ["Rome", "Chine"],
    "learning_date": "2026-12-12",
    "content": "Le principat d’Auguste chevauche la fin des Han occidentaux.",
    "history": {
      "version": 1,
      "kind": "parallel",
      "tracks": [
        {
          "name": "Rome",
          "events": [{
            "label": "Principat d’Auguste",
            "period": {
              "start": {"year": 27, "era": "BC"},
              "end": {"year": 14, "era": "AD"}
            }
          }]
        },
        {
          "name": "Chine",
          "events": [{
            "label": "Han occidentaux",
            "period": {
              "start": {"year": 202, "era": "BC"},
              "end": {"year": 9, "era": "AD"}
            }
          }]
        }
      ]
    }
  }]
}
```

### Objets history

| kind | Champs supplémentaires |
|---|---|
| timeline | events, de 1 à 100 événements |
| biography | events, de 1 à 100 étapes d’une vie |
| parallel | tracks, de 2 à 8 lignes avec un name distinct et une liste events chacune |
| comparison | subjects, de 2 à 8 objets avec name distinct et period facultatif. rows, de 1 à 30 objets avec aspect et values, une chaîne par sujet dans le même ordre |
| map | period et caption. À la racine de la carte Memories, source et image sont obligatoires pour enregistrer |

Chaque événement contient un texte `label`, un objet `period` et éventuellement un texte `detail`. L’ancien format `type: "timeline"` avec des paires de textes reste indépendant du nouveau format historique.

### Cartes géographiques

Une image JPEG, PNG, GIF ou WebP est enregistrée avec la carte. Aucun service cartographique ni chargement d’image distante. Si ChatGPT prépare les métadonnées, laissez le champ image absent, puis cliquez sur **Prévisualiser → Modifier**. Choisissez une image sur votre appareil et précisez sa provenance dans **Sources et références**. Confirmez après vérification. La date de period indique l’époque représentée. La date de publication du document peut être renseignée dans reference.

Pour importer directement un fichier complet, `image` contient une URL de données base64 telle que celle du neuvième exemple. Les liens web d’illustrations et le SVG brut sont refusés. Le lien facultatif url de la source ne s’ouvre que sur demande, avec une connexion. L’image, le texte de la source, la légende et les dates restent visibles hors ligne.

La carte des guerres médiques est un schéma pédagogique réalisé à partir du fond de terres émergées [Natural Earth à 1:50 millions](https://www.naturalearthdata.com/downloads/50m-physical-vectors/50m-land/) du domaine public. Les localisations sont approximatives. Le littoral actuel diffère du littoral antique, notamment aux Thermopyles. Les repères historiques renvoient aux livres VI à IX des *Histoires* d’Hérodote.

### Objets diagram

Un diagramme comprend `version`, `kind`, `nodes` et `edges`. `title` et `period` sont facultatifs. La période générale décrit le contexte. Pour dater une personne, un règne, une institution ou un événement, ajoutez period à l’élément correspondant de nodes. Précisez dans content si les dates indiquent les règnes ou les vies.

| kind | Sens des flèches |
|---|---|
| family | Parent vers enfant. Deux parents au maximum dans ce format, sans cycle |
| dynasty | Filiation ou succession selon le libellé. Pas de cycle |
| institutions | Relations politiques, nominations, contrôles ou pouvoirs |
| cause | Cause vers conséquence. Explicitez les hypothèses et les limites de l’interprétation dans content |

Chaque élément a un id unique respectant `^[a-zA-Z][a-zA-Z0-9_-]{0,31}$` et un label. Chaque lien comporte from et to, plus un label facultatif. Utilisez 2 à 30 éléments et 1 à 60 liens connectés, sans flèche vers soi-même ni lien en double. Libellés du diagramme de 1 à 100 caractères. La filiation est orientée. Un mariage seul n’est pas une filiation. Les exemples bibliques distinguent récit, source et datation.

```json
{
  "version": 1,
  "cards": [{
    "type": "diagram",
    "title": "Deux générations capétiennes",
    "category": "Histoire de France",
    "tags": ["Capétiens"],
    "learning_date": "2026-12-12",
    "content": "Les périodes indiquent les règnes principaux.",
    "diagram": {
      "version": 1,
      "kind": "dynasty",
      "nodes": [
        {"id":"h","label":"Hugues Capet","period":{"start":{"year":987,"era":"AD"},"end":{"year":996,"era":"AD"}}},
        {"id":"r","label":"Robert II","period":{"start":{"year":996,"era":"AD"},"end":{"year":1031,"era":"AD"}}}
      ],
      "edges": [{"from":"h","to":"r","label":"Père de"}]
    }
  }]
}
```

## Données et sauvegardes

Les nouveaux champs sont facultatifs sur les cartes existantes. Aucune réécriture de la base locale. Le champ history de la carte contient les données historiques, tandis que le journal des réponses reste dans history au niveau de l’enregistrement qui entoure la carte. Les sauvegardes conservent les images et identifiants. Importez les anciennes sauvegardes avec la version 1.2 ou une version compatible plus récente. Avant tout changement de version, exportez une copie depuis Paramètres.
