# Consignes pour les agents

- Lire `README.md` avant toute modification.
- La banque ne contient que des images, leurs fiches et l'atelier : aucun réglage de gameplay propre à un jeu
  (les besoins d'un jeu sont publiés par le jeu lui-même dans `games/<jeu>.json`).
- Toute modification se termine par `npm run check` (images et fiches, types, lint, tests) et `npm run format`.
- Ne jamais changer la structure des dossiers ni renommer un champ de `character.json` sans augmenter
  `major` dans `format.json` : les jeux suivent « la dernière » version de leur numéro majeur et casseraient.
- Une nouvelle pose s'ajoute au catalogue (`src/catalog/`) avec sa description pour le prompt ; le test
  `tests/catalog.test.ts` vérifie que chaque pose demandée par un jeu y figure.
- Un nouveau personnage s'ajoute à `characters/index.json` ; un nouvel objet de décor à `props/index.json`, avec
  sa fiche `prop.json` (nom, catégorie, largeur relative, images) ; un nouvel ennemi ou PNJ à `npcs/index.json`,
  avec sa fiche `npc.json` (nom, catégorie, hauteur ou largeur, variantes avec image et/ou animation).
- Un héros gardé à part (sa propre direction artistique, envoyé à aucun jeu sans demande) s'ajoute à
  `autres-heros/index.json`, avec sa fiche `heros.json` ; son identifiant ne reprend jamais celui d'un personnage.
- Une nouvelle planche d'animation s'ajoute au catalogue (`src/catalog/anim-*.ts`) : au plus 3 lignes, au plus 2
  mouvements par ligne (vérifié par `tests/animations.test.ts`) ; les planches importées vont dans
  `animations/<perso>/` avec leur fiche `animations.json`.
- Une nouvelle icône d'interface s'ajoute à `icones/` (PNG 64 px blanc sur transparent, fiche dans `icones.json`
  avec son origine, clé ajoutée à `index.json`) ; uniquement des sources CC0 (Kenney).
- Une matière ou un modèle 3D s'ajoute à `monde3d/` (WebP raccordable ou GLB, fiche dans `monde3d.json` avec son
  origine, clé ajoutée à `index.json`) ; uniquement des sources CC0.
- Une carte peinte (`cartes/<jeu>/`) ne se retouche pas à la main : elle est fabriquée par l'outil du jeu
  (`npm run cuisson` dans twr-dfs-friend), avec sa fiche `carte.json`.
- Textes et commentaires en français.
- Prompts d'images : toujours un PNG à fond transparent (`BACKGROUND` de `src/catalog/prompts.ts`), jamais de fond magenta, même en secours (vérifié par les tests).
