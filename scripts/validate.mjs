/* Vérifie la banque avant chaque nouvelle version :
   - personnages (characters/) : index.json liste des personnages qui existent, chaque fiche character.json
     est lisible et chaque image qu'elle cite est présente (et inversement) ;
   - objets de décor (props/) : index.json liste des objets qui existent, chaque fiche prop.json a un nom,
     une catégorie, une largeur et des images présentes ;
   - ennemis, PNJ et boss (npcs/) : de même, avec une hauteur ou une largeur, et pour chaque variante une
     image source ou une planche d'animation (dont la description tient dans la planche) ;
   - multimon (multimons/) : de même, chaque fiche multimon.json a un nom, un type, une identité et des
     évolutions nommées et décrites ; les images des évolutions sont facultatives (à générer).
   - monde des multimon (monde-multimon/) et quartiers isométriques (quartiers/) : de même, chaque fiche
     element.json a un nom, une catégorie, un prompt et des variantes ; leurs images sont facultatives.
   - planches d'animation (animations/<perso>/animations.json) : le personnage existe, chaque planche cite
     une image présente et décrit sa grille (taille d'une case, animations avec ligne et nombre d'images) ;
     toutes suivent le gabarit commun (animations/norme.json : case, taille du personnage debout, ligne de
     sol), et l'image a exactement la taille de sa grille.
   - icônes d'interface (icones/) : index.json liste les clés de icones.json, chaque icône a un nom, une
     catégorie connue, une origine, et son image PNG carrée de 64 px est présente (et inversement).
   - monde 3D (monde3d/) : index.json liste les clés de monde3d.json, chaque élément a un nom, une catégorie
     connue, une origine, et ses fichiers sont présents (et inversement).
   - cartes peintes (cartes/) : index.json liste les dossiers, chacun a sa fiche carte.json (jeu, cuisson,
     vignettes), ses vignettes et au moins une vue ; chaque tuile a sa couleur et ses hauteurs.
   - autres héros (autres-heros/) : index.json liste des héros qui existent, sans identifiant déjà pris par un
     personnage ; chaque fiche heros.json a un nom, une description et des poses dont les images sont présentes,
     et chaque planche a exactement la taille de sa grille.
   Sans dépendance : node scripts/validate.mjs */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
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
/** Images acceptées dans un dossier de personnage. */
const IMAGE = /\.(webp|png|jpe?g)$/i;
/** Au-delà, une image est probablement restée en grand format par erreur (octets). */
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

const errors = [];
const warnings = [];

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (e) {
    errors.push(`${path} : JSON illisible (${e.message})`);
    return null;
  }
}

function checkCharacter(id) {
  const dir = join(CHARACTERS, id);
  if (!existsSync(dir)) return errors.push(`${id} : listé dans index.json mais dossier absent`);
  const file = readJson(join(dir, 'character.json'));
  if (!file) return;
  if (file.id !== id) errors.push(`${id} : character.json annonce l'id « ${file.id} »`);
  if (!file.name) errors.push(`${id} : nom manquant`);
  const cited = new Set(Object.values(file.files ?? {}));
  for (const name of cited) {
    if (!existsSync(join(dir, name))) errors.push(`${id} : image citée absente : ${name}`);
  }
  for (const name of readdirSync(dir)) {
    if (!IMAGE.test(name)) continue;
    if (!cited.has(name)) warnings.push(`${id} : image non citée dans character.json : ${name}`);
    if (statSync(join(dir, name)).size > MAX_IMAGE_BYTES)
      warnings.push(`${id} : image très lourde : ${name}`);
  }
}

const index = readJson(join(CHARACTERS, 'index.json'));
if (!Array.isArray(index)) {
  errors.push('characters/index.json doit être une liste d’identifiants');
} else {
  if (new Set(index).size !== index.length) errors.push('identifiant en double dans characters/index.json');
  for (const id of index) checkCharacter(id);
  for (const folder of readdirSync(CHARACTERS)) {
    if (statSync(join(CHARACTERS, folder)).isDirectory() && !index.includes(folder))
      warnings.push(`${folder} : dossier absent de characters/index.json`);
  }
  console.log(`characters : ${index.length} personnages`);
}

