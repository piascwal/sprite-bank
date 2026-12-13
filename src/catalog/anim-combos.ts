/* Combos montrés d'un seul tenant (vue de côté) : les transitions entre les coups sont dessinées. */
import { side } from './anim-combat';
import { seg, type SheetSpec } from './anim-types';

/* Enchaînements : les exemples de la liste des coups (A = poing léger, B = poing fort, C = pied léger,
   D = pied fort). Un combo est UNE animation qui continue d'une ligne à l'autre. */
export const COMBO_SHEETS: readonly SheetSpec[] = [
  side(
    {
      id: 'combo_rafale',
      label: 'Combo Rafale (A A A C B D)',
      priority: 1,
      use: 'Trois poings légers, pied léger, poing fort, pied fort, d’un seul tenant.',
      rows: [
        [
          seg(
            'rafale',
            'Rafale',
            7,
            16,
            'depuis la garde : trois directs rapides du bras avant qui s’enchaînent en avançant un peu (bras tendu, à moitié replié, retendu…)',
          ),
        ],
        [
          seg(
            'rafale',
            'Rafale',
            7,
            16,
            'suite du même mouvement : petit coup de pied fouetté à hauteur de taille, puis gros direct du bras arrière, buste engagé',
          ),
        ],
        [
          seg(
            'rafale',
            'Rafale',
            6,
            14,
            'suite et fin : grand coup de pied circulaire à hauteur de tête, puis retour en garde',
          ),
        ],
      ],
    },
    'combo',
  ),
  side(
    {
      id: 'combo_lanceur',
      label: 'Combo Lanceur (↓+B ▸ saut ▸ A C B D)',
      priority: 1,
      use: 'Uppercut qui envoie en l’air, saut à sa poursuite, quatre coups aériens.',
      rows: [
        [
          seg(
            'lanceur',
            'Lanceur',
            7,
            14,
            "depuis la garde : il plonge accroupi, uppercut vertical qui l'amène sur la pointe des pieds, puis il fléchit et s'élance en l'air",
          ),
        ],
        [
          seg(
            'lanceur',
            'Lanceur',
            7,
            15,
            "suite, en l'air (aucun sol) : poing sauté vers l'avant, coup de pied sauté, puis gros coup de poing vers le bas",
          ),
        ],
        [
          seg(
            'lanceur',
            'Lanceur',
            6,
            13,
            'suite et fin : grand coup de pied tendu dans les airs, puis il redescend et se réceptionne en garde',
          ),
        ],
      ],
    },
    'combo',
  ),
  side(
    {
      id: 'combo_balayage',
      label: 'Combo Balayage (↓+A ↓+C ↓+D)',
      priority: 2,
      use: 'Trois coups accroupis enchaînés, jusqu’à la balayette.',
      rows: [
        [
          seg(
            'balayage',
            'Balayage',
            6,
            15,
            'accroupi en garde du début à la fin : direct rapide à hauteur de hanche, puis petit coup de pied au ras du sol',
          ),
        ],
        [
          seg(
            'balayage',
            'Balayage',
            7,
            13,
            'suite et fin : il pivote au ras du sol, jambe tendue qui fauche vers l’avant (une main au sol), puis revient accroupi en garde ; il reste accroupi jusqu’à la dernière image, sans jamais se relever',
          ),
        ],
      ],
    },
    'combo',
  ),
];
