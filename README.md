# Sprite Bank

Banque de sprites partagée entre les jeux : les images des personnages (et bientôt des objets de décor),
versionnées, et récupérées par chaque jeu au moment de sa construction. Les dossiers sont rangés par type
d'image, jamais par jeu : un même sprite sert à tous les jeux.

## Principe

- La banque ne contient que des **images et leurs fiches** (`character.json`), rien de propre au gameplay
  d'un jeu : les coups, zones de frappe ou styles de combat restent dans chaque jeu.
- **Chaque jeu embarque une copie figée** d'une version de la banque. Une erreur dans la banque ne casse
  donc aucun jeu déjà publié, et un jeu ne reçoit les nouveautés qu'à sa prochaine construction.
- Une pose générée une fois sert à tous les jeux.

## Usage prévu

- **Personnages** (`characters/`) : pixel art 32 bits détaillé, utilisés par Fighting Friends, Foot Friends
  (foot en un contre un), Friend Toss (lancer de potes) et les futurs jeux qui reprennent ces personnages.
- **Objets de décor** (`props/`) : ceux de DKK (arbres, barils, barrières, stands du festival…), pour être
  réutilisés par d'autres jeux.
- **Autres héros** (`autres-heros/`) : des héros gardés à part pour leur direction artistique, comme le premier Tom
  de DKK Rock.
- **Ennemis, PNJ et boss** (`npcs/`) : ceux de DKK (fêtards, videurs, yétis, pigeons, DJ Boucle…), avec leurs
  planches d'animation.

## Contenu

```
characters/                  personnages, pixel art 32 bits détaillé
  index.json                 liste des identifiants, dans l'ordre d'affichage
  <id>/character.json        fiche : nom, couleur, taille, style, fichier de chaque pose, réglages
  <id>/<pose>.webp           une image par pose (fond transparent, détourée)
props/                       objets de décor (images sources de DKK), un dossier par famille
  index.json                 liste des identifiants
  <id>/prop.json             fiche : nom, catégorie, largeur relative, images (variantes), origine
  <id>/<n>.png               une image par variante (fond transparent)
npcs/                        ennemis, PNJ et boss (images sources de DKK), un dossier par famille
  index.json                 liste des identifiants
  <id>/npc.json              fiche : nom, catégorie, taille relative, variantes (image, animation), origine
  <id>/<n>.png               image source d'une variante
  <id>/<n>-anim.png          sa planche d'animation (décrite dans npc.json : taille d'une image, lignes, vitesse)
autres-heros/                héros à part, avec leur propre direction artistique
  index.json                 liste des identifiants
  <id>/heros.json            fiche : nom, description, poses (images, planche d'animation), scènes, origine
  <id>/<nom>.webp            image d'une pose ; <nom>-jeu : sa version de jeu ; <nom>-anim : sa planche
multimons/                   multimon : créatures compagnons qui évoluent (12 évolutions chacune)
  index.json                 liste des identifiants
  <id>/multimon.json         fiche : nom, type, couleurs, identité, et chaque évolution (nom, apparence, image)
  <id>/<nn>.webp             image d'une évolution (01.webp à 12.webp), fond transparent
monde-multimon/              monde des multimon : dresseur, gardiens de zone, badges, œuf, coffre
quartiers/                   quartiers isométriques : bâtiments par personnage, tours, terrain, effets
  index.json                 liste des identifiants
  <id>/element.json          fiche : nom, catégorie, usage, apparence, cadrage, variantes (poses, états, image)
  <id>/<n>.webp              image d'une variante (1.webp, 2.webp…), fond transparent
animations/                  planches d'animation des personnages (un dossier par personnage qui en a)
  norme.json                 gabarit commun à toutes les planches : case, taille debout, ligne de sol
  <perso>/animations.json    fiche : chaque planche, sa grille (taille d'une case) et ses animations
  <perso>/<planche>.webp     la planche rangée : une ligne par animation, fond transparent
icones/                      icônes d'interface (HUD) : Kenney, CC0, blanc sur transparent, 64 × 64 px
  index.json                 liste des clés (une clé = un fichier <clé>.png)
  icones.json                licence, et fiche de chaque icône : nom, catégorie, image, origine (pack Kenney)
  <clé>.png                  l'icône, à teinter dans le jeu
monde3d/                     matières raccordables et modèles pour un monde en vraie 3D (CC0)
  index.json                 liste des clés
  monde3d.json               licence, et fiche de chaque élément : nom, catégorie, fichiers, origine
  <clé>-c.webp, -n.webp      matière : couleur et relief (carte de normales OpenGL)
  nature.glb                 végétation et rochers, un modèle par nom (compression meshopt)
cartes/                      cartes de jeu peintes d'avance (une image par morceau de carte)
  index.json                 liste des cartes
  <carte>/carte.json         jeu, date de cuisson, taille et pied de chaque vignette
  <carte>/vue-<n>/           tuiles vues depuis le siège n : <x>_<y>.webp (couleur), <x>_<y>-h.webp (hauteurs), loin.webp
  <carte>/vignettes/         bâtiments et objets détourés : <nom>.webp, <nom>-h.webp (hauteurs et étoffes d'équipe)
  <carte>/icone/             icône de l'application du jeu, en PNG (écran d'accueil du téléphone)
games/<jeu>.json             besoins d'un jeu : poses communes, poses et accessoire de chaque style
                             (publié par le jeu lui-même, ex. `npm run needs` dans Fighting Friends)
references/                  images de style à joindre aux prompts, et a-generer.json : les images qui manquent encore
format.json                  version du format des fichiers (numéro majeur des versions)
scripts/validate.mjs         vérification des images et des fiches (lancée avant chaque version)
scripts/copy-for-game.mjs    copie dans un jeu des seules images qu'il demande
src/                         l'atelier (catalogue des poses, prompts, mannequins guides, import, export)
tests/                       le catalogue couvre bien les besoins de chaque jeu
```

