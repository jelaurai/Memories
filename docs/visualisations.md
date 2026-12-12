# Memories 1.2.0 · Graphiques et diagrammes

## Essayer sans toucher à ses cartes

Dans **Ajouter**, choisir **Explorer les graphiques, diagrammes et frises**. La galerie indépendante contient les quinze exemples de ce guide et neuf exemples historiques. Le menu filtre par forme, la lune change le thème et **Agrandir** ouvre une vue détaillée. Les graphiques répondent au toucher ou au survol si les infobulles sont activées. **Données** et **Relations** donnent le détail en texte. La galerie ne lit ni n’écrit les connaissances personnelles.

Pour essayer une seule carte, ouvrir **JSON à importer** sous le visuel de la galerie. Copier le bloc entier dans **Ajouter**, choisir **Prévisualiser**, puis vérifier avant de confirmer. Le [fichier des exemples](../public/visualisations.json) permet aussi de tester ces quinze cartes ensemble. Leur date d’apprentissage est une date de démonstration modifiable. Dans l’éditeur manuel, coller uniquement la valeur du champ chart ou diagram dans **Données JSON**.

Pour utiliser ChatGPT, choisir **Copier le prompt pour ChatGPT**, puis ajouter ses propres notes et données. Vérifier les chiffres et les unités à la prévisualisation. Le validateur contrôle la structure, pas la vérité des faits. Memories ne fournit aucune valeur manquante.

## Enveloppe commune

Le numéro de l’application est 1.2.0. La version du fichier d’import reste le nombre 1. Un lot contient au moins une carte. Les blocs Markdown délimités par trois accents graves sont acceptés. Tout champ inconnu ou toute carte invalide fait refuser le lot entier.

```json
{
  "version": 1,
  "cards": [
    {
      "type": "chart",
      "title": "Du triangle à l’hexagone",
      "category": "Géométrie",
      "tags": ["Polygones"],
      "learning_date": "2026-12-12",
      "content": "Le nom du polygone indique son nombre de côtés.",
      "chart": {
        "version": 1,
        "kind": "horizontal",
        "labels": ["Triangle", "Carré", "Pentagone", "Hexagone"],
        "series": [{"name": "Côtés", "values": [3, 4, 5, 6]}],
        "yRange": [0, 8],
        "legend": false
      }
    }
  ]
}
```

Champs obligatoires de la carte : `type`, `title`, `category`, `tags` (liste de textes, éventuellement vide), `learning_date` (AAAA-MM-JJ), `content` et le champ correspondant au type, `chart` ou `diagram`. Les chaînes sont non vides après retrait des espaces extérieurs.

Options communes : `importance` (entier de 1 à 5, défaut 3), `question` avec `answer`, `author`, `source`, `reference`, `url` HTTP(S) et `image` (image JPEG, PNG, GIF ou WebP décodable en URL de données base64). Ne pas inclure d’identifiant ou d’historique dans une création.

## Graphiques

Le format initial `"chart": [["A", 100], ["B", 50]]` garde ses barres simples. Fournir au moins une paire texte et nombre positif ou nul. Le maximum de référence est la plus grande valeur, avec un minimum de 1.

Pour le nouveau format, fournir un objet `chart` avec `version: 1`, `kind`, `series` et, sauf pour scatter, `labels`. Chaque série a exactement deux clés, `name` et `values`. Les noms sont distincts. Les valeurs sont des nombres JSON finis compris entre −10¹⁵ et 10¹⁵, sans guillemets, avec un point décimal. Les textes internes au visuel sont limités à 100 caractères. Les libellés sont distincts. Hors exceptions du tableau, utiliser 1 à 100 libellés et 1 à 8 séries, avec une valeur par libellé dans le même ordre.

| kind | Rendu | Particularités |
|---|---|---|
| horizontal | Barres horizontales | Séries côte à côte |
| bar | Colonnes | Séries côte à côte |
| line | Courbes par segments | Espacement régulier des catégories |
| area | Aires | Remplissage sous les courbes |
| pie | Secteurs | Une série, 1 à 8 parts non négatives, somme positive |
| donut | Anneau | Mêmes règles que pie |
| scatter | Nuage de points | Omettre labels. De 1 à 500 paires numériques [x,y] par série |
| radar | Radar | 3 à 12 axes |
| stacked | Colonnes empilées | 2 à 8 séries. Les valeurs positives et négatives s’empilent séparément |