function checkProp(id) {
  const dir = join(PROPS, id);
  if (!existsSync(dir)) return errors.push(`objet ${id} : listé dans props/index.json mais dossier absent`);
  const prop = readJson(join(dir, 'prop.json'));
  if (!prop) return;
  if (prop.id !== id) errors.push(`objet ${id} : prop.json annonce l'id « ${prop.id} »`);
  if (!prop.name || !prop.category) errors.push(`objet ${id} : nom ou catégorie manquant`);
  if (!(prop.width > 0)) errors.push(`objet ${id} : largeur manquante`);
  if (!Array.isArray(prop.files) || !prop.files.length) return errors.push(`objet ${id} : aucune image`);
  for (const name of prop.files) {
    if (!existsSync(join(dir, name))) errors.push(`objet ${id} : image citée absente : ${name}`);
  }
  for (const name of readdirSync(dir)) {
    if (IMAGE.test(name) && !prop.files.includes(name))
      warnings.push(`objet ${id} : image non citée dans prop.json : ${name}`);
  }
}

if (existsSync(PROPS)) {
  const props = readJson(join(PROPS, 'index.json'));
  if (!Array.isArray(props)) errors.push('props/index.json doit être une liste d’identifiants');
  else {
    if (new Set(props).size !== props.length) errors.push('identifiant en double dans props/index.json');
    for (const id of props) checkProp(id);
    console.log(`props : ${props.length} objets de décor`);
  }
}

function checkNpc(id) {
  const dir = join(NPCS, id);
  if (!existsSync(dir)) return errors.push(`PNJ ${id} : listé dans npcs/index.json mais dossier absent`);
  const npc = readJson(join(dir, 'npc.json'));
  if (!npc) return;
  if (npc.id !== id) errors.push(`PNJ ${id} : npc.json annonce l'id « ${npc.id} »`);
  if (!npc.name || !npc.category) errors.push(`PNJ ${id} : nom ou catégorie manquant`);
  if (!(npc.height > 0) && !(npc.width > 0)) errors.push(`PNJ ${id} : ni hauteur ni largeur`);
  if (!Array.isArray(npc.variants) || !npc.variants.length) return errors.push(`PNJ ${id} : aucune variante`);
  const cited = new Set();
  npc.variants.forEach((v, i) => {
    if (!v.image && !v.animation) errors.push(`PNJ ${id} : variante ${i + 1} sans image`);
    for (const name of [v.image, v.animation?.sheet].filter(Boolean)) {
      cited.add(name);
      if (!existsSync(join(dir, name))) errors.push(`PNJ ${id} : image citée absente : ${name}`);
    }
    const a = v.animation;
    if (a && !(a.frameWidth > 0 && a.frameHeight > 0 && Array.isArray(a.animations) && a.animations.length))
      errors.push(`PNJ ${id} : animation de la variante ${i + 1} mal décrite`);
  });
  for (const name of readdirSync(dir)) {
    if (IMAGE.test(name) && !cited.has(name))
      warnings.push(`PNJ ${id} : image non citée dans npc.json : ${name}`);
  }
}

if (existsSync(NPCS)) {
  const npcs = readJson(join(NPCS, 'index.json'));
  if (!Array.isArray(npcs)) errors.push('npcs/index.json doit être une liste d’identifiants');
  else {
    if (new Set(npcs).size !== npcs.length) errors.push('identifiant en double dans npcs/index.json');
    for (const id of npcs) checkNpc(id);
    console.log(`npcs : ${npcs.length} ennemis, PNJ et boss`);
  }
}

function checkMultimon(id) {
  const dir = join(MULTIMONS, id);
  if (!existsSync(dir))
    return errors.push(`multimon ${id} : listé dans multimons/index.json mais dossier absent`);
  const m = readJson(join(dir, 'multimon.json'));
  if (!m) return;
  if (m.id !== id) errors.push(`multimon ${id} : multimon.json annonce l'id « ${m.id} »`);
  if (!m.name || !m.type || !m.typeLabel || !m.identity)
    errors.push(`multimon ${id} : nom, type ou identité manquant`);
  if (!Array.isArray(m.stages) || !m.stages.length) return errors.push(`multimon ${id} : aucune évolution`);
  const cited = new Set();
  m.stages.forEach((s, i) => {
    if (!s.name || !s.look) errors.push(`multimon ${id} : évolution ${i + 1} sans nom ou sans description`);
    if (!s.file) return;
    cited.add(s.file);
    if (!existsSync(join(dir, s.file))) errors.push(`multimon ${id} : image citée absente : ${s.file}`);
  });
  for (const name of readdirSync(dir)) {
    if (IMAGE.test(name) && !cited.has(name))
      warnings.push(`multimon ${id} : image non citée dans multimon.json : ${name}`);
  }
}