Le format de `characters/` est celui de `public/assets/characters/` de Fighting Friends : un dossier par
personnage, prêt à copier tel quel.

## Versions

À chaque changement sur `main`, l'automatisme **Vérifier et versionner** contrôle la banque
(`node scripts/validate.mjs`) puis pose le tag suivant : `v2.0`, `v2.1`, `v2.2`…

Historique du format : **v1** rangeait les personnages dans `collections/fighting-friends/` ; **v2** les
range dans `characters/` (les dossiers ne portent plus le nom d'un jeu).

- Un ajout ou une retouche (nouvelle pose, nouveau personnage, image refaite) donne une **version
  mineure** : les jeux qui suivent « la dernière v2 » la récupèrent à leur prochaine construction.
- Un changement de format qui casserait les jeux (dossiers réorganisés, champs renommés) passe par une
  **nouvelle version majeure** (`major` dans `format.json`) : chaque jeu reste sur son numéro majeur tant qu'il n'a pas été
  migré.
- Un jeu peut aussi se figer sur une version exacte (`v2.4`) si une nouveauté lui pose problème.

## Utiliser la banque dans un jeu

Le jeu déclare la version qu'il veut et son nom de jeu (exemple de Fighting Friends, `sprites.json`) :

```json
{ "repo": "https://github.com/piascwal/sprite-bank", "game": "fighting-friends", "version": "v2" }
```

Un script de construction (`npm run sprites` dans Fighting Friends) trouve le tag correspondant
(`v2` = le plus récent des `v2.x`), le télécharge, puis lance le script de la banque de cette version :

```bash
node scripts/copy-for-game.mjs <jeu> <dossier de destination>
```

Avec un troisième argument (`<dossier des objets de décor>`), il copie aussi les objets que le jeu demande
dans ses besoins (`"props": ["nature", "vache"]` : identifiants, catégories, ou `"*"` pour tous).

Il ne copie que les images **demandées par ce jeu** (`games/<jeu>.json`) : pour chaque personnage, les poses
communes du jeu, plus celles de son style. Un jeu qui ne demande que les portraits ne reçoit que les
portraits. Les fiches copiées ne citent que ces images. Le dossier copié n'est pas versionné dans le dépôt
du jeu : il est refait à chaque construction.

## L'atelier

L'atelier est publié sur **https://piascwal.github.io/sprite-bank/**. Pour chaque personnage, il montre les
images de la banque, ce qui manque **jeu par jeu** (« Fighting Friends : 26 / 28 »), le prompt de chaque
pose, le mannequin guide, et permet d'importer, régler et exporter.

Pensé pour le téléphone, il est rangé en **univers** (barre du bas) : **Héros** (les personnages, et les **Autres héros** gardés à part),
**Multix** (multimon et leur monde), **DKK** (décor, ennemis et PNJ) et **Communs** (éléments communs des
cartes isométriques). L'univers Héros s'ouvre sur une **grille de têtes** (`src/ui/heroes-home.ts`) : pour
le jeu choisi en haut (ou tous), chaque tête dit ce qu'il reste à créer (poses, planches d'animation, éléments
de quartier, d'après `games/<jeu>.json`, voir `src/catalog/game-needs.ts`) et, en jaune, ce qui attend l'export.

La fiche d'un héros (`src/ui/char-panes.ts`) sépare deux usages :

- **Voir** : seulement ce que la banque a déjà, en grand. Les animations y jouent dans leurs vignettes
  (`src/ui/anim-gallery.ts`) ; toucher une image ouvre son détail, où la refaire est replié.
- **À créer** : seulement ce que les jeux demandent et qui manque, avec les prompts et l'import. Les poses sont
  d'abord proposées en planches de 6 (`src/ui/poses-pane.ts`) ; les animations qu'aucun jeu ne demande sont
  dans le repli « Reste du catalogue ».

Dans les deux, quatre types d'images (**Poses**, **Animations**, **Quartier**, **Attaques**) avec leur compte, et le jeu
choisi. Le reste (style, taille, couleur, départ guidé, tenues, .zip) est dans le volet **Réglages**
(`src/ui/hero-settings.ts`). Le détail d'une planche ou d'un élément s'ouvre dans un **volet du bas**
(`src/ui/bottom-sheet.ts`) : la liste derrière ne bouge pas. Chaque héros a son adresse (`#heros/mat`,
`src/ui/router.ts`) : le bouton Retour du téléphone ferme le volet ou revient aux têtes, et une page rechargée
rouvre le même héros.

L'apparence est neutre, claire ou sombre selon l'appareil : la couleur vient des sprites et des états. Les
couleurs sont dans `src/styles/tokens.css` ; les libellés s'écrivent en minuscules, sans capitales.

Les images importées restent sur l'appareil (IndexedDB, marquées « À envoyer » ou « Pas encore exportée ») jusqu'à ce que la banque les
ait, dans tous les onglets (multimon compris). Au démarrage, l'atelier demande au navigateur un **stockage
protégé** (`navigator.storage.persist()`), pour qu'il ne les efface pas de lui-même quand il manque de place ;
fermer ou recharger la page avec des images en attente demande confirmation.

### Export global

Le bouton **Exporter**, toujours en haut à droite, compte les images importées et pas encore
exportées, tous onglets confondus (`src/ui/global-export.ts`). Il ouvre la liste de tout ce qui est à envoyer,
cochée par défaut ; ce qui est déjà parti dans un `.zip` (en attente d'intégration) est décoché. La sélection
part dans **un seul `.zip` rangé comme la banque** (`characters/`, `animations/`, `quartiers/`,
`monde-multimon/`, `multimons/`), à déposer à la racine du dépôt. Chaque partie de l'atelier y déclare ce
qu'elle a à envoyer (`src/assets/export-sources.ts`). Un .zip d'un seul héros (volet
**Réglages**) ou d'un seul élément reste possible.

### Les jeux se reconstruisent tout seuls

Après chaque nouvelle version, l'automatisme de la banque relance la construction de chaque jeu qui l'utilise
(job `rebuild` de `.github/workflows/version.yml` : Fighting Friends, Foot Friends, Friend Toss, Multix,
Skate Aventure, Smash Friends, Tower Defense Friends, Worms Friends). Un nouveau jeu qui utilise la banque s'ajoute à cette
liste. Il faut une fois pour toutes le secret **`JEUX_TOKEN`** dans le dépôt de la banque : un jeton GitHub
« fine-grained » (Settings → Developer settings → Personal access tokens), limité à ces dépôts, avec la
permission **Actions : Read and write**. Sans ce secret, rien n'est relancé (un avertissement le signale) et
il faut faire **Run workflow** dans l'onglet **Actions** de chaque jeu.

## Vrai pixel art et poids des images

`npm run alleger` (`scripts/alleger.ts`) passe les images dessinées de la banque (poses, planches, multimon,
monde, quartiers) en vrai pixel art, **sous le même nom et à la même taille** : les jeux n'ont rien à changer.
Pour chaque image, il garde la conversion la plus légère qui ne se voit pas, d'après l'écart mesuré avec
l'original (silhouette et couleur, `bestPixelize` dans `src/assets/pixel-grid.ts`) :

- dessin à vrais gros pixels (la plupart des poses) : **Depix à l'identique**, une couleur par gros pixel,
  sans rien déplacer ;
- dessin fin (trait d'un pixel : quartiers, multimon, planches 32 bits) : palette limitée et alpha franc ;
- si même cela se voit, ou si l'image vit de sa transparence en dégradé (lueurs, effets d'attaque), elle est
  gardée telle quelle.

Le résultat est enregistré en **WebP sans perte** (aucun pixel ne bave ensuite). Le script peut être relancé :
une image déjà sans perte est laissée. Les objets et PNJ de DKK sont déjà du vrai pixel art : leurs PNG ont
seulement été réencodés en WebP sans perte (`npm run alleger -- props npcs`, pixels identiques, 17 → 10 Mo) ; les
jeux qui citent encore un nom en `.png` demandent d'abord le `.webp`. Les icônes restent en PNG.

### Avant/après à l'import

À l'import d'une planche d'animation (ou d'une planche de tenue), l'atelier montre l'**avant** et l'**après**
(agrandis sans lissage, zoom réglable) et l'écart mesuré avec l'original. Trois réglages, recalculés à chaque
changement : le nombre de **couleurs** de la palette commune, **chercher la grille du dessin** (sinon lecture
directe sur une grille de 1 px) et **retirer les pixels seuls**. Un
avertissement dit ce qui risque de se voir (gros pixels irréguliers, transparence en dégradé, écart visible).
La planche est enregistrée sans perte (PNG ; WebP sans perte une fois dans la banque). Le panier combiné, lui,
convertit sans demander (réglages par défaut).

Si aucun réglage ne donne un résultat propre, **garder l'original** enregistre la planche telle quelle : l'export
global la liste dans `a-retravailler.json` (chemins depuis la racine de la banque). À l'intégration, Claude
reprend ces planches lui-même (itérations de Depix ou script) jusqu'à un vrai pixel art propre ; tant qu'elles
sont listées dans le `a-retravailler.json` de la banque, `npm run alleger` les saute.

**Image d'origine à l'export.** Quand l'import d'une planche signale quelque chose (taille, grille, images
manquantes, original gardé), l'atelier garde aussi l'image générée par l'IA. L'export la range à part dans
`sources-import/` (même chemin que la planche, suffixe `.source`, une seule fois pour un panier combiné), avec
`sources-import/alertes.json` : `{ planche: { alertes, source } }`. À l'intégration, Claude compare la source et
le résultat pour corriger la planche lui-même, décider qu'il faut la régénérer (`a-refaire.json`) ou améliorer
l'algorithme. Ce dossier n'entre jamais dans la banque.

## Objets de décor

Les objets de DKK sont rangés par famille (`props/<id>/`), avec leurs variantes (`1.webp`, `2.webp`…, ou
`image.webp` s'il n'y en a qu'une). Ce sont les images **sources** de DKK (`assets-sources/`), pas ses images de
jeu : chaque jeu les met à sa taille. La **largeur** de chaque fiche est relative, reprise de DKK : un
personnage y mesure environ 21 unités de haut, une vache 19 de large, une voiture 59. Elle garde les objets
à la bonne échelle les uns par rapport aux autres. L'onglet **Objets de décor** de l'atelier les montre.

Un objet ou un PNJ généré par IA garde dans sa fiche (`prop.json`, `npc.json`) le champ **`prompt`** : le texte
exact envoyé au générateur, avec l'image à joindre s'il y en avait une. On peut ainsi refaire le même objet
(autre lieu, autre personnage) et savoir ce qui manque.

### Images à générer

Planches de skate du duo (`src/catalog/prompts-duo.ts`) : joindre `references/reference-8bits-mat.png` ou
`references/reference-8bits-mar-1.png`, le personnage en 8 bits sur sa planche, découpé dans `p8_skate_base`.
`p8_skate_tandem` et ses suites (`src/catalog/prompts-tandem.ts`) montrent les deux ensemble : joindre les deux références.

`references/a-generer.json` liste, lot par lot (un lot = un lieu), les images qui n'existent pas encore : futur
identifiant, nom, prompt complet et image de style à joindre (`references/skate-aventure-style.png` : le
niveau 1 de Skate Aventure, ciel passé en gris pour transmettre le trait et le grain sans le coucher de soleil).
Le lot « planches » a la sienne : les dix planches de skate que le jeu dessine en code (`references/skate-aventure-planches.png`).
Quand une image arrive, elle est rangée dans `props/` ou `npcs/` avec son prompt dans sa fiche, et sa ligne est
retirée de la liste. Ce dossier n'est jamais copié dans les jeux. Vérifié par `tests/a-generer.test.ts`.

## Ennemis, PNJ et boss

Les ennemis de DKK sont rangés par famille (`npcs/<id>/`), une variante par apparence (fêtard 1 à 16, pigeon
1 à 4…). Chaque variante a son image **source** (`<n>.webp`) et, quand DKK l'a animée, sa **planche
d'animation** (`<n>-anim.webp`). Sa description (dans `npc.json`, champ `animation`) donne la taille d'une
image (`frameWidth`, `frameHeight`) et, pour chaque animation (repos, marche, attaque, touché…), sa ligne dans
la planche, son nombre d'images et sa vitesse. La taille de la famille est relative : `height` (un héros
mesure 20) ou, pour les grands boss, `width`. L'onglet **Ennemis & PNJ** de l'atelier les fait jouer.

Un jeu les demande dans ses besoins (`"npcs": ["boss", "fetard"]`, ou `"*"`), et `copy-for-game.mjs` les
copie dans un 4e dossier.

## Autres héros

`autres-heros/` range des héros qui ne suivent pas le style commun de `characters/` et qu'aucun jeu ne doit recevoir
sans le demander (un personnage de `characters/`, lui, part dans tous les jeux de combat). L'atelier les montre dans
**Héros**, écran **Autres héros**.

Le premier est **`tom-dkk`**, le Tom d'origine de DKK Rock (chauve, lunettes rondes, maillot bleu numéro 10, guitare
sunburst), gardé pour un jeu à lui. Trois personnages à ne pas confondre : `tom-dkk` ; `tom` dans `characters/`, un
autre Tom (roux, débardeur gris) ; et `toto`, qui reprend le rôle de Tom dans DKK Rock.

