/* Copie dans un jeu les seules images dont il a besoin, d'après ses besoins (games/<jeu>.json) :
   pour chaque personnage, les poses communes du jeu, plus celles du style du personnage (et son animal).
   Les fiches copiées ne citent que ces images. Appelé par les jeux depuis la version qu'ils ont téléchargée :
     node scripts/copy-for-game.mjs <jeu> <personnages> [<objets de décor>] [<ennemis et PNJ>] [<multimon>] [<monde>] [<animations>] [<quartiers>] [<icônes>] [<monde 3D>] [<carte>] [<autres héros>]
   Objets de décor (`props`), ennemis/PNJ (`npcs`), multimon (`multimons`), monde des multimon (`monde`),
   planches d'animation des personnages (`animations`) et quartiers isométriques (`quartiers`) : un jeu qui en veut les liste dans ses besoins
   (identifiants, catégories, types ou familles, ou « * » pour tous) ; ils sont copiés dans le 3e, le 4e,
   le 5e, le 6e, le 7e et le 8e dossier.
   Icônes d'interface (`icones` : clés, catégories ou « * ») : copiées à plat dans le 9e dossier.
   Matières et modèles 3D (`monde3d` : clés, catégories ou « * ») : copiés à plat dans le 10e dossier.
   Cartes peintes (`cartes` : identifiants ou « * ») : copiées dans le 11e dossier, telles quelles s'il n'y en a
   qu'une de demandée, sinon chacune dans son sous-dossier.
   Autres héros (`autresHeros` : identifiants ou « * ») : copiés dans le 12e dossier, sans leurs scènes de référence.
   Un dossier laissé vide ('') n'est pas copié, personnages compris.
   Sans dépendance, pour qu'un jeu n'ait rien à installer. */
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const CHARACTERS = join(ROOT, 'characters');
const PROPS = join(ROOT, 'props');
const NPCS = join(ROOT, 'npcs');
const MULTIMONS = join(ROOT, 'multimons');
const MONDE = join(ROOT, 'monde-multimon');
const QUARTIERS = join(ROOT, 'quartiers');
const ANIMATIONS = join(ROOT, 'animations');
const ICONES = join(ROOT, 'icones');
const MONDE3D = join(ROOT, 'monde3d');
const CARTES = join(ROOT, 'cartes');
const AUTRES_HEROS = join(ROOT, 'autres-heros');

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

/** Poses demandées par ce jeu à un personnage de ce style. */
function wantedPoses(needs, style) {
  const own = needs.styles?.[style];
  const companion = own?.companion ? [own.companion.idle, own.companion.win] : [];
  return new Set([...needs.common, ...(own?.poses ?? []), ...companion]);
}

/** Ne garde, dans une table « pose → valeur », que les poses demandées. */
const keep = (table, wanted) =>
  table && Object.fromEntries(Object.entries(table).filter(([key]) => wanted.has(key)));

/** Copie, pour les besoins d'un jeu (contenu d'un games/<jeu>.json), dans `dest`. */
export function copyForNeeds(needs, dest) {
  const ids = readJson(join(CHARACTERS, 'index.json'));
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(dest, { recursive: true });
  let copied = 0;
  let skipped = 0;
  for (const id of ids) {
    const file = readJson(join(CHARACTERS, id, 'character.json'));
    const wanted = wantedPoses(needs, file.style ?? file.template);
    const files = keep(file.files, wanted) ?? {};
    mkdirSync(join(dest, id), { recursive: true });
    for (const name of Object.values(files)) copyFileSync(join(CHARACTERS, id, name), join(dest, id, name));
    copied += Object.keys(files).length;
    skipped += Object.keys(file.files ?? {}).length - Object.keys(files).length;
    const out = { ...file, files, adjust: keep(file.adjust, wanted) };
    writeFileSync(join(dest, id, 'character.json'), `${JSON.stringify(out, null, 2)}\n`);
  }
  writeFileSync(join(dest, 'index.json'), `${JSON.stringify(ids)}\n`);
  return { characters: ids.length, copied, skipped };
}

/**
 * Copie, d'une collection rangée par famille (props/, npcs/…), les familles demandées : identifiants,
 * catégories, personnage du quartier, ou « * » pour toutes. `filesOf` donne les images d'une fiche.
 */
