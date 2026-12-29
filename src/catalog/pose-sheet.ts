/* Planche de poses : plusieurs poses fixes d'un héros en une seule génération (2 lignes de 3 au plus),
   que l'atelier redécoupe ensuite en images séparées, une par pose : rien ne change pour les jeux.
   Les poses du corps et celles de la grosse tête vont dans des planches à part (cadrages différents) ;
   le décor, le portrait, les effets et l'animal gardent leur prompt d'une image. */
import { ART_DIRECTION, BACKGROUND, styledDescription } from './prompts';
import { SPRITE_BY_KEY, type SpriteKey } from './sprite-poses';
import type { Character } from './types';

/** Poses par planche : 2 lignes de 3. */
export const PER_ROW = 3;
export const PER_SHEET = 6;

export type PoseSheetKind = 'corps' | 'tete';

export function sheetKind(key: SpriteKey): PoseSheetKind | null {
  const spec = SPRITE_BY_KEY[key];
  if (spec.stage || spec.portrait || spec.proj || spec.pet) return null;
  return spec.head ? 'tete' : 'corps';
}

/** Les poses en planches de 6 au plus, par genre, dans l'ordre donné. */
export function poseSheets(keys: readonly SpriteKey[]): { kind: PoseSheetKind; keys: SpriteKey[] }[] {
  const out: { kind: PoseSheetKind; keys: SpriteKey[] }[] = [];
  for (const kind of ['corps', 'tete'] as const) {
    const mine = keys.filter((k) => sheetKind(k) === kind);
    for (let i = 0; i < mine.length; i += PER_SHEET) out.push({ kind, keys: mine.slice(i, i + PER_SHEET) });
  }
  return out;
}

/** Nombre d'images attendu sur chaque ligne de la planche. */
export const rowCounts = (n: number): number[] =>
  Array.from({ length: Math.ceil(n / PER_ROW) }, (_, r) => Math.min(PER_ROW, n - r * PER_ROW));

export function buildPoseSheetPrompt(
  char: Character,
  kind: PoseSheetKind,
  keys: readonly SpriteKey[],
): string {
  const rows = rowCounts(keys.length);
  const subject =
    kind === 'tete'
      ? `la TÊTE seule du personnage « ${char.name} » (sans cou ni corps), de face légèrement de 3/4, même taille de tête partout`
      : `le personnage « ${char.name} » EN ENTIER, de la tête aux pieds, vu de côté (profil 3/4) et tourné vers la DROITE, à la même échelle sur toutes les images (un personnage accroupi est plus petit, il ne grandit pas)`;
  const lines = keys.map((key, i) => {
    const row = Math.floor(i / PER_ROW) + 1;
    const col = (i % PER_ROW) + 1;
    return `Ligne ${row}, image ${col} — « ${SPRITE_BY_KEY[key].label} » : ${styledDescription(char.style, key)}.`;
  });
  return [
    `À partir de l'image de référence jointe du personnage « ${char.name} » (garde exactement le même visage, la même coiffure, la même corpulence, les mêmes vêtements, les mêmes accessoires et les mêmes couleurs), génère UNE planche de ${keys.length} images : ${subject}.`,
    `Disposition : exactement ${rows.length} ligne${rows.length > 1 ? 's' : ''} (${rows.join(' puis ')} images), largement espacées : rien ne se touche, même un bras ou une jambe tendus. Une image = une pose, dans l'ordre ci-dessous, chacune bien différente des autres.`,
    ...lines,
    'Aucun effet spécial (ni flammes, ni éclairs, ni traînées de mouvement), AUCUN texte, numéro, cadre ni quadrillage, aucun sol.',
    `Style : sprites de jeu de combat 2D en ${ART_DIRECTION}. Strictement le même style graphique, les mêmes proportions et le même niveau de détail que l'image de référence.`,
    BACKGROUND,
    'Fichier PNG, format paysage 16:9 (par exemple 1792×1024), assez grand pour que chaque image soit détaillée.',
  ].join('\n');
}