Dans sa fiche, la première pose sert de vignette ; chaque pose a ses images (grand format, puis `-jeu` : la version de DKK) et parfois une planche
(`animation`) : taille d'une image, `pied` (abscisse du milieu des pieds), `densite` (pixels d'image par pixel de jeu de
DKK, pour garder les planches à la même échelle) et ses mouvements. Ces planches gardent leur propre grille, pas le
gabarit commun. `scenes` liste les images où il apparaît avec d'autres : des références, jamais copiées dans un jeu.

Un jeu les demande dans ses besoins (`"autresHeros": ["tom-dkk"]`, ou `"*"`), et `copy-for-game.mjs` les copie dans
un 12e dossier.

## Multimon

Les multimon sont des créatures compagnons originales, une par type (feu, eau, plante, foudre, glace,
cosmos), qui évoluent du bébé tout mignon à une forme ultime extrêmement puissante, en 12 évolutions. Leur
fiche (`multimons/<id>/multimon.json`) donne l'**identité** gardée à toutes les évolutions (couleurs, marque
« × », yeux…) et, pour chaque évolution, son nom et ce qui la distingue (`look`), plus son image (`file`)
une fois générée. Les règles de jeu (points pour évoluer…) restent dans le jeu.

L'onglet **Multimon** de l'atelier donne le prompt de chaque évolution (`src/catalog/multimons.ts`). Celui
de l'évolution 1 est **complet** (style, identité, apparence, cadrage, fond, format). Les suivants, à
envoyer avec l'image de l'évolution précédente, sont **courts** : « fais évoluer X en Y, plus puissant : »
suivi des seuls ajouts (`look`), du cadrage (de 45 % à 95 % de l'image) et du rappel du fond. Un `look` ne
décrit donc que ce que l'évolution gagne, sur le corps et l'équipement : pas d'aura, de particules ni
d'objets en orbite, pour que les images servent aussi de personnages animés sans retouche. Les
images s'importent dans l'atelier (PNG à fond transparent) puis s'exportent en `.zip` à déposer dans
`multimons/`.

Un jeu les demande dans ses besoins (`"multimons": ["*"]`, des identifiants ou des types), et
`copy-for-game.mjs` les copie dans un 5e dossier.

### Monde des multimon

Tout ce qui entoure les créatures dans l'Aventure de Multi Fusion (`monde-multimon/`) : le dresseur (le
joueur), les six gardiens de zone (boss), les badges de zone, l'œuf de rencontre et le coffre du niveau
bonus. Chaque élément a une ou plusieurs variantes (poses, états). Même style que les multimon ; l'onglet
**Monde** de l'atelier donne le prompt complet de la 1re variante (`src/catalog/monde.ts`), puis un prompt
court pour les suivantes, avec l'image de la 1re jointe. Un jeu les demande dans ses besoins
(`"monde": ["*"]`, des identifiants ou des catégories : personnage, insigne, objet), et `copy-for-game.mjs`
les copie dans un 6e dossier.

