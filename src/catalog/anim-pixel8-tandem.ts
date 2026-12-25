/* Look 8 bits : les figures à deux corps du duo (voir prompts-tandem.ts). MAT et MAR-1 sont dessinés ENSEMBLE,
   accrochés l'un à l'autre en plein vol ; une pose par figure, générée SANS planche de skate (elle est ajoutée
   ensuite, et elle seule bouge). Rangées avec MAT. Animations nommées p8_sk_tandem_… */
import { type SheetSpec, seg } from './anim-types';

type Figure = readonly [id: string, nom: string, desc: string];

const pose = ([id, nom, desc]: Figure) => seg(`p8_sk_tandem_${id}`, nom, 1, 4, desc);

const serie = (
  id: string,
  suite: string,
  [a, b, c, d, e, f]: readonly [Figure, Figure, Figure, Figure, Figure, Figure],
): Omit<SheetSpec, 'family' | 'view'> => ({
  id,
  label: `8 bits skate : figures à deux corps${suite}`,
  use: 'MAT et MAR-1 ensemble, accrochés l’un à l’autre en plein vol, sans planche de skate (ajoutée ensuite). Poses clés.',
  priority: 2,
  rows: [
    [pose(a), pose(b)],
    [pose(c), pose(d)],
    [pose(e), pose(f)],
  ],
});

export const PIXEL8_TANDEM_SHEETS: readonly Omit<SheetSpec, 'family' | 'view'>[] = [
  serie('p8_skate_tandem', '', [
    ['piggyback', 'Piggyback Grab', 'le fils sur le dos du père, qui attrape la planche'],
    ['cross', 'Cross Grab', 'face à face, chacun attrape la planche de l’autre'],
    ['superman', 'Double Superman', 'tous les deux à l’horizontale, poing devant'],
    ['brouette', 'Wheelbarrow', 'le père tient les chevilles du fils, bras en avion'],
    ['helico', 'Helicopter', 'le père fait tournoyer son fils par les mains'],
    ['mouton', 'Leapfrog', 'le fils saute par-dessus son père'],
  ]),
  serie('p8_skate_tandem_b', ' (2)', [
    ['guitare', 'Human Guitar', 'le père joue de son fils comme d’une guitare'],
    ['surf', 'Dad Surfer', 'le fils surfe debout sur le dos du père'],
    ['bowling', 'Dad Bowling', 'le père lance son fils roulé en boule'],
    ['canape', 'Couch Potatoes', 'assis côte à côte sur un canapé invisible'],
    ['yinyang', 'Yin Yang', 'tête-bêche en cercle, chacun tient les chevilles de l’autre'],
    ['totem', 'Totem Pole', 'le fils sur les épaules du père, bras croisés'],
  ]),
  serie('p8_skate_tandem_c', ' (3)', [
    ['fusee', 'Rocket Launch', 'le père propulse son fils droit comme une fusée'],
    ['drapeau', 'Human Flag', 'le fils flotte au bras du père comme un drapeau'],
    ['zombies', 'Zombie Train', 'l’un derrière l’autre, bras raides'],
    ['tortue', 'Turtle Shell', 'le fils sur le dos du père, ventre vers le ciel'],
    ['disco', 'Disco Fever', 'côte à côte, un doigt vers le ciel'],
    ['penseurs', 'Double Thinker', 'assis dos à dos, le menton sur le poing'],
  ]),
  serie('p8_skate_tandem_d', ' (4)', [
    ['peche', 'Catch of the Day', 'le père tient son fils par une cheville'],
    ['papa', 'Reverse Dad', 'le fils porte son père dans ses bras'],
    ['semelles', 'Sole Mates', 'coup de pied sauté, semelle contre semelle'],
    ['bombe', 'Double Cannonball', 'côte à côte en boule, le nez pincé'],
    ['crabes', 'Crab Stack', 'deux crabes l’un sur l’autre'],
    ['sieste', 'Nap Time', 'allongés dans le vide, ils dorment'],
  ]),
];