Options de l’objet chart :

- `title` ajoute un sous-titre au visuel. `unit` indique l’unité commune. `legend` et `tooltips` sont des booléens actifs par défaut.
- `xLabel` décrit les catégories ou les abscisses, `yLabel` les valeurs. Pour horizontal, ces rôles suivent la rotation. Ces deux clés sont exclues pour pie, donut et radar.
- `yRange` fixe les bornes des valeurs, y compris les barres horizontales et le radar. Cette option est exclue pour pie et donut. `xRange` est réservé à scatter. Chaque plage est une paire numérique strictement croissante [min,max]. Une borne trop restrictive peut masquer des points ou des segments, sans modifier les données.
- Les séries partagent une échelle. Pour respecter les distances entre des abscisses irrégulières, préférer scatter. Les libellés longs peuvent être abrégés sur les axes. Le détail textuel conserve les valeurs.

## Diagrammes

```json
{
  "version": 1,
  "cards": [{
    "type": "diagram",
    "title": "Reconnaître un nombre pair",
    "category": "Mathématiques",
    "tags": ["Parité"],
    "learning_date": "2026-12-12",
    "content": "Examiner le reste de la division d’un entier par deux.",
    "diagram": {
      "version": 1,
      "kind": "flow",
      "nodes": [
        {"id": "test", "label": "Reste nul ?"},
        {"id": "pair", "label": "Entier pair"},
        {"id": "impair", "label": "Entier impair"}
      ],
      "edges": [
        {"from": "test", "to": "pair", "label": "Oui"},
        {"from": "test", "to": "impair", "label": "Non"}
      ]
    }
  }]
}
```

L’objet diagram accepte uniquement `version` (1), `kind`, `nodes`, `edges` et éventuellement `title`. Entre 2 et 30 éléments reliés, chacun avec un `id` unique selon `^[a-zA-Z][a-zA-Z0-9_-]{0,31}$` et un `label`. Entre 1 et 60 flèches définies par `from` et `to`, avec `label` facultatif. Chaque extrémité doit exister. Pas de boucle vers soi-même ni de flèche en double dans le même sens. Les libellés et le titre interne vont de 1 à 100 caractères.

| kind | Usage |
|---|---|
| flow | Organigramme, avec des conditions sur les flèches |
| hierarchy | Arbre avec une seule racine et un seul parent par autre élément |
| concept | Carte de concepts, liens nommés et cycles possibles |
| process | Étapes d’un processus |
| cause | Causes convergeant vers un effet mis en évidence |

Ces cinq représentations utilisent un graphe orienté à placement automatique. Les formes et positions ne se programment pas. Pour les grands diagrammes, agrandir puis faire glisser le dessin dans la fenêtre. Aucun script, style, attribut SVG, HTML ou langage Mermaid n’est interprété depuis le JSON.

## Compatibilité et choix techniques

Le validateur partagé entre import, édition et restauration accepte les deux formats chart. Les objets avancés possèdent leur propre version pour permettre une évolution indépendante. Aucune migration de la base IndexedDB ni des sauvegardes V1. Les UUID et l’historique restent attachés aux cartes. Restaurer une sauvegarde avec cette version ou une version ultérieure compatible. L’application antérieure ne connaît pas les nouveaux objets.

Chart.js (MIT) couvre les neuf types sur Canvas avec gestion des axes et des infobulles. Recharts aurait aussi permis des composants SVG dans React. Le choix de Chart.js permet ici de conserver une seule configuration par graphique et de limiter le nombre d’éléments dans le fil. Dagre (MIT) calcule les positions. React construit les formes SVG et insère les libellés comme texte. Cette approche évite un langage de diagrammes à interpréter. Les bibliothèques sont embarquées, chargées à la demande et mises en cache lors de la première ouverture en ligne de la version compilée. Les rendus éloignés de l’écran sont libérés.

## Extension historique V1.2

Les quinze exemples précédents restent disponibles. La galerie contient également neuf [exemples historiques](../public/histoire.json). Consulter le [guide Histoire](histoire.md) pour les champs period, le nouveau type history et les diagrammes family, dynasty et institutions.
