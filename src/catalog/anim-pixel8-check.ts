/* Look 8 bits : le check, que deux personnages se font face à face. Chaque geste a deux images, l'élan puis le
   contact ; le jeu met l'autre personnage en miroir et les colle au point de contact (voir prompts-check.ts). */
import { seg, type SheetSpec } from './anim-types';

const geste = (anim: string, label: string, desc: string) =>
  seg(`p8_check_${anim}`, label, 2, 4, `l'élan, puis le contact : ${desc}`);

export const PIXEL8_CHECK_SHEETS: readonly Omit<SheetSpec, 'family' | 'view'>[] = [
  {
    id: 'p8_check',
    label: '8 bits : le check, gestes 1 à 4',
    use: 'Un check à deux, face à face : poing, paume en l’air, paume en bas, coude. Chaque geste : élan, puis contact.',
    priority: 3,
    rows: [
      [
        geste('poing', 'Poing contre poing', 'bras tendu, poing fermé à hauteur d’épaule'),
        geste('paume', 'Paume en l’air', 'bras tendu vers le haut, main ouverte'),
      ],
      [
        geste('paume_basse', 'Paume en bas', 'bras tendu vers le bas, main ouverte'),
        geste('coude', 'Coude contre coude', 'bras plié, le coude pointé vers la droite'),
      ],
    ],
  },
  {
    id: 'p8_check_2',
    label: '8 bits : le check, gestes 5 à 8',
    use: 'La suite du check : épaule en l’air, dos à dos, semelle contre semelle, pose finale. Chaque geste : élan, puis contact.',
    priority: 3,
    rows: [
      [
        geste('epaule', 'Épaule contre épaule', 'en plein saut, l’épaule lancée vers la droite'),
        geste('dos', 'Dos à dos', 'tourné vers la gauche, bras croisés, le dos à droite'),
      ],
      [
        geste('pied', 'Semelle contre semelle', 'sur une jambe, l’autre tendue, la semelle en avant'),
        geste('final', 'Pose finale', 'jambes écartées, index tendu vers le ciel'),
      ],
    ],
  },
];