if (existsSync(MULTIMONS)) {
  const multimons = readJson(join(MULTIMONS, 'index.json'));
  if (!Array.isArray(multimons)) errors.push('multimons/index.json doit être une liste d’identifiants');
  else {
    if (new Set(multimons).size !== multimons.length)
      errors.push('identifiant en double dans multimons/index.json');
    for (const id of multimons) checkMultimon(id);
    const ready = multimons.flatMap((id) => readJson(join(MULTIMONS, id, 'multimon.json'))?.stages ?? []);
    console.log(
      `multimons : ${multimons.length} multimon, ${ready.filter((s) => s.file).length} / ${ready.length} évolutions dessinées`,
    );
  }
}

/**
 * Une collection d'éléments à variantes (monde-multimon/, quartiers/) : index.json liste des éléments qui
 * existent, chaque fiche element.json a un nom, un sujet, une apparence, un cadrage, un usage, une catégorie
 * connue et des variantes nommées ; les images sont facultatives (à générer) mais celles citées existent.
 */
function checkElement(root, label, categories, id, characters) {
  const dir = join(root, id);
  if (!existsSync(dir)) return errors.push(`${label} ${id} : listé dans index.json mais dossier absent`);
  const e = readJson(join(dir, 'element.json'));
  if (!e) return;
  if (e.id !== id) errors.push(`${label} ${id} : element.json annonce l'id « ${e.id} »`);
  if (!e.name || !e.subject || !e.look || !e.framing || !e.use)
    errors.push(`${label} ${id} : nom, sujet, apparence, cadrage ou usage manquant`);
  if (!categories.includes(e.category)) errors.push(`${label} ${id} : catégorie inconnue`);
  if (e.hero !== undefined && !characters.includes(e.hero))
    errors.push(`${label} ${id} : personnage inconnu « ${e.hero} »`);
  if (!Array.isArray(e.variants) || !e.variants.length)
    return errors.push(`${label} ${id} : aucune variante`);
  if (e.rows && e.rows.reduce((n, r) => n + r.frames, 0) !== e.variants.length)
    errors.push(
      `${label} ${id} : les lignes de l'animation ne comptent pas autant d'images que de variantes`,
    );
  const cited = new Set();
  e.variants.forEach((v, i) => {
    if (!v.name) errors.push(`${label} ${id} : variante ${i + 1} sans nom`);
    if (i > 0 && !v.change) errors.push(`${label} ${id} : variante ${i + 1} sans « change »`);
    if (!v.file) return;
    cited.add(v.file);
    if (!existsSync(join(dir, v.file))) errors.push(`${label} ${id} : image citée absente : ${v.file}`);
  });
  for (const name of readdirSync(dir)) {
    if (IMAGE.test(name) && !cited.has(name))
      warnings.push(`${label} ${id} : image non citée dans element.json : ${name}`);
  }
}

function checkCollection(root, label, categories) {
  if (!existsSync(root)) return;
  const elements = readJson(join(root, 'index.json'));
  if (!Array.isArray(elements)) return errors.push(`${label}/index.json doit être une liste d’identifiants`);
  if (new Set(elements).size !== elements.length)
    errors.push(`identifiant en double dans ${label}/index.json`);
  const characters = readJson(join(CHARACTERS, 'index.json')) ?? [];
  for (const id of elements) checkElement(root, label, categories, id, characters);
  const variants = elements.flatMap((id) => readJson(join(root, id, 'element.json'))?.variants ?? []);
  console.log(
    `${label} : ${elements.length} éléments, ${variants.filter((v) => v.file).length} / ${variants.length} images dessinées`,
  );
}

checkCollection(MONDE, 'monde-multimon', ['personnage', 'insigne', 'objet']);
checkCollection(QUARTIERS, 'quartiers', [
  'batiment',
  'tour',
  'recrue',
  'neutre',
  'terrain',
  'decor',
  'effet',
  'objet',
  'attaque',
]);