### Quartiers isométriques

Pour les jeux de stratégie en vue isométrique (`quartiers/`), même direction artistique que les
personnages : chaque personnage a son **quartier**, dont les bâtiments ont la même fonction d'un quartier à
l'autre (QG avec une image par âge, les autres une image par niveau de 1 à 5 : atelier, commerce, vestiaire, tour de garde, stand de tir, laboratoire,
monument) mais un look à lui (le bar du Lez de LOLO, le festival de glisse de MAT…), plus sa **recrue**. S'y
ajoutent les éléments communs aux cartes : tours d'avenue, camps neutres, boss, colis, antenne relais,
textures de sol (`tuiles`, `"texture": true` : carrés vus de dessus, raccordables, en style peint et non en pixel art, que le jeu répète et projette lui-même ; `src/catalog/textures-sol.ts`), relief, ruines, objets de décor (catégorie `decor` : végétation, mobilier, rochers, fleurs, bord de l'eau, place, fête, véhicules, panneaux, lisière de forêt), objectifs neutres (camps, mascottes géantes et leur scène, stand de la boutique, plantes à cueillir), hautes herbes, objets de la boutique (catégorie `objet` : icônes d'inventaire), effets (une variante par image de l'effet) et éléments par défaut (`defaut-*`, groupe « Par défaut (tous les héros) » : les 8 bâtiments avec un EMBLÈME lisible par type, la recrue de mêlée et la recrue tireur avec leurs animations, et deux planches d'attaques génériques ; le drapeau, les toiles et les vêtements d'équipe y sont en blanc pur, seul blanc de l'image, pour que le jeu les peigne à la couleur de l'équipe ; un jeu s'en sert quand un héros n'a pas encore les siens) et attaques des héros (catégorie `attaque`, `<perso>-attaques` : une planche par héros, une ligne par attaque — attaque de base, capacité 1, capacité 2, ultime — et 4 images par ligne : départ, en vol ou pleine amplitude, impact, dissipation ; projectiles dessinés vers la droite ; visibles dans le groupe « Attaques » et dans le quartier du héros). Les
fiches `element.json` ont le même format que celles du monde des multimon, avec en plus `hero` (le
personnage du quartier). L'atelier (fiche du héros, ou **Communs**) donne les prompts (`src/catalog/quartiers.ts`)
et importe les images. Pour économiser les générations, chaque élément a un prompt de **planche** : toutes
ses variantes sur une seule image, en grille (2 × 1, 2 × 2 ou 4 × 2, `sheetLayout`). À l'import, l'atelier
découpe la planche (`src/assets/grid-cut.ts` : coupes régulières décalées vers les bandes de fond vides),
détoure chaque case et la range dans sa variante : les fiches gardent une image par variante, rien ne
change pour les jeux. Chaque type de bâtiment a sa propre silhouette, décrite dans sa fiche, pour qu'on les
distingue d'un coup d'œil. Les recrues, la bestiole et le boss ont aussi une **planche d'animation**
(`<id>-anim` : marche, attaque, KO) : la fiche ajoute `rows` (nom, nombre d'images, cadence et action de chaque
ligne) et ses variantes sont les images, dans l'ordre de lecture, non recadrées. Un jeu les demande dans ses besoins (`"quartiers": ["*"]`, des identifiants, des
catégories ou des personnages), et `copy-for-game.mjs` les copie dans un 8e dossier.