function copyFamilies(dir, fiche, wanted, dest, filesOf) {
  const ids = readJson(join(dir, 'index.json')).filter((id) => {
    const card = readJson(join(dir, id, fiche));
    return (
      wanted.has('*') || wanted.has(id) || wanted.has(card.category ?? card.type) || wanted.has(card.hero)
    );
  });
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(dest, { recursive: true });
  let copied = 0;
  for (const id of ids) {
    const card = readJson(join(dir, id, fiche));
    mkdirSync(join(dest, id), { recursive: true });
    copyFileSync(join(dir, id, fiche), join(dest, id, fiche));
    for (const name of filesOf(card)) copyFileSync(join(dir, id, name), join(dest, id, name));
    copied += filesOf(card).length;
  }
  writeFileSync(join(dest, 'index.json'), `${JSON.stringify(ids)}\n`);
  return { families: ids.length, copied };
}

/** Images d'un ennemi ou PNJ : image source et planche d'animation de chaque variante. */
export const npcFiles = (npc) => npc.variants.flatMap((v) => [v.image, v.animation?.sheet].filter(Boolean));

/** Copie les objets de décor demandés (`needs.props` : identifiants, catégories, ou « * »). */
export function copyPropsForNeeds(needs, dest) {
  const { families, copied } = copyFamilies(
    PROPS,
    'prop.json',
    new Set(needs.props ?? []),
    dest,
    (p) => p.files,
  );
  return { props: families, copied };
}

/** Copie les ennemis, PNJ et boss demandés (`needs.npcs` : identifiants, catégories, ou « * »). */
export function copyNpcsForNeeds(needs, dest) {
  const { families, copied } = copyFamilies(NPCS, 'npc.json', new Set(needs.npcs ?? []), dest, npcFiles);
  return { npcs: families, copied };
}

/** Images d'un multimon : celles des évolutions déjà dessinées. */
export const multimonFiles = (m) => m.stages.map((s) => s.file).filter(Boolean);

/** Copie les multimon demandés (`needs.multimons` : identifiants, types, ou « * »). */
export function copyMultimonsForNeeds(needs, dest) {
  const { families, copied } = copyFamilies(
    MULTIMONS,
    'multimon.json',
    new Set(needs.multimons ?? []),
    dest,
    multimonFiles,
  );
  return { multimons: families, copied };
}

/** Images d'un élément du monde des multimon : celles des variantes déjà dessinées. */
export const elementFiles = (e) => e.variants.map((v) => v.file).filter(Boolean);

/** Copie les éléments du monde des multimon demandés (`needs.monde` : identifiants, catégories, ou « * »). */
export function copyMondeForNeeds(needs, dest) {
  const { families, copied } = copyFamilies(
    MONDE,
    'element.json',
    new Set(needs.monde ?? []),
    dest,
    elementFiles,
  );
  return { elements: families, copied };
}

/** Copie les éléments des quartiers isométriques demandés (`needs.quartiers` : identifiants, catégories, ou « * »). */
export function copyQuartiersForNeeds(needs, dest) {
  const { families, copied } = copyFamilies(
    QUARTIERS,
    'element.json',
    new Set(needs.quartiers ?? []),
    dest,
    elementFiles,
  );
  return { elements: families, copied };
}

/**
 * Copie les planches d'animation demandées (`needs.animations` : identifiants de planche comme
 * « combat_garde », familles comme « vie », ou « * »), pour chaque personnage qui en a.
 */
export function copyAnimationsForNeeds(needs, dest) {
  const wanted = new Set(needs.animations ?? []);
  const ids = readJson(join(CHARACTERS, 'index.json'));
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(dest, { recursive: true });
  const present = [];
  let copied = 0;
  for (const id of ids) {
    const path = join(ANIMATIONS, id, 'animations.json');
    if (!wanted.size || !existsSync(path)) continue;
    const file = readJson(path);
    const sheets = Object.fromEntries(
      Object.entries(file.sheets ?? {}).filter(
        ([key, s]) => wanted.has('*') || wanted.has(key) || wanted.has(s.family),
      ),
    );
    if (!Object.keys(sheets).length) continue;
    mkdirSync(join(dest, id), { recursive: true });
    for (const s of Object.values(sheets)) copyFileSync(join(ANIMATIONS, id, s.file), join(dest, id, s.file));
    writeFileSync(join(dest, id, 'animations.json'), `${JSON.stringify({ ...file, sheets }, null, 2)}\n`);
    copied += Object.keys(sheets).length;
    present.push(id);
  }
  writeFileSync(join(dest, 'index.json'), `${JSON.stringify(present)}\n`);
  return { characters: present.length, copied };
}

