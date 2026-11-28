# Journal des modifications

## 1.3.0

### Corrigé
- **Tuiles décalées sur Foundry V14** (objets, toits) : depuis la V14, `x, y` désignent le point d'ancrage de la tuile (son centre). Les tuiles sont maintenant placées au centre en V14 et au coin avant.

### Ajouté
- Lumière de la scène selon l'export : jour (lumière globale, aucune obscurité), crépuscule ou nuit.
- Ordre d'empilement des tuiles (sol, meubles, dessus, toits) : `sort` en v12+, `z` en v11.
- Arbres en deux tuiles : le tronc au sol, le feuillage au-dessus des jetons (il s'efface quand un jeton passe dessous).
- Niveaux natifs V14 : un étage montre les niveaux du dessous jusqu'au rez-de-chaussée, avec une image transparente hors des bâtiments.
- Images déjà présentes dans les données de Foundry : elles ne sont pas renvoyées, le module utilise leur chemin.

## 1.2.0

### Ajouté
- Escaliers et passages reliés : zones « Téléporter le jeton » (d'une scène à l'autre en v12–v13), « Changer de niveau » pour les escaliers entre niveaux natifs V14, repères cachés en v11.
- Lecture du format d'export v4 (liaisons), compatibilité avec les exports v3.

## 1.1.0

Première version publiée dans ce dépôt : import en un clic des cartes Eugéa (fonds, murs, portes, fenêtres, lumières, tuiles, toits, notes MJ, étages en niveaux natifs V14 ou une scène par étage).