Trois tailles de génération, au choix : **une image** (une variante), **la planche d'un élément** (toutes ses
variantes) ou **la planche du groupe** : tout le quartier d'un personnage (`src/catalog/quartier-planche.ts`,
une ligne par bâtiment) ou toute une catégorie commune (`src/catalog/categorie-planche.ts`, une ligne par
élément, répartie sur plusieurs images au-delà de 6 éléments). Tous ces prompts demandent un PNG à fond
transparent.

## Planches d'animation des personnages

Les IA d'images savent maintenant générer une **planche d'animation** entière d'un coup (au plus 3 lignes,
deux mouvements pouvant partager une ligne). Le volet **Animations** de la fiche d'un personnage (à côté de
ses **Sprites**, sous le même choix de personnage) propose un catalogue de planches rangé par **type de jeu**,
c'est-à-dire par point de vue (`src/catalog/anim-groups.ts`) : vu de côté (combat ; plateforme et
déplacements ; hors combat), dessus incliné (aventure façon zelda-like ; RPG), vue du dessus verticale,
isométrique. Un jeu de combat et un jeu de plateforme partagent leurs planches ; un jeu vu de dessus non.
Les planches du catalogue sont :

- **Combat** (vue de côté) : garde et marche, coups de poing, coups de pied, accroupi, sauts et ruées,
  parades et coups reçus, relevé et KO, entrée/victoire/défaite (`src/catalog/anim-combat.ts`) ;
- **Combos** montrés d'un seul tenant, transitions comprises : Rafale, Lanceur, Balayage
  (`anim-combos.ts`) ;
