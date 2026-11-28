# Eugéa Importer

**Foundry VTT module that imports Eugéa maps in one click · Module Foundry VTT qui importe les cartes Eugéa en un clic**

🇬🇧 [English](#english) · 🇫🇷 [Français](#français)

---

## English

**Foundry VTT** module (v11 to v14) that imports in one click the maps created with **[Eugéa](https://alexisrodenas.github.io/eugea-map-maker/)**, the tabletop RPG map editor ([source code](https://github.com/AlexisRodenas/eugea-map-maker)).

Everything is set up on import, nothing to adjust by hand:

- the background image of each level, the grid and scale, the lighting (day, dusk or night);
- **walls**, **doors** (normal, locked, secret), **windows**, portcullises and **ramparts** (stone walls, palisades, fortified gates);
- **lights** (torches, braziers, crystals…) with their colour and animation;
- every **object as a tile** (furniture, chests, barrels, your own images…), movable or hideable, in the right stacking order; **trees** as two tiles, the trunk on the ground and the canopy above tokens;
- **roofs** as tiles above tokens: they fade when a token enters the building or walks under a tree;
- **GM** numbers and notes as hidden drawings, traps as hidden tiles;
- **floors**: on Foundry **V14**, a single scene with native levels, and stairs linked by "Change Level" regions. On V11 to V13, one scene per floor, grouped in a folder and reachable from the navigation bar;
- **stairs and passages** (trapdoors, ladders, tunnels, portals…): "Teleport Token" regions that send the token to the other end, even on another scene (v12 and later).

### Installation

In Foundry: *Add-on Modules → Install Module*, paste this manifest URL and click *Install*:

```
https://github.com/AlexisRodenas/eugea-importer/releases/latest/download/module.json
```

Then enable **Eugéa Importer** in your world.

### Usage

1. In Eugéa: *Export → Foundry VTT*. You get a `.foundry.json` file that contains everything (images included).
2. In Foundry, **Scenes** tab: **Import an Eugéa map** button, then pick the file.

Images are uploaded to `Data/eugea/`, the scene is created with its thumbnail and opens straight away. The module also works on The Forge.

From a macro: `game.modules.get('eugea-importer').api.pick()`.

### Settings

**Floors**: *Automatic* (native levels on V14 and later, otherwise one scene per floor), *Native levels* or *One scene per floor*.

### Compatibility

| Foundry | Floors | Roofs | Stairs and passages |
| --- | --- | --- | --- |
| v11 | one scene per floor | *overhead* roof tiles | hidden markers for the GM (no regions in v11) |
| v12, v13 | one scene per floor | foreground tiles that fade, restricted light and weather | teleport regions, across scenes |
| v14 | native levels | fading tiles, in the level of their floor | "Change Level" for stairs, teleport for passages |

Since V14, a tile's position is its centre: the module takes this into account. If a Foundry version refuses a setting, the module falls back to a simpler one and tells you (for example one scene per floor if native levels fail).

What's new in each version is in the [changelog](CHANGELOG.md) (in French).

### Reporting a problem

Open an [issue](https://github.com/AlexisRodenas/eugea-importer/issues) with your Foundry version and, if possible, the `.foundry.json` file that causes the problem.

---

## Français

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

### Installation

Dans Foundry : *Modules complémentaires → Installer un module*, collez ce lien de manifeste puis cliquez sur *Installer* :

```
https://github.com/AlexisRodenas/eugea-importer/releases/latest/download/module.json
```

Activez ensuite **Eugéa Importer** dans votre monde.

### Utilisation

1. Dans Eugéa : *Exporter → Foundry VTT*. Vous obtenez un fichier `.foundry.json` qui contient tout (images comprises).
2. Dans Foundry, onglet **Scènes** : bouton **Importer une carte Eugéa**, puis choisissez le fichier.

Les images sont envoyées dans `Data/eugea/`, la scène est créée avec sa miniature et s'ouvre directement. Le module fonctionne aussi sur The Forge.

Depuis une macro : `game.modules.get('eugea-importer').api.pick()`.

### Réglages

**Étages** : *Automatique* (niveaux natifs sur V14 et plus, sinon une scène par étage), *Niveaux natifs* ou *Une scène par étage*.

### Compatibilité

| Foundry | Étages | Toits | Escaliers et passages |
| --- | --- | --- | --- |
| v11 | une scène par étage | tuiles *overhead* de type toit | repères cachés pour le MJ (pas de zones en v11) |
| v12, v13 | une scène par étage | tuiles au premier plan qui s'effacent, lumière et météo restreintes | zones de téléportation, d'une scène à l'autre |
| v14 | niveaux natifs | tuiles qui s'effacent, dans le niveau de leur étage | « Changer de niveau » pour les escaliers, téléportation pour les passages |

Depuis la V14, la position d'une tuile désigne son centre : le module en tient compte. Si une version de Foundry refuse un réglage, le module bascule sur une version plus simple et vous prévient (par exemple une scène par étage si les niveaux natifs échouent).

Les nouveautés de chaque version sont dans le [journal des modifications](CHANGELOG.md).

### Signaler un problème

Ouvrez une [issue](https://github.com/AlexisRodenas/eugea-importer/issues) en précisant votre version de Foundry et, si possible, le fichier `.foundry.json` qui pose problème.

## License · Licence

[MIT](LICENSE)
