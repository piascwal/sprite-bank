/* Planches « véhicules » (vue de côté, tourné vers la droite) : monter, conduire, descendre. La voiture et
   le deux-roues sont dessinés avec le personnage, collés à lui, dans une case deux fois plus large
   (norme.vehicule) ; l'échelle vient de l'image la plus haute (`vehicle.tallest`, en tailles debout).
   Le bus ou le train du passager, trop grands pour une case, ne sont pas dessinés : il mime seul. Les noms
   d'animation commencent par v_ pour ne jamais se confondre avec ceux des autres planches. */
import { seg, type SheetSpec } from './anim-types';

const vehicule = (spec: Omit<SheetSpec, 'family' | 'view'>): SheetSpec => ({
  ...spec,
  family: 'vehicule',
  view: 'cote',
});

const INVISIBLE = 'le véhicule est invisible : ne le dessine pas, le personnage mime seul';
/** Le véhicule est dessiné avec le personnage, collé à lui : la découpe de la planche en fait une seule image. */
const avec = (vehicule: string): string =>
  `dessine aussi ${vehicule}, de profil, en entier, à la même échelle que le personnage, collé à lui pour former un seul bloc`;
const VOITURE = avec('une petite voiture compacte et arrondie, portière côté spectateur');
const DEUX_ROUES = avec('un vélo de ville');

export const VEHICLE_SHEETS: readonly SheetSpec[] = [
  vehicule({
    id: 'veh_voiture',
    vehicle: { tallest: 1 },
    label: 'Voiture : monter, conduire, descendre',
    priority: 2,
    use: 'Entrer dans une voiture, la conduire (vu à travers la vitre), en sortir. La voiture est dessinée avec le personnage.',
    rows: [
      [
        seg(
          'v_ouvrir_portiere',
          'Ouvrir la portière',
          3,
          8,
          `debout à côté de la voiture, il tend la main et tire la portière vers lui (${VOITURE})`,
        ),
        seg(
          'v_monter_voiture',
          'Monter en voiture',
          5,
          8,
          `il se baisse, glisse une jambe puis le buste dans la voiture et s’assoit au volant (${VOITURE})`,
        ),
      ],
      [
        seg(
          'v_conduire',
          'Conduire',
          4,
          6,
          `assis au volant, on le voit à travers la vitre, il tourne un peu le volant d’un côté puis de l’autre ; la dernière image rejoint la première (${VOITURE})`,
          true,
        ),
        seg(
          'v_klaxon',
          'Klaxonner',
          3,
          8,
          `assis au volant, il frappe le centre du volant du plat de la main, sourire en coin (${VOITURE})`,
        ),
      ],
      [
        seg(
          'v_descendre_voiture',
          'Descendre de voiture',
          5,
          8,
          `assis, il pivote, pose un pied au sol, sort de la voiture et se redresse debout à côté (${VOITURE})`,
        ),
        seg(
          'v_fermer_portiere',
          'Fermer la portière',
          3,
          8,
          `debout à côté de la voiture, il pousse la portière d’un geste sec (${VOITURE})`,
        ),
      ],
    ],
  }),
  vehicule({
    id: 'veh_deux_roues',
    vehicle: { tallest: 1.05 },
    label: 'Deux-roues : vélo',
    priority: 3,
    use: 'Enfourcher un vélo, rouler, freiner et en descendre. Le vélo est dessiné avec le personnage.',
    rows: [
      [
        seg(
          'v_enfourcher',
          'Enfourcher',
          5,
          8,
          `debout à côté du vélo, il lève une jambe par-dessus la selle et s’assoit, mains sur le guidon (${DEUX_ROUES})`,
        ),
      ],
      [
        seg(
          'v_pedaler',
          'Pédaler',
          6,
          10,
          `assis sur la selle, penché en avant, mains sur le guidon, ses jambes pédalent en cercle et les roues tournent ; la dernière image rejoint la première (${DEUX_ROUES})`,
          true,
        ),
      ],
      [
        seg(
          'v_descendre_deux_roues',
          'Freiner et descendre',
          5,
          8,
          `assis, il serre les freins, pose un pied au sol, passe la jambe par-dessus la selle et se redresse debout à côté du vélo (${DEUX_ROUES})`,
        ),
      ],
    ],
  }),
  vehicule({
    id: 'veh_passager',
    label: 'Passager : bus, train, manège',
    priority: 3,
    use: 'Monter dans un transport, s’asseoir et regarder par la fenêtre, ou voyager debout accroché à la barre.',
    rows: [
      [
        seg(
          'v_monter_marche',
          'Monter la marche',
          4,
          8,
          `il lève le genou et monte une haute marche, une main sur une barre (${INVISIBLE})`,
        ),
      ],
      [
        seg(
          'v_assis_passager',
          'Assis, passager',
          4,
          4,
          'assis de profil, mains sur les genoux, il se balance doucement avec les cahots ; la dernière image rejoint la première',
          true,
        ),
        seg(
          'v_regarder_fenetre',
          'Regarder dehors',
          4,
          4,
          'assis, il tourne la tête vers le spectateur comme vers une fenêtre, curieux, puis revient',
          true,
        ),
      ],
      [
        seg(
          'v_debout_barre',
          'Debout à la barre',
          4,
          4,
          'debout, un bras levé tenant une barre invisible au-dessus de lui, il tangue un peu ; la dernière image rejoint la première',
          true,
        ),
      ],
    ],
  }),
];
