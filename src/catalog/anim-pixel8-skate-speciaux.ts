/* Look 8 bits : figures spéciales de skate, débloquées dans un jeu quand le public est en feu. Une seule
   POSE CLÉ par figure, très exagérée, unique en silhouette (le jeu la tient pendant le saut). */
import { seg, type SheetSpec } from './anim-types';

const PLANCHE =
  'une seule image, la pose clé, exagérée façon jeu d’arcade et reconnaissable en silhouette ; la planche de skate est dessinée, toujours la même : une planche 8 bits simple (plateau, deux paires de roues), aux couleurs du personnage';

const pose = (anim: string, label: string, desc: string) => seg(anim, label, 1, 1, `${desc} (${PLANCHE})`);

export const PIXEL8_SKATE_SPECIAUX: Omit<SheetSpec, 'family' | 'view'> = {
  id: 'p8_skate_speciaux',
  label: '8 bits skate : figures spéciales',
  use: 'Six figures spéciales très exagérées, une pose clé chacune, pour les moments où le public est en feu.',
  priority: 2,
  rows: [
    [
      pose(
        'p8_sk_etoile',
        'L’Étoile',
        'en plein saut, la planche tenue d’une main au-dessus de la tête, l’autre bras grand ouvert, jambes écartées en grand X, il crie de joie',
      ),
      pose(
        'p8_sk_superman',
        'Le Superman',
        'allongé à l’horizontale, les deux bras tendus devant lui tiennent la planche par le nez, jambes tendues et serrées derrière, comme s’il volait',
      ),
    ],
    [
      pose(
        'p8_sk_christ',
        'Le Christ Air',
        'corps vertical, bras écartés en croix, une main tient la planche à la verticale au bout du bras, jambes serrées, tête en arrière',
      ),
      pose(
        'p8_sk_helico',
        'L’Hélico',
        'il tourne sur lui-même, à moitié de dos, la planche tenue d’une main sous ses jambes repliées, l’autre poing levé, cheveux qui volent',
      ),
    ],
    [
      pose(
        'p8_sk_ange',
        'Le Saut de l’Ange',
        'la tête en bas, les pieds en l’air, le corps cambré en arc, bras écartés comme des ailes, la planche collée sous les pieds',
      ),
      pose(
        'p8_sk_pogo',
        'Le Pogo Fou',
        'debout sur la planche tenue à la verticale contre son ventre, à deux mains, genoux tirés vers le haut, grimace de folie',
      ),
    ],
  ],
};