/**
 * Copie les icônes d'interface demandées (`needs.icones` : clés comme « pause », catégories comme
 * « ressource », ou « * ») : `<clé>.png` à plat, `index.json` (les clés copiées) et `icones.json` (leurs fiches).
 */
export function copyIconesForNeeds(needs, dest) {
  const wanted = new Set(needs.icones ?? []);
  const sheet = wanted.size ? readJson(join(ICONES, 'icones.json')) : { icones: {} };
  const keys = Object.keys(sheet.icones).filter((key) => {
    const icone = sheet.icones[key];
    return wanted.has('*') || wanted.has(key) || wanted.has(icone.category);
  });
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(dest, { recursive: true });
  for (const key of keys)
    copyFileSync(join(ICONES, sheet.icones[key].file), join(dest, sheet.icones[key].file));
  const icones = Object.fromEntries(keys.map((key) => [key, sheet.icones[key]]));
  writeFileSync(join(dest, 'icones.json'), `${JSON.stringify({ ...sheet, icones }, null, 2)}\n`);
  writeFileSync(join(dest, 'index.json'), `${JSON.stringify(keys)}\n`);
  return { icones: keys.length };
}

/**
 * Copie les matières et modèles 3D demandés (`needs.monde3d` : clés comme « herbe », catégories comme
 * « matiere », ou « * ») : les fichiers à plat, `index.json` (les clés) et `monde3d.json` (fiches et licence).
 */
export function copyMonde3dForNeeds(needs, dest) {
  const wanted = new Set(needs.monde3d ?? []);
  const sheet = readJson(join(MONDE3D, 'monde3d.json'));
  const elements = Object.fromEntries(
    Object.entries(sheet.elements).filter(
      ([key, e]) => wanted.has('*') || wanted.has(key) || wanted.has(e.category),
    ),
  );
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(dest, { recursive: true });
  const files = Object.values(elements).flatMap((e) => e.files);
  for (const name of files) copyFileSync(join(MONDE3D, name), join(dest, name));
  writeFileSync(join(dest, 'monde3d.json'), `${JSON.stringify({ ...sheet, elements }, null, 2)}\n`);
  writeFileSync(join(dest, 'index.json'), `${JSON.stringify(Object.keys(elements))}\n`);
  return { elements: Object.keys(elements).length, copied: files.length };
}

/** Copie les cartes peintes demandées (`needs.cartes` : identifiants, ou « * »). */
export function copyCartesForNeeds(needs, dest) {
  const wanted = new Set(needs.cartes ?? []);
  const ids = readJson(join(CARTES, 'index.json')).filter((id) => wanted.has('*') || wanted.has(id));
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(dest, { recursive: true });
  for (const id of ids)
    cpSync(join(CARTES, id), ids.length === 1 ? dest : join(dest, id), { recursive: true });
  return { cartes: ids.length };
}

/** Images de jeu d'un autre héros : ses poses et leurs planches (pas ses scènes, qui sont des références). */
export const autreHerosFiles = (h) =>
  h.poses.flatMap((p) => [...p.images, p.animation?.sheet].filter(Boolean));

/** Copie les autres héros demandés (`needs.autresHeros` : identifiants, ou « * »). */
export function copyAutresHerosForNeeds(needs, dest) {
  const { families, copied } = copyFamilies(
    AUTRES_HEROS,
    'heros.json',
    new Set(needs.autresHeros ?? []),
    dest,
    autreHerosFiles,
  );
  for (const id of readJson(join(dest, 'index.json'))) {
    const path = join(dest, id, 'heros.json');
    const card = readJson(path);
    delete card.scenes;
    writeFileSync(path, `${JSON.stringify(card, null, 2)}\n`);
  }
  return { heros: families, copied };
}

const readNeeds = (game) => {
  const needsPath = join(ROOT, 'games', `${game}.json`);
  if (!existsSync(needsPath)) throw new Error(`Besoins du jeu « ${game} » absents : ${needsPath}`);
  return readJson(needsPath);
};