- **Coups du style** : les coups spéciaux (d'après les gestes que le jeu demande au style), le combo qui
  finit par un spécial, le super, les projectiles et l'animal de compagnie (`anim-style.ts`) ;
- **Autres vues** : RPG, aventure façon zelda-like, isométrique et vue du dessus, une ligne par direction
  (la gauche s'obtient en miroir) (`anim-views.ts`) ;
- **Hors combat** : repos/marche/course, émotions, postures (s'asseoir, s'allonger, se relever), sauts,
  célébrations, effort, dépassement de soi, objets, relations, acrobaties… (`anim-life.ts`, `anim-life-2.ts`).

**À créer** donne une ligne par planche manquante, avec son bouton **Prompt** et son import : copier le prompt,
le coller dans l'IA avec l'image de garde du personnage (rappelée en haut), puis importer l'image obtenue sur la
même ligne, ou depuis le bandeau **Prompt copié** en haut de la fiche, qui garde la dernière pose, planche ou
panier copié (pratique sur téléphone, en revenant de l'appli d'IA). Les planches
importées sont gardées sur l'appareil jusqu'à l'export, et oubliées d'elles-mêmes une fois dans la banque. Le prompt demande un PNG à fond transparent, jamais de fond magenta. L'atelier retrouve chaque image grâce aux bandes de
fond vide (les étiquettes de texte éventuelles sont ignorées) et range la planche en **grille régulière** :
une ligne par animation, chaque image centrée sur le personnage et posée sur la ligne de sol de sa ligne
d'origine (un saut garde sa hauteur). Un aperçu animé permet de vérifier ; un avertissement signale une
image manquante ou en trop, des images collées (séparées automatiquement) ou une image retournée (remise
à l'endroit). Le **banc d'essai** (lien sous les genres, dans **Voir**) fait jouer toutes les planches du personnage (un défilé, puis
chaque animation seule, avec ralenti, cases et ligne de sol, pelure d'oignon) pour repérer ce qui accroche. **Exporter** donne un `.zip` à déposer dans `animations/`.

### Planches à refaire

`animations/a-refaire.json` liste, par personnage, les planches abîmées et la raison (taille fausse, pixels en
pâtés, dessin irrégulier). Claude la remplit à l'intégration d'un export, en mesurant chaque case. L'atelier
marque ces planches d'une étiquette rouge **À régénérer**, bien distincte de l'étiquette jaune **Pas encore
exportée** (importée sur l'appareil), et les compte dans **À créer**. La raison s'affiche dans le volet de la planche. La
ligne est retirée quand une nouvelle version est intégrée. Un import fait sur l'appareil qui a raté (images manquantes, ou image coupée ou
abaissée de 32 px ou plus) est marqué **À vérifier**, avant même l'export
(`importFailure` de `src/assets/redo-list.ts`). Le fichier n'est pas copié dans les jeux.

### Prompts éprouvés

Quand le prompt construit depuis le catalogue a raté et qu'un texte écrit à la main a donné la planche gardée,
ce texte est rangé dans `src/catalog/prompts-eprouves.ts` (« {nom} » à la place du personnage) : grabs, flips,
élan et figures spéciales du skate 8 bits. `buildSheetPrompt` le donne alors tel quel, suivi d'un rappel des
règles communes, pour refaire la même planche avec un autre personnage.
Les grabs et les figures spéciales ont une seule POSE CLÉ par figure (`POSES_CLES`) : l'IA les dispose
comme elle veut (2 lignes de 3, 3 lignes de 2…). L'import les retrouve dans l'ordre de lecture
(`findKeyPoses`) et répète chaque pose sur toutes les images de son animation (`keyPoseRows`).
La rampe, la vie du skateur et l'attente (`prompts-poses-skate.ts`) sont des grilles de poses clés plus courtes que leur
planche : elles se rangent à la main, chaque pose répartie sur les images de son animation.

### Départ d'un héros

Un nouveau héros s'ouvre sur **Départ du héros** (le volet **Réglages** le rouvre) : d'abord son
image de garde 32 bits, d'après une photo et un héros existant comme modèle de style (avec la tenue en
option), puis la posture de base de chaque autre look (8 bits, 16 bits, isométrique), d'après sa nouvelle
image de garde et la même planche faite pour le modèle (**Modèle** la copie). Voir `src/catalog/hero-start.ts`.

### Planches de poses

En tête de **À créer**, **Poses** : les poses fixes qui manquent au héros (filtrées par le jeu choisi) sont
regroupées par planches de 6 au plus (2 lignes de 3), une planche « corps » et une « grosse tête » à part ; décor,
portrait, effets et animal gardent leur prompt d'une image (`src/catalog/pose-sheet.ts`). Une génération par planche :
on joint l'image de garde au prompt, on importe la planche, l'atelier la redécoupe (`findFrames`) et range chaque image
dans sa pose, exactement comme un import seul. Si le nombre d'images trouvées ne colle pas, rien n'est importé.
Le format des poses ne change pas : les jeux reçoivent toujours une image par pose.

### Jeu choisi, prompt de référence, coller

Le jeu choisi à l'accueil ou dans la fiche (« Pour ») filtre tout ce qu'elle montre : planches, poses et quartier.
Le skate a ses propres groupes (Skate 8 bits,
Skate 16 bits). Le volet d'une planche montre son **prompt de référence** en entier : on peut le
retoucher (gardé sur l'appareil pour cette planche, donc pour ce look, avec « {nom} » à la place du
héros) et revenir à la référence. Le texte copié part avec l'import suivant (champ `prompt` de la planche
dans `animations.json`) : à l'intégration, un prompt qui a donné une bonne planche peut rejoindre
`src/catalog/prompts-eprouves.ts`. **Coller** importe l'image copiée dans l'appli d'IA sans passer par
la galerie.

### Panier : plusieurs planches en une génération

Chaque planche du personnage (hors effets et animal) a une case **panier**. Les planches cochées (un seul
héros par panier) donnent un **prompt combiné** : une seule grande planche, les blocs l'un sous l'autre, les
lignes numérotées d'un bout à l'autre (`src/catalog/anim-basket.ts`). L'image importée depuis le panier est
découpée et chaque bloc est rangé dans sa planche, comme un import ordinaire (`src/ui/anim-basket.ts`). Une
**jauge** montre le nombre d'images demandé, la plus grosse génération réussie et la plus petite ratée
(images manquantes ou en trop), retenues sur l'appareil : elle guide sans rien interdire.

Pendant l'import du panier, le volet montre l'étape en cours ; ensuite il liste chaque planche avec son état
(OK, Retouchée, À vérifier, Rien trouvé) et un bouton Voir qui ouvre son aperçu. Chaque planche ne garde que
les alertes de ses lignes et de ses animations. L'aperçu animé d'une planche a un zoom (−, +, 1:1, Ajuster) au
plus proche voisin, pour voir les vrais pixels de près ou le rendu en petit. Un import local douteux est
marqué **À vérifier** : le régénérer, ou l'exporter tel quel pour l'avis de Claude.

### Gabarit commun

Toutes les planches, de tous les personnages et de toutes les vues, suivent le même gabarit
(`animations/norme.json`) : **case de 256 × 256**, personnage **debout de 192 px**, **ligne de sol à 248 px**
du haut de la case (pieds posés dessus, centrés horizontalement sur la masse du personnage). Un jeu peut
donc enchaîner n'importe quelles planches sans retouche : même taille, même échelle, mêmes pieds.

L'import de l'atelier y ramène chaque planche d'elle-même. L'IA dessine le personnage à une taille qui
change d'une planche à l'autre (et parfois d'une ligne à l'autre) : l'atelier mesure sa taille debout sur
chaque ligne, d'après la hauteur des images corrigée par la posture du mouvement (accroupi ≈ 0,77, assis
≈ 0,65, bras levés > 1, couché : ignoré ; voir `src/catalog/anim-heights.ts`), puis met la planche à
l'échelle. Une ligne dessinée nettement plus petite ou plus grande que le reste (plus de 10 %) est remise à
la taille commune à part, avec un avertissement. Une image trop haute pour la case (grand saut) est
abaissée, une image trop large est coupée, avec un avertissement dans les deux cas. Les effets et l'animal
de compagnie n'ont pas de taille debout : ils sont seulement réduits s'ils dépassent de la case. Une
planche importée sur l'appareil avant ce gabarit y est remise au rechargement de l'atelier.

`npm run validate` refuse toute planche hors gabarit (case, `sol`, `hauteurDebout`, taille de l'image).
Un nouveau mouvement qui n'est pas debout s'ajoute à `src/catalog/anim-heights.ts`.

La fiche `animations/<perso>/animations.json` décrit chaque planche comme les planches des ennemis :
`frameWidth`, `frameHeight`, la ligne de sol (`sol`) et la taille debout (`hauteurDebout`) du gabarit et,
pour chaque animation, sa ligne (`row`), son nombre d'images, sa vitesse
(`fps`) et si elle boucle. Un jeu demande les planches dans ses besoins (`"animations": ["combat", "vie_base"]` :
familles, identifiants de planche, ou `"*"`), et `copy-for-game.mjs` les copie dans un 7e dossier.

## Les looks d'un personnage

Un personnage garde une seule identité (visage, coiffure, tenue, couleurs), mais peut exister dans
plusieurs **looks**, rangés comme des poses de son dossier :

- le look **combat** (par défaut) : pixel art 32 bits détaillé, proportions réalistes (`idle`, `jump`…) ;
- le look **grosse tête** : la tête seule, sans corps, une image par expression (`head_ready`,
  `head_fly`, `head_power`, `head_hit`, `head_win`, `head_sad`), décrit dans `src/catalog/head-poses.ts`.

Un look est nommé d'après son style, jamais d'après un jeu : n'importe quel jeu peut le demander dans ses
besoins. Un futur look (vue de dessus pour un RPG…) s'ajoute de la même façon, dans son propre fichier.

Le look **8 bits** a ses propres planches d'animation (groupe « De côté · Look 8 bits »,
`src/catalog/anim-pixel8.ts`) : le même personnage simplifié façon console 8 bits, 4 images au plus par
animation, au même gabarit que les autres planches. Ses animations s'appellent `p8_…` pour ne jamais se
confondre avec celles du look 32 bits.

C'est une bibliothèque complète, pensée pour qu'un jeu simple paraisse vivant par la seule variété des
gestes (24 planches, près de 140 animations) :

- **l'essentiel** (`anim-pixel8.ts`) : repos, marche, course, saut, grimper ; coup, lancer, touché, KO, victoire ;
- **la vie intérieure** (`anim-pixel8-emotions.ts`) : émotions de base et fines, humeurs poussées à fond,
  gestes d'attente, dialogue, sommeil. Une émotion se lit à la posture, puis à un petit symbole 8 bits
  au-dessus de la tête (cœur, goutte, point d'exclamation, Z) : ce sont les seuls effets permis, et le prompt
  les nomme (champ `effects` de la planche) ;
- **les mouvements** (`anim-pixel8-mouvements.ts`) : saltos, roulade, chute ; plonger, nager ; escalader,
  se suspendre, liane ; ramper, pousser, porter ; gags rétro (étourdi, électrocuté, aplati) ;
- **avec les autres et en véhicule** (`anim-pixel8-ensemble.ts`) : tope-là, câlin, consoler, se disputer,
  bousculer, entraîner par la main, l'autre personnage étant à droite et jamais dessiné (le jeu met deux
  héros face à face, l'un en miroir) ; voiture, vélo, moto, skate, trottinette, surf, luge, cheval, avec le
  véhicule ou la monture dessiné dans le sprite (animations `p8_v_…`, voir « Véhicules »).
- **le skate** (`anim-pixel8-skate.ts`, pour un jeu de skate 2D) : pousser, ollie, manual ; flips (kickflip,
  heelflip, shove-it, 360 flip, hardflip, impossible) ; grabs (indy, melon, method, stalefish, nose, tail) ;
  grinds et slides ; rampe (drop in, rock to fakie, handplant, wallride, boneless) ; ramasser, porter,
  gamelles, fêter (animations `p8_sk_…`). Ici la planche est dessinée ; le rail, la rampe et le mur ne le
  sont pas.

**Vrai pixel art.** L'IA dessine du « faux » pixel art : de gros pixels presque réguliers, mais aux bords
flous, avec des milliers de nuances et une transparence en dégradé, qui bave une fois agrandi. À l'import,
l'atelier passe chaque planche, 8 bits compris, par le cœur de **Depix** (dépôt `pix-pixelart`, copié dans
`src/vendor/depix/`, voir `src/assets/pixel-grid.ts`) : grille du dessin retrouvée **à sa vraie taille**, une
couleur par pixel du dessin, palette limitée, alpha franc, poussières retirées. La planche est enregistrée sans
perte. Gabarit 8 bits (`animations/norme.json`, champ `pixel8`) : le même que les autres planches (192 px
debout). Le 18/12, une conversion sur une grille fixe de 4 px (160 px debout) réduisait les dessins 8 bits
détaillés et leur faisait perdre des traits : abandonnée, ces planches (`ancienneHauteur`) sont signalées par la
vérification et à réimporter depuis l'image générée d'origine. Un jeu agrandit ces planches **au plus proche voisin** (`imageSmoothingEnabled = false`,
`image-rendering: pixelated`), idéalement d'un facteur entier : elles restent nettes à toute taille.

**Look 16 bits** (`src/catalog/anim-pixel16.ts`, groupe « De côté · Look 16 bits ») : les mêmes planches que le
8 bits, en pixel art fin façon consoles 16 bits (petits pixels nets, ombrages en aplats). Planches et animations
`p16_…`, gabarit commun (taille debout 192 px), converties à l'import en vrai pixel art fin comme le 32 bits.
Une image générée pour le 8 bits qui sort en pixels fins s'importe donc dans la planche 16 bits correspondante.

Au panier de génération, un bloc 8 bits garde le style 8 bits (et ses effets permis), même mélangé à des
planches 32 bits.

## Véhicules

Les planches du groupe « De côté · Véhicules » (`src/catalog/anim-vehicules.ts`) animent le personnage
qui monte dans une voiture, la conduit et en descend, enfourche un vélo, ou voyage en passager. Les animations
s'appellent `v_…` (`p8_v_…` en 8 bits).

Le **véhicule fait partie du sprite** : voiture, vélo, moto, skate, trottinette, surf, luge ou cheval sont
dessinés de profil, en entier, collés au personnage pour former un seul bloc (le découpage retrouve ainsi une
image par case). Ces planches (liste `vehicule.planches` de `animations/norme.json`, champ `vehicle` du
catalogue) ont une **case deux fois plus large** (512 px) et une seule échelle pour toute la planche, calculée
sur l'image la plus haute (`vehicle.tallest` fois la taille debout) ; elles ne vont pas au panier. Seul le
passager (bus, train : trop grands) reste mimé, véhicule invisible. Les anciennes planches sans véhicule (case
de 256 px) sont tolérées par la vérification mais listées dans `animations/a-refaire.json` pour être
régénérées.

## Tenues

Un héros peut avoir d'autres **tenues** (plage, hiver…), choisies sous son nom dans la fiche. La tenue
actuelle reste celle de `characters/<perso>/` et `animations/<perso>/` : rien ne change pour les jeux.
Une autre tenue a son dossier `tenues/<perso>/<tenue>/` et sa fiche `tenues/<perso>/tenues.json`
(`nom`, `description`, `garde` : son image de garde, `sheets` : ses planches, au gabarit commun, et `reference: "photo"` quand son image de garde se fait d’après une photo de la personne plutôt que d’après son sprite, par exemple quand on ne voit pas son visage). Son image
de garde se génère d'après l'image de garde actuelle, puis ses planches d'après l'image de garde de la
tenue (`src/catalog/tenue-prompts.ts`). Les imports vont dans l'export global ; `npm run validate` vérifie
le dossier. Les jeux ne copient pas encore les tenues : un jeu qui en voudra les demandera dans ses besoins.

## Une nouvelle pose pour un jeu

1. Le catalogue (`src/catalog/sprite-poses.ts` ou `special-poses.ts`) reçoit la pose : nom, description
   pour le prompt, posture du mannequin guide.
2. Le jeu l'ajoute à ses besoins (`games/<jeu>.json`) et l'utilise dans son code.
3. Dans l'atelier, la pose apparaît comme manquante pour ce jeu : générer, importer, exporter.

Les autres jeux ne sont pas touchés : ils ne copient que les poses qu'ils demandent.

## Développer l'atelier

```bash
npm install
npm run dev        # atelier sur http://localhost:5173 (lit characters/ et games/ directement)
npm run check      # images et fiches + types + lint + tests
```

## Monde 3D

`monde3d/` sert les jeux en vraie 3D (three.js) : matières de sol et de mur de **Poly Haven**, végétation et
rochers de **Quaternius** (Stylized Nature MegaKit), tous sous licence **CC0**. Catégories : `matiere` et
`modele`. Un jeu les demande dans ses besoins (`"monde3d": ["*"]`, des clés ou des catégories), et
`copy-for-game.mjs` les copie à plat dans un 10e dossier.

## Cartes peintes

`cartes/<carte>/` contient une carte entière photographiée d'avance, avec ses bâtiments, pour qu'un jeu 2D ait le
relief d'un monde en 3D sans rien calculer. Elle est fabriquée par le jeu (`npm run cuisson` dans
twr-dfs-friend, à partir de `monde3d/`), jamais retouchée à la main. Son dossier
`creatures/` range les planches animées des créatures sculptées avec elle (dragon, loups, araignées…), décrites dans
`carte.json`, et `icone/` l'icône de l'application du jeu. Un jeu la demande dans ses besoins
(`"cartes": ["twr-dfs-friend"]`), et `copy-for-game.mjs` la copie dans un 11e dossier.

## Icônes d'interface

Les icônes du HUD (`icones/`) viennent des packs **Kenney** (Game Icons, Game Icons Expansion, Board Game
Icons), sous licence **CC0** (domaine public, `icones/LICENSE-kenney.txt`). Chacune est recadrée en blanc sur
fond transparent, 64 × 64 px, pour être teintée par le jeu. Catégories : `ressource`, `batiment`,
`interface`, `stat`, `capacite`, `objet`, `carte` ; `icones.json` garde, pour chaque clé, l'image Kenney
d'origine. Un jeu les demande dans ses besoins (`"icones": ["*"]`, des clés ou des catégories), et
`copy-for-game.mjs` les copie à plat dans un 9e dossier. Une clé absente de la banque reste à la charge du
jeu (icône de secours).
