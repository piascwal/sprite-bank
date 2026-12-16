/* Planches « véhicules » (vue de côté, tourné vers la droite) : monter, conduire, descendre. Le véhicule
   n'est jamais dessiné : le personnage mime, et le jeu pose le véhicule (sa carrosserie, ses vitres)
   devant ou derrière lui. Assis au volant, seul le haut du corps compte : c'est ce qu'on voit à travers
   la vitre ou au-dessus de la portière. Les noms d'animation commencent par v_ pour ne jamais se
   confondre avec ceux des autres planches. */
import { seg, type SheetSpec } from './anim-types';

const vehicule = (spec: Omit<SheetSpec, 'family' | 'view'>): SheetSpec => ({
  ...spec,
  family: 'vehicule',
  view: 'cote',
});

const INVISIBLE = 'le véhicule est invisible : ne le dessine pas, le personnage mime seul';

export const VEHICLE_SHEETS: readonly SheetSpec[] = [
  vehicule({
    id: 'veh_voiture',
    label: 'Voiture : monter, conduire, descendre',
    priority: 2,
    use: 'Entrer dans une voiture, la conduire (vu à travers la vitre), en sortir. Le jeu dessine la voiture.',
    rows: [
      [
        seg(
          'v_ouvrir_portiere',
          'Ouvrir la portière',
          3,
          8,
          `debout, il tend la main et tire une portière vers lui (${INVISIBLE})`,
        ),
        seg(
          'v_monter_voiture',
          'Monter en voiture',
          5,
          8,
          `il se baisse, glisse une jambe puis le buste vers l'avant et s'assoit sur un siège bas (${INVISIBLE})`,
        ),
      ],
      [
        seg(
          'v_conduire',
          'Conduire',
          4,
          6,
          "assis bien droit, les deux mains sur un volant invisible devant lui, il tourne un peu le volant d'un côté puis de l'autre ; la dernière image rejoint la première",
          true,
        ),
        seg(
          'v_klaxon',
          'Klaxonner',
          3,
          8,
          'assis, il frappe le centre du volant invisible du plat de la main, sourire en coin',
        ),
      ],
      [
        seg(
          'v_descendre_voiture',
          'Descendre de voiture',
          5,
          8,
          `assis, il pivote, pose un pied au sol, se hisse et se redresse debout (${INVISIBLE})`,
        ),
        seg(
          'v_fermer_portiere',
          'Fermer la portière',
          3,
          8,
          `debout, il pousse une portière invisible d'un geste sec`,
        ),
      ],
    ],
  }),
  vehicule({
    id: 'veh_deux_roues',
    label: 'Deux-roues : vélo, scooter',
    priority: 3,
    use: 'Enfourcher un vélo ou un scooter, rouler, freiner et en descendre. Le jeu dessine l’engin.',
    rows: [
      [
        seg(
          'v_enfourcher',
          'Enfourcher',
          5,
          8,
          `debout, il lève une jambe par-dessus une selle invisible et s'assoit, mains en avant sur un guidon (${INVISIBLE})`,
        ),
      ],
      [
        seg(
          'v_pedaler',
          'Pédaler',
          6,
          10,
          'assis, penché en avant, mains sur le guidon invisible, ses jambes pédalent en cercle ; la dernière image rejoint la première',
          true,
        ),
      ],
      [
        seg(
          'v_descendre_deux_roues',
          'Freiner et descendre',
          5,
          8,
          'assis, il serre le guidon pour freiner, pose un pied au sol, passe la jambe par-dessus et se redresse debout',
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
