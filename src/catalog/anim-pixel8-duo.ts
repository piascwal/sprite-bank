/* Look 8 bits : le duo de skate. Celui qui n'est pas joué filme l'autre et réagit ; les deux font une figure
   ensemble quand ils se passent le relais. Des POSES CLÉS (une image par geste, voir prompts-duo.ts) : le jeu
   les fait vivre. Animations nommées p8_sk_filme_… et p8_sk_duo_…, tourné vers la droite. */
import { seg, type SheetSpec } from './anim-types';

const pose = (anim: string, label: string, desc: string) => seg(anim, label, 1, 4, desc);

export const PIXEL8_DUO_SHEETS: readonly Omit<SheetSpec, 'family' | 'view'>[] = [
  {
    id: 'p8_skate_filme_vie',
    label: '8 bits skate : il filme et réagit',
    use: 'Le copain qui filme est content, surpris, a peur ou se moque, la caméra toujours dans une main. Poses clés.',
    priority: 2,
    rows: [
      [
        pose('p8_sk_filme_content', 'Content', 'poing libre levé, grand sourire, il filme toujours'),
        pose('p8_sk_filme_fou', 'Complètement fou', 'il bondit de joie, un bras au ciel, caméra brandie'),
      ],
      [
        pose('p8_sk_filme_surpris', 'Surpris', 'buste en arrière, bouche en O, main libre sur la tête'),
        pose('p8_sk_filme_peur', 'Il a peur pour lui', 'recroquevillé, main libre devant les yeux'),
      ],
      [
        pose('p8_sk_filme_moque', 'Il se moque', 'plié de rire, la main libre sur le ventre'),
        pose('p8_sk_filme_respect', 'Respect', 'menton relevé, pouce levé de la main libre'),
      ],
    ],
  },
  {
    id: 'p8_skate_duo',
    label: '8 bits skate : figures à deux',
    use: 'La moitié d’une figure à deux (tape dans la main, accolade…) : le jeu met l’autre rider en face. Poses clés.',
    priority: 2,
    rows: [
      [
        pose('p8_sk_duo_tope', 'High five', 'en l’air sur sa planche, paume ouverte tendue vers la droite'),
        pose('p8_sk_duo_poing', 'Fist bump', 'en l’air sur sa planche, poing tendu vers la droite'),
      ],
      [
        pose(
          'p8_sk_duo_calin',
          'Accolade',
          'en l’air sur sa planche, les deux bras qui se referment vers la droite',
        ),
        pose('p8_sk_duo_torse', 'Choc de torses', 'en l’air sur sa planche, torse bombé, bras en arrière'),
      ],
      [
        pose('p8_sk_duo_dos', 'Dos à dos', 'bras croisés, le dos appuyé vers la gauche, sourire de star'),
        pose('p8_sk_duo_porte', 'Porté', 'les deux bras à la verticale, paumes vers le ciel'),
      ],
    ],
  },
  {
    id: 'p8_skate_tandem',
    label: '8 bits skate : figures à deux corps',
    use: 'MAT et MAR-1 dessinés ensemble, accrochés l’un à l’autre en plein vol. Générés sans planche de skate : elle est ajoutée ensuite. Poses clés.',
    priority: 2,
    rows: [
      [
        pose(
          'p8_sk_tandem_piggyback',
          'Piggyback Grab',
          'le fils sur le dos du père, qui attrape la planche',
        ),
        pose('p8_sk_tandem_cross', 'Cross Grab', 'face à face, chacun attrape la planche de l’autre'),
      ],
      [
        pose('p8_sk_tandem_superman', 'Double Superman', 'tous les deux à l’horizontale, poing devant'),
        pose('p8_sk_tandem_brouette', 'Wheelbarrow', 'le père tient les chevilles du fils, bras en avion'),
      ],
      [
        pose('p8_sk_tandem_helico', 'Helicopter', 'le père fait tournoyer son fils par les mains'),
        pose('p8_sk_tandem_mouton', 'Leapfrog', 'le fils saute par-dessus son père'),
      ],
    ],
  },
];