/** Largeur et hauteur d'une image WebP ou PNG, lues dans son en-tête (null si format inconnu). */
function imageSize(path) {
  const b = readFileSync(path);
  if (b.toString('ascii', 1, 4) === 'PNG') return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WEBP') return null;
  const chunk = b.toString('ascii', 12, 16);
  if (chunk === 'VP8X') return { width: b.readUIntLE(24, 3) + 1, height: b.readUIntLE(27, 3) + 1 };
  if (chunk === 'VP8 ') return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
  if (chunk === 'VP8L') {
    const bits = b.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  return null;
}

/** Image sans perte : PNG, ou WebP sans perte (en-tête RIFF….WEBPVP8L). */
function lossless(path) {
  if (!existsSync(path) || /\.png$/i.test(path)) return true;
  const head = readFileSync(path).subarray(0, 16).toString('latin1');
  return head.startsWith('RIFF') && head.slice(8, 16) === 'WEBPVP8L';
}

const NORME = existsSync(join(ANIMATIONS, 'norme.json')) ? readJson(join(ANIMATIONS, 'norme.json')) : null;

/** Une planche suit le gabarit commun, et son image a la taille de sa grille. */
function checkSheetGrid(id, key, s, path) {
  if (!NORME) return errors.push('animations/norme.json absent');
  // look 8 bits : vrai pixel art, à son propre gabarit (norme.pixel8), en PNG sans perte
  const pixel8 = s.family === 'pixel8' && NORME.pixel8;
  const vehicule = NORME.vehicule?.planches.includes(key);
  const norme = {
    ...NORME,
    ...(pixel8 ? { hauteurDebout: NORME.pixel8.hauteurDebout } : {}),
    ...(vehicule ? { frameWidth: NORME.vehicule.frameWidth } : {}),
  };
  // conversion du 18/12 sur une grille fixe de 4 px (personnage réduit à 160 px) : tolérée, à réimporter
  const ancienne = pixel8 && s.hauteurDebout === NORME.pixel8.ancienneHauteur;
  if (ancienne) {
    warnings.push(
      `animations ${id} : planche 8 bits « ${key} » réduite par l'ancienne conversion (${s.hauteurDebout} px) : réimporter l'image générée d'origine`,
    );
  } else if (pixel8 && !lossless(path))
    errors.push(
      `animations ${id} : planche 8 bits « ${key} » en ${s.file} : le vrai pixel art est sans perte (PNG ou WebP sans perte)`,
    );
  // planche véhicule d'avant le véhicule dessiné (case étroite) : tolérée, mais à régénérer
  const ancienVehicule = vehicule && s.frameWidth === NORME.frameWidth;
  if (ancienVehicule)
    warnings.push(
      `animations ${id} : planche véhicule « ${key} » sans le véhicule dessiné (case de ${s.frameWidth} px) : la régénérer`,
    );
  for (const field of ['frameWidth', 'frameHeight', 'sol', 'hauteurDebout'])
    if (
      s[field] !== norme[field] &&
      !(ancienne && field === 'hauteurDebout') &&
      !(ancienVehicule && field === 'frameWidth')
    )
      errors.push(
        `animations ${id} : planche « ${key} » hors gabarit (${field} = ${s[field]} au lieu de ${norme[field]}) : la réimporter avec l'atelier`,
      );
  const size = existsSync(path) ? imageSize(path) : null;
  if (!size) return;
  const columns = Math.max(...s.animations.map((a) => a.frames));
  const rows = Math.max(...s.animations.map((a) => a.row)) + 1;
  if (size.width !== columns * s.frameWidth || size.height !== rows * s.frameHeight)
    errors.push(
      `animations ${id} : image de « ${key} » de ${size.width}×${size.height} au lieu de ${columns * s.frameWidth}×${rows * s.frameHeight}`,
    );
}

function checkAnimations(id, characters) {
  const dir = join(ANIMATIONS, id);
  if (!characters.includes(id))
    return warnings.push(`animations ${id} : personnage absent de characters/index.json`);
  const file = readJson(join(dir, 'animations.json'));
  if (!file) return;
  if (file.id !== id) errors.push(`animations ${id} : animations.json annonce l'id « ${file.id} »`);
  const cited = new Set();
  for (const [key, s] of Object.entries(file.sheets ?? {})) {
    cited.add(s.file);
    if (!s.file || !existsSync(join(dir, s.file)))
      errors.push(`animations ${id} : image de « ${key} » absente`);
    const good =
      s.frameWidth > 0 &&
      s.frameHeight > 0 &&
      Array.isArray(s.animations) &&
      s.animations.length &&
      s.animations.every((a) => a.name && a.frames > 0 && a.fps > 0 && a.row >= 0);
    if (!good) errors.push(`animations ${id} : planche « ${key} » mal décrite`);
    else checkSheetGrid(id, key, s, join(dir, s.file ?? ''));
  }
  for (const name of readdirSync(dir)) {
    if (IMAGE.test(name) && !cited.has(name))
      warnings.push(`animations ${id} : image non citée dans animations.json : ${name}`);
  }
  return Object.keys(file.sheets ?? {}).length;
}

if (existsSync(ANIMATIONS) && Array.isArray(index)) {
  let sheets = 0;
  const folders = readdirSync(ANIMATIONS).filter((f) => statSync(join(ANIMATIONS, f)).isDirectory());
  for (const id of folders) sheets += checkAnimations(id, index) || 0;
  console.log(`animations : ${folders.length} personnages, ${sheets} planches`);
  checkRedoList(index);
}

/** animations/a-refaire.json : planches à refaire, par personnage existant, chacune avec sa raison. */
function checkRedoList(index) {
  const path = join(ANIMATIONS, 'a-refaire.json');
  if (!existsSync(path)) return;
  const list = readJson(path);
  let n = 0;
  for (const [id, sheets] of Object.entries(list ?? {})) {
    if (!index.includes(id)) errors.push(`a-refaire.json : personnage inconnu ${id}`);
    for (const [sheet, why] of Object.entries(sheets ?? {})) {
      n++;
      if (typeof why !== 'string' || !why.trim()) errors.push(`a-refaire.json : ${id}/${sheet} sans raison`);
    }
  }
  if (n) warnings.push(`${n} planche(s) à refaire (animations/a-refaire.json)`);
}

const TENUES = join(ROOT, 'tenues');

/** Tenues d'un héros (tenues/<perso>/tenues.json) : images présentes, planches au gabarit commun. */
function checkTenues(id, characters) {
  if (!characters.includes(id))
    return warnings.push(`tenues ${id} : personnage absent de characters/index.json`);
  const dir = join(TENUES, id);
  const file = readJson(join(dir, 'tenues.json'));
  if (!file) return errors.push(`tenues ${id} : tenues.json absent ou illisible`);
  if (file.id !== id) errors.push(`tenues ${id} : tenues.json annonce l'id « ${file.id} »`);
  for (const [tenue, t] of Object.entries(file.tenues ?? {})) {
    if (!t.nom) errors.push(`tenues ${id} : tenue « ${tenue} » sans nom`);
    if (t.garde && !existsSync(join(dir, t.garde)))
      errors.push(`tenues ${id} : image de garde de « ${tenue} » absente`);
    for (const [key, s] of Object.entries(t.sheets ?? {})) {
      if (!s.file || !existsSync(join(dir, s.file)))
        errors.push(`tenues ${id} : planche « ${tenue}/${key} » absente`);
      else if (Array.isArray(s.animations) && s.animations.length)
        checkSheetGrid(`${id}/${tenue}`, key, s, join(dir, s.file));
      else errors.push(`tenues ${id} : planche « ${tenue}/${key} » mal décrite`);
    }
  }
}

if (existsSync(TENUES) && Array.isArray(index)) {
  const folders = readdirSync(TENUES).filter((f) => statSync(join(TENUES, f)).isDirectory());
  for (const id of folders) checkTenues(id, index);
  console.log(`tenues : ${folders.length} personnages`);
}

/** Catégories des icônes d'interface. */
const ICONE_CATEGORIES = ['ressource', 'batiment', 'interface', 'stat', 'capacite', 'objet', 'carte'];
/** Côté d'une icône (px). */
const ICONE_SIZE = 64;

function checkIcones() {
  const keys = readJson(join(ICONES, 'index.json'));
  const sheet = readJson(join(ICONES, 'icones.json'));
  if (!Array.isArray(keys) || !sheet?.icones)
    return errors.push('icones : index.json ou icones.json mal formé');
  if (!sheet.license) errors.push('icones : licence manquante dans icones.json');
  if (keys.join() !== Object.keys(sheet.icones).join())
    errors.push('icones : index.json doit lister les clés de icones.json, dans le même ordre');
  const cited = new Set();
  for (const [key, i] of Object.entries(sheet.icones)) {
    if (!i.name || !i.source) errors.push(`icones ${key} : nom ou origine manquant`);
    if (!ICONE_CATEGORIES.includes(i.category)) errors.push(`icones ${key} : catégorie inconnue`);
    if (i.file !== `${key}.png`) errors.push(`icones ${key} : l'image doit s'appeler ${key}.png`);
    cited.add(i.file);
    const path = join(ICONES, i.file ?? '');
    if (!existsSync(path)) {
      errors.push(`icones ${key} : image absente`);
      continue;
    }
    const size = imageSize(path);
    if (size?.width !== ICONE_SIZE || size?.height !== ICONE_SIZE)
      errors.push(
        `icones ${key} : image de ${size?.width}×${size?.height} au lieu de ${ICONE_SIZE}×${ICONE_SIZE}`,
      );
  }
  for (const name of readdirSync(ICONES)) {
    if (IMAGE.test(name) && !cited.has(name))
      warnings.push(`icones : image non citée dans icones.json : ${name}`);
  }
  console.log(`icones : ${keys.length} icônes`);
}

if (existsSync(ICONES)) checkIcones();

/** Catégories du monde 3D : matières raccordables et modèles. */
const MONDE3D_CATEGORIES = ['matiere', 'modele'];

function checkMonde3d() {
  const keys = readJson(join(MONDE3D, 'index.json'));
  const sheet = readJson(join(MONDE3D, 'monde3d.json'));
  if (!Array.isArray(keys) || !sheet?.elements)
    return errors.push('monde3d : index.json ou monde3d.json mal formé');
  if (!sheet.license) errors.push('monde3d : licence manquante dans monde3d.json');
  if (keys.join() !== Object.keys(sheet.elements).join())
    errors.push('monde3d : index.json doit lister les clés de monde3d.json, dans le même ordre');
  const cited = new Set(['index.json', 'monde3d.json']);
  for (const [key, e] of Object.entries(sheet.elements)) {
    if (!e.name || !e.source) errors.push(`monde3d ${key} : nom ou origine manquant`);
    if (!MONDE3D_CATEGORIES.includes(e.category)) errors.push(`monde3d ${key} : catégorie inconnue`);
    if (!e.files?.length) errors.push(`monde3d ${key} : aucun fichier`);
    for (const name of e.files ?? []) {
      cited.add(name);
      if (!existsSync(join(MONDE3D, name))) errors.push(`monde3d ${key} : fichier absent : ${name}`);
    }
  }
  for (const name of readdirSync(MONDE3D))
    if (!cited.has(name)) warnings.push(`monde3d : fichier non cité dans monde3d.json : ${name}`);
  console.log(`monde3d : ${keys.length} éléments`);
}

if (existsSync(MONDE3D)) checkMonde3d();

/** Une vue d'une carte : la vue d'ensemble, et pour chaque tuile sa couleur et ses hauteurs. */
function checkVue(id, vue) {
  const files = new Set(readdirSync(join(CARTES, id, vue)));
  if (!files.delete('loin.webp')) errors.push(`carte ${id} : ${vue}/loin.webp absent`);
  for (const name of files) {
    const [, tuile, h] = /^(-?\d+_-?\d+)(-h)?\.webp$/.exec(name) ?? [];
    if (!tuile) errors.push(`carte ${id} : fichier inattendu : ${vue}/${name}`);
    else if (!files.has(h ? `${tuile}.webp` : `${tuile}-h.webp`))
      errors.push(`carte ${id} : il manque la jumelle de ${vue}/${name}`);
  }
  return files.size / 2;
}

function checkCartes() {
  const ids = readJson(join(CARTES, 'index.json')) ?? [];
  for (const name of readdirSync(CARTES))
    if (name !== 'index.json' && !ids.includes(name)) errors.push(`cartes : ${name} absent de index.json`);
  for (const id of ids) {
    const card = readJson(join(CARTES, id, 'carte.json'));
    if (!card?.jeu || !card.cuisson || !card.vignettes) {
      errors.push(`carte ${id} : carte.json mal formé`);
      continue;
    }
    for (const nom of Object.keys(card.vignettes))
      if (!existsSync(join(CARTES, id, 'vignettes', `${nom}.webp`)))
        errors.push(`carte ${id} : vignette absente : ${nom}`);
    for (const nom of Object.keys(card.creatures ?? {}))
      if (!existsSync(join(CARTES, id, 'creatures', `${nom}.webp`)))
        errors.push(`carte ${id} : créature absente : ${nom}`);
    const vues = readdirSync(join(CARTES, id)).filter((d) => d.startsWith('vue-'));
    if (!vues.length) errors.push(`carte ${id} : aucune vue`);
    const tuiles = vues.reduce((n, v) => n + checkVue(id, v), 0);
    console.log(`carte ${id} : ${vues.length} vues, ${tuiles} tuiles`);
  }
}

if (existsSync(CARTES)) checkCartes();

/** Planche d'un autre héros : sa propre grille (pas le gabarit commun), mais l'image doit y correspondre. */
function checkAutreAnimation(label, dir, a) {
  const good =
    a.frameWidth > 0 &&
    a.frameHeight > 0 &&
    Array.isArray(a.animations) &&
    a.animations.length &&
    a.animations.every((m) => m.name && m.frames > 0 && m.fps > 0 && m.row >= 0);
  if (!good) return errors.push(`${label} : planche « ${a.sheet} » mal décrite`);
  const path = join(dir, a.sheet);
  const size = existsSync(path) ? imageSize(path) : null;
  if (!size) return;
  const width = Math.max(...a.animations.map((m) => m.frames)) * a.frameWidth;
  const height = (Math.max(...a.animations.map((m) => m.row)) + 1) * a.frameHeight;
  if (size.width !== width || size.height !== height)
    errors.push(`${label} : « ${a.sheet} » de ${size.width}×${size.height} au lieu de ${width}×${height}`);
}

function checkAutreHeros(id) {
  const label = `autre héros ${id}`;
  const dir = join(AUTRES_HEROS, id);
  if (!existsSync(dir)) return errors.push(`${label} : listé dans index.json mais dossier absent`);
  if (Array.isArray(index) && index.includes(id))
    errors.push(`${label} : identifiant déjà pris par un personnage de characters/`);
  const file = readJson(join(dir, 'heros.json'));
  if (!file) return;
  if (file.id !== id) errors.push(`${label} : heros.json annonce l'id « ${file.id} »`);
  if (!file.name || !file.description) errors.push(`${label} : nom ou description manquant`);
  if (!Array.isArray(file.poses) || !file.poses.length) return errors.push(`${label} : aucune pose`);
  const cited = new Set(file.scenes ?? []);
  for (const pose of file.poses) {
    if (!pose.name || !pose.images?.length) errors.push(`${label} : pose sans nom ou sans image`);
    for (const name of [...(pose.images ?? []), pose.animation?.sheet].filter(Boolean)) cited.add(name);
    if (pose.animation) checkAutreAnimation(label, dir, pose.animation);
  }
  for (const name of cited)
    if (!existsSync(join(dir, name))) errors.push(`${label} : image citée absente : ${name}`);
  for (const name of readdirSync(dir))
    if (IMAGE.test(name) && !cited.has(name)) warnings.push(`${label} : image non citée : ${name}`);
}

if (existsSync(AUTRES_HEROS)) {
  const ids = readJson(join(AUTRES_HEROS, 'index.json'));
  if (!Array.isArray(ids)) errors.push('autres-heros/index.json doit être une liste d’identifiants');
  else {
    for (const id of ids) checkAutreHeros(id);
    console.log(`autres-heros : ${ids.length} héros`);
  }
}

for (const w of warnings) console.warn(`⚠ ${w}`);
if (errors.length) {
  for (const e of errors) console.error(`✗ ${e}`);
  process.exit(1);
}
console.log('✓ banque valide');
