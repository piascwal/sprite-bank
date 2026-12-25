/* Look 8 bits : ce que jouent les personnages dans les films d'un jeu, à pied. Le raté et le fou rire, le skate
   sous le bras, le téléphone, et de quoi se chambrer. Tourné vers la droite ; une ou deux images par mouvement. */
import { seg, type SheetSpec } from './anim-types';

const pose = (anim: string, label: string, desc: string) => seg(anim, label, 1, 4, desc);
const boucle = (anim: string, label: string, desc: string) => seg(anim, label, 2, 4, desc, true);

export const PIXEL8_FILMS_SHEETS: readonly Omit<SheetSpec, 'family' | 'view'>[] = [
  {
    id: 'p8_rate',
    label: '8 bits : le raté et le fou rire',
    use: 'Une chute dont on rit : il tombe, reste assis, sonné, puis éclate de rire.',
    priority: 3,
    rows: [
      [
        pose('p8_rate_vol', 'Il tombe', 'presque à l’horizontale, bras et jambes en étoile, bouche ouverte'),
        pose('p8_rate_sonne', 'Sonné, assis par terre', 'jambes écartées, bras ballants, yeux qui louchent'),
      ],
      [
        boucle(
          'p8_rate_rire',
          'Fou rire, assis par terre',
          'une main sur le ventre, tête en arrière puis en avant',
        ),
      ],
    ],
  },
  {
    id: 'p8_fou_rire',
    label: '8 bits : fou rire debout, skate sous le bras',
    use: 'Plié en deux de rire ; et la marche tranquille de celui qui a fini sa session.',
    priority: 3,
    rows: [
      [boucle('p8_fou_rire', 'Fou rire, plié en deux', 'les mains sur le ventre, puis il essuie une larme')],
      [boucle('p8_marche_skate', 'Il marche, le skate sous le bras', 'grand pas, puis jambes croisées')],
    ],
  },
  {
    id: 'p8_mal_dos',
    label: '8 bits : mal au dos',
    use: 'Il s’est fait mal au dos, et il en rajoute.',
    priority: 3,
    rows: [[boucle('p8_mal_dos', 'Mal au dos', 'courbé, une main sur les reins, puis à moitié redressé')]],
  },
  {
    id: 'p8_telephone',
    label: '8 bits : il filme au téléphone',
    use: 'Il filme l’autre avec un téléphone tenu à l’horizontale.',
    priority: 3,
    rows: [[boucle('p8_telephone', 'Il filme au téléphone', 'le téléphone devant les yeux, puis plus bas')]],
  },
  {
    id: 'p8_reactions',
    label: '8 bits : il chambre, il parle',
    use: 'De quoi se chambrer sans méchanceté : moquerie, air blasé, épaules haussées, et parler.',
    priority: 3,
    rows: [
      [
        boucle('p8_reac_moque', 'Il se moque', 'il montre du doigt en riant, l’autre main sur le ventre'),
        pose('p8_reac_blase', 'Blasé', 'bras croisés, yeux mi-clos, bouche plate'),
      ],
      [
        pose('p8_reac_epaules', 'Il hausse les épaules', 'deux paumes ouvertes vers le haut, sourcils levés'),
        boucle('p8_reac_parle', 'Il parle', 'une main ouverte devant lui, puis redescendue'),
      ],
    ],
  },
];
