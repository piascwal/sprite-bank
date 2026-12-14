/* Textures de sol (fiche avec "texture": true) : des carrés vus strictement de dessus, raccordables sur
   leurs 4 bords, que le jeu répète et projette lui-même en isométrique sous la carte. Style peint, texturé
   mais sans pixels visibles : le sol doit rester calme pour qu'on lise bien les unités et les bâtiments. */
import type { QuartierElement } from './quartiers';

const STYLE =
  "Style : texture peinte à la main façon jeu de stratégie ou d'arène en ligne moderne (rendu peint et stylisé, coups de pinceau doux, petits détails dessinés), PAS de pixel art, pas de pixels visibles, pas de photo réaliste. Couleurs franches mais contraste modéré et détails fins et réguliers : c'est un fond de jeu, il ne doit jamais attirer l'œil ni gêner la lecture des personnages posés dessus.";

const VUE =
  'Vue strictement de dessus (orthogonale, à la verticale), sans perspective, sans horizon, sans ombre portée ni lumière dirigée marquée (éclairage doux et uniforme).';

const RACCORD =
  'Texture RACCORDABLE (seamless, tileable) : le bord gauche se raccorde parfaitement au bord droit et le haut au bas, sans couture visible quand on la répète. Aucun motif isolé trop reconnaissable (pas de grosse pierre ou de fleur unique qui se répéterait en grille) : des détails petits, nombreux et répartis au hasard.';

const SEULE =
  'Uniquement la matière du sol : aucun objet posé, aucun personnage, aucun bâtiment, aucun marquage routier, aucun texte, aucun cadre.';

/** Une texture seule : elle remplit toute l'image carrée. */
export function buildTexturePrompt(element: QuartierElement, index: number): string {
  const v = element.variants[index];
  if (!v) throw new Error(`${element.id} : pas de variante n° ${index + 1}`);
  const look = index === 0 ? element.look : `${v.change ?? ''}`;
  return [
    `Crée une texture de sol carrée « ${v.name} » pour un jeu de stratégie vu de dessus : ${look}.`,
    STYLE,
    VUE,
    RACCORD,
    index > 0
      ? "Même style, même échelle des détails (mêmes tailles de brins, de cailloux, de pavés) et même luminosité que la texture d'herbe jointe."
      : '',
    SEULE,
    "Format : image PNG carrée 1024×1024, la texture remplit toute l'image bord à bord (aucune zone transparente, aucune marge).",
  ]
    .filter(Boolean)
    .join('\n');
}

/** Toutes les textures sur une planche : un carré par case, séparés par une fine bande transparente. */
export function buildTextureSheetPrompt(element: QuartierElement, cols: number, rows: number): string {
  const cells = element.variants.map(
    (v, i) => `- Case ${i + 1} (${v.name}) : ${i === 0 ? element.look : (v.change ?? '')}.`,
  );
  return [
    `Crée ${element.variants.length} textures de sol pour un jeu de stratégie vu de dessus, sur UNE SEULE image : une grille de ${cols} colonnes sur ${rows} lignes, une texture par case, de gauche à droite puis de haut en bas.`,
    STYLE,
    VUE,
    'Chaque texture est un CARRÉ aussi large que sa case, centré dans la case ; les carrés sont séparés par une fine bande de fond transparent. Chaque carré est raccordable sur lui-même (seamless, tileable : gauche avec droite, haut avec bas), sans couture, avec des détails petits, nombreux et répartis au hasard.',
    'Toutes les textures ont la même échelle de détails et la même luminosité : elles se touchent sur la carte.',
    ...cells,
    SEULE,
    'Format : image PNG paysage 1536×1024 ; seules les bandes entre les carrés sont en FOND TRANSPARENT (canal alpha), sans damier gris et blanc.',
  ].join('\n');
}