export function copyForGame(game, dest) {
  return copyForNeeds(readNeeds(game), dest);
}

export function copyPropsForGame(game, dest) {
  return copyPropsForNeeds(readNeeds(game), dest);
}

export function copyNpcsForGame(game, dest) {
  return copyNpcsForNeeds(readNeeds(game), dest);
}

export function copyMultimonsForGame(game, dest) {
  return copyMultimonsForNeeds(readNeeds(game), dest);
}

export function copyMondeForGame(game, dest) {
  return copyMondeForNeeds(readNeeds(game), dest);
}

export function copyAnimationsForGame(game, dest) {
  return copyAnimationsForNeeds(readNeeds(game), dest);
}

export function copyQuartiersForGame(game, dest) {
  return copyQuartiersForNeeds(readNeeds(game), dest);
}

export function copyIconesForGame(game, dest) {
  return copyIconesForNeeds(readNeeds(game), dest);
}

export function copyMonde3dForGame(game, dest) {
  return copyMonde3dForNeeds(readNeeds(game), dest);
}

export function copyCartesForGame(game, dest) {
  return copyCartesForNeeds(readNeeds(game), dest);
}

export function copyAutresHerosForGame(game, dest) {
  return copyAutresHerosForNeeds(readNeeds(game), dest);
}

// lancé en ligne de commande (et non importé)
if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) {
  const [
    game,
    dest,
    propsDest,
    npcsDest,
    multimonsDest,
    mondeDest,
    animationsDest,
    quartiersDest,
    iconesDest,
    monde3dDest,
    cartesDest,
    autresDest,
  ] = process.argv.slice(2);
  if (!game || !process.argv.slice(3).some(Boolean))
    throw new Error(
      'Usage : node scripts/copy-for-game.mjs <jeu> <personnages> [<objets de décor>] [<ennemis et PNJ>] [<multimon>] [<monde>] [<animations>] [<quartiers>] [<icônes>] [<monde 3D>] [<carte>] [<autres héros>]',
    );
  if (dest) {
    const { characters, copied, skipped } = copyForGame(game, dest);
    console.log(
      `${game} : ${characters} personnages, ${copied} images copiées, ${skipped} non demandées laissées`,
    );
  }
  if (propsDest) {
    const props = copyPropsForGame(game, propsDest);
    console.log(`${game} : ${props.props} objets de décor, ${props.copied} images copiées`);
  }
  if (npcsDest) {
    const npcs = copyNpcsForGame(game, npcsDest);
    console.log(`${game} : ${npcs.npcs} ennemis et PNJ, ${npcs.copied} images copiées`);
  }
  if (multimonsDest) {
    const multimons = copyMultimonsForGame(game, multimonsDest);
    console.log(`${game} : ${multimons.multimons} multimon, ${multimons.copied} images copiées`);
  }
  if (mondeDest) {
    const monde = copyMondeForGame(game, mondeDest);
    console.log(`${game} : ${monde.elements} éléments du monde des multimon, ${monde.copied} images copiées`);
  }
  if (animationsDest) {
    const anims = copyAnimationsForGame(game, animationsDest);
    console.log(`${game} : ${anims.characters} personnages animés, ${anims.copied} planches copiées`);
  }
  if (quartiersDest) {
    const quartiers = copyQuartiersForGame(game, quartiersDest);
    console.log(`${game} : ${quartiers.elements} éléments de quartier, ${quartiers.copied} images copiées`);
  }
  if (iconesDest) {
    const { icones } = copyIconesForGame(game, iconesDest);
    console.log(`${game} : ${icones} icônes d'interface copiées`);
  }
  if (monde3dDest) {
    const monde3d = copyMonde3dForGame(game, monde3dDest);
    console.log(`${game} : ${monde3d.elements} éléments 3D, ${monde3d.copied} fichiers copiés`);
  }
  if (cartesDest) {
    const { cartes } = copyCartesForGame(game, cartesDest);
    console.log(`${game} : ${cartes} carte peinte copiée`);
  }
  if (autresDest) {
    const { heros, copied } = copyAutresHerosForGame(game, autresDest);
    console.log(`${game} : ${heros} autres héros, ${copied} images copiées`);
  }
}
