# Eugéa Importer

Module **Foundry VTT** (v11 à v14) qui importe en un clic les cartes créées avec **[Eugéa](https://alexisrodenas.github.io/eugea-map-maker/)**, l'éditeur de cartes de JDR ([code source](https://github.com/AlexisRodenas/eugea-map-maker)).

Tout est posé à l'import, rien à régler à la main :

- l'image de fond de chaque niveau, la grille et l'échelle, la lumière (jour, crépuscule ou nuit) ;
- les **murs**, les **portes** (normales, verrouillées, secrètes), les **fenêtres**, les herses et les **remparts** (murailles, palissades, portes fortifiées) ;
- les **lumières** (torches, braseros, cristaux…) avec leur couleur et leur animation ;
- chaque **objet en tuile** (meubles, coffres, tonneaux, vos propres images…), déplaçable ou masquable, dans le bon ordre d'empilement ; les **arbres** en deux tuiles, le tronc au sol et le feuillage au-dessus des jetons ;
- les **toits** en tuiles au-dessus des jetons : ils s'effacent quand un jeton entre dans le bâtiment ou passe sous un arbre ;
- les numéros et notes **MJ** en dessins cachés, les pièges en tuiles cachées ;
- les **étages** : sur Foundry **V14**, une seule scène avec des niveaux natifs, et les escaliers reliés par des zones « Changer de niveau ». Sur V11 à V13, une scène par étage, regroupées dans un dossier et accessibles depuis la barre de navigation ;
- les **escaliers et passages** (trappes, échelles, tunnels, portails…) : des zones « Téléporter le jeton » qui envoient le jeton à l'autre bout, même sur une autre scène (v12 et plus).

## Installation

Dans Foundry : *Modules complémentaires → Installer un module*, collez ce lien de manifeste puis cliquez sur *Installer* :

```
https://github.com/AlexisRodenas/eugea-importer/releases/latest/download/module.json
```

Activez ensuite **Eugéa Importer** dans votre monde.

## Utilisation

1. Dans Eugéa : *Exporter → Foundry VTT*. Vous obtenez un fichier `.foundry.json` qui contient tout (images comprises).
2. Dans Foundry, onglet **Scènes** : bouton **Importer une carte Eugéa**, puis choisissez le fichier.

Les images sont envoyées dans `Data/eugea/`, la scène est créée avec sa miniature et s'ouvre directement. Le module fonctionne aussi sur The Forge.

Depuis une macro : `game.modules.get('eugea-importer').api.pick()`.

## Réglages

**Étages** : *Automatique* (niveaux natifs sur V14 et plus, sinon une scène par étage), *Niveaux natifs* ou *Une scène par étage*.

## Compatibilité

| Foundry | Étages | Toits | Escaliers et passages |
| --- | --- | --- | --- |
| v11 | une scène par étage | tuiles *overhead* de type toit | repères cachés pour le MJ (pas de zones en v11) |
| v12, v13 | une scène par étage | tuiles au premier plan qui s'effacent, lumière et météo restreintes | zones de téléportation, d'une scène à l'autre |
| v14 | niveaux natifs | tuiles qui s'effacent, dans le niveau de leur étage | « Changer de niveau » pour les escaliers, téléportation pour les passages |

Depuis la V14, la position d'une tuile désigne son centre : le module en tient compte. Si une version de Foundry refuse un réglage, le module bascule sur une version plus simple et vous prévient (par exemple une scène par étage si les niveaux natifs échouent).

Les nouveautés de chaque version sont dans le [journal des modifications](CHANGELOG.md).

## Signaler un problème

Ouvrez une [issue](https://github.com/AlexisRodenas/eugea-importer/issues) en précisant votre version de Foundry et, si possible, le fichier `.foundry.json` qui pose problème.

---

### English

Foundry VTT module (v11–v14) that imports maps made with **[Eugéa](https://alexisrodenas.github.io/eugea-map-maker/)** in one click, fully set up: background image per level, walls, doors (locked, secret), windows, ramparts, lights, separate objects and roofs as tiles (roofs fade when a token walks under them), hidden GM notes, floors (native Scene Levels with linked stairs on V14, one scene per floor on V11–V13), and stairs and passages as teleport regions (v12+).

Install with the manifest URL above, enable the module, then use *Scenes → Import an Eugéa map* and pick the `.foundry.json` file exported from Eugéa.

## Licence

[MIT](LICENSE)
