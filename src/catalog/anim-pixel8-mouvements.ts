/* Look 8 bits : tout ce qui fait bouger le personnage au-delà de la marche et du saut. Acrobaties, eau,
   escalade, déplacements avec un objet, et les gags rétro quand il lui arrive malheur. Vue de côté,
   tourné vers la droite ; l'eau, les murs et les objets lourds ne sont pas dessinés, le jeu les pose. */
import { seg, type SheetSpec } from './anim-types';

export const PIXEL8_MOVE_SHEETS: readonly Omit<SheetSpec, 'family' | 'view'>[] = [
  {
    id: 'p8_acrobaties',
    label: '8 bits : saltos, roulade, glissade',
    priority: 2,
    use: 'Les figures d’un jeu de plateforme nerveux : saut périlleux, roulade, glissade, chute et réception.',
    rows: [
      [
        seg(
          'p8_salto_avant',
          'Salto avant',
          4,
          12,
          'en l’air, il fait un tour complet vers l’avant, groupé, les genoux contre la poitrine',
        ),
        seg(
          'p8_salto_arriere',
          'Salto arrière',
          4,
          12,
          'il saute et fait un tour complet en arrière, groupé, puis se réceptionne sur ses pieds',
        ),
      ],
      [
        seg('p8_roulade', 'Roulade', 4, 12, 'roulade avant au sol, en boule, puis il se redresse accroupi'),
        seg(
          'p8_glissade',
          'Glissade',
          2,
          8,
          'il glisse au sol sur une hanche, une jambe tendue devant, le bras en arrière pour l’équilibre',
        ),
      ],
      [
        seg(
          'p8_chute',
          'Chute',
          2,
          8,
          'il tombe dans le vide, bras et jambes écartés, cheveux vers le haut',
          true,
        ),
        seg(
          'p8_reception',
          'Réception',
          2,
          8,
          'il atterrit lourdement accroupi, une main au sol, puis se redresse',
        ),
      ],
    ],
  },
  {
    id: 'p8_eau',
    label: '8 bits : plonger, nager, sous l’eau',
    priority: 2,
    use: 'Les niveaux aquatiques. L’eau est invisible : le jeu la dessine par-dessus.',
    effects:
      'seulement quelques petites bulles rondes en pixel art 8 bits devant sa bouche quand il est sous l’eau (aucune eau, aucune vague, aucune éclaboussure)',
    rows: [
      [
        seg(
          'p8_plongeon',
          'Plonger',
          4,
          10,
          'il saute, bras tendus au-dessus de la tête, bascule tête la première et file vers le bas en flèche',
        ),
        seg(
          'p8_nage',
          'Nager en surface',
          4,
          8,
          'à l’horizontale, la tête hors de l’eau, il nage le crawl, un bras puis l’autre, les jambes qui battent',
          true,
        ),
      ],
      [
        seg(
          'p8_nage_dessous',
          'Nager sous l’eau',
          4,
          8,
          'à l’horizontale, il nage la brasse, les joues gonflées, des bulles devant la bouche',
          true,
        ),
        seg(
          'p8_flotte',
          'Faire du surplace',
          2,
          4,
          'à la verticale, il bat doucement des bras et des jambes pour rester sur place',
          true,
        ),
      ],
      [
        seg(
          'p8_boit_tasse',
          'Boire la tasse',
          3,
          8,
          'à la verticale, il se débat, agite les bras, la bouche ouverte, la tête qui monte et descend',
          true,
        ),
        seg(
          'p8_sortir_eau',
          'Sortir de l’eau',
          3,
          8,
          'il se hisse hors de l’eau, se relève et s’ébroue en secouant la tête',
        ),
      ],
    ],
  },
  {
    id: 'p8_escalade',
    label: '8 bits : escalader, se suspendre, liane',
    priority: 2,
    use: 'Grimper partout : mur, corniche, liane. Le mur et la liane ne sont pas dessinés.',
    rows: [
      [
        seg(
          'p8_escalade_mur',
          'Escalader un mur',
          4,
          8,
          'face à un mur invisible à droite, il grimpe : main droite et pied gauche, puis main gauche et pied droit',
          true,
        ),
        seg(
          'p8_suspendu',
          'Suspendu',
          2,
          3,
          'suspendu par les deux mains à une corniche invisible au-dessus de lui, les jambes qui balancent',
          true,
        ),
      ],
      [
        seg(
          'p8_suspendu_avance',
          'Avancer suspendu',
          4,
          8,
          'suspendu par les mains, il avance vers la droite une main après l’autre',
          true,
        ),
        seg(
          'p8_se_hisser',
          'Se hisser',
          4,
          8,
          'suspendu, il tire sur ses bras, pose un genou en haut, puis se relève debout sur la corniche',
        ),
      ],
      [
        seg(
          'p8_liane',
          'Se balancer à une liane',
          4,
          6,
          'les deux mains au-dessus de la tête sur une liane invisible, il se balance d’avant en arrière, jambes groupées puis tendues',
          true,
        ),
      ],
    ],
  },
  {
    id: 'p8_deplacements',
    label: '8 bits : ramper, se faufiler, pousser, porter',
    priority: 2,
    use: 'Se cacher, déplacer une caisse, porter un objet : le personnage agit sur le monde.',
    rows: [
      [
        seg(
          'p8_furtif',
          'Se faufiler',
          4,
          8,
          'il avance sur la pointe des pieds, courbé, les bras repliés devant lui comme un voleur',
          true,
        ),
        seg(
          'p8_ramper',
          'Ramper',
          4,
          8,
          'à plat ventre, il rampe vers la droite en s’aidant des coudes',
          true,
        ),
      ],
      [
        seg(
          'p8_pousser',
          'Pousser',
          4,
          8,
          'penché en avant, les deux mains contre une caisse invisible à droite, il pousse de toutes ses forces en avançant',
          true,
        ),
        seg(
          'p8_tirer',
          'Tirer',
          4,
          8,
          'tourné vers la droite, il tire à reculons une caisse invisible, les bras tendus, les talons qui glissent',
          true,
        ),
      ],
      [
        seg(
          'p8_soulever',
          'Soulever',
          3,
          8,
          'il s’accroupit, attrape un gros objet invisible et le soulève au-dessus de sa tête',
        ),
        seg(
          'p8_porter',
          'Marcher en portant',
          4,
          8,
          'il marche, les deux bras levés au-dessus de la tête comme s’il portait une caisse',
          true,
        ),
      ],
    ],
  },
  {
    id: 'p8_gags',
    label: '8 bits : assommé, électrocuté, brûlé, aplati',
    priority: 3,
    use: 'Les malheurs comiques des jeux rétro, qui rendent un échec drôle plutôt que frustrant.',
    effects:
      'seulement de petits effets en pixel art 8 bits, de la même palette et du même contour noir : les étoiles qui tournent, les éclairs, la fumée et la flamme cités dans les descriptions',
    rows: [
      [
        seg(
          'p8_etourdi',
          'Étourdi',
          2,
          6,
          'il titube, les yeux en spirale, trois petites étoiles tournent au-dessus de sa tête',
          true,
        ),
        seg(
          'p8_electrocute',
          'Électrocuté',
          2,
          12,
          'raide, bras et jambes écartés, les cheveux dressés ; une image normale, puis une image en négatif où l’on voit son squelette, avec de petits éclairs',
          true,
        ),
      ],
      [
        seg(
          'p8_brule',
          'Fesses brûlées',
          2,
          10,
          'il saute en l’air en se tenant les fesses, une petite flamme et de la fumée derrière lui',
          true,
        ),
        seg(
          'p8_glisse_tombe',
          'Glisser et tomber',
          3,
          8,
          'il glisse, les jambes partent en avant, et il tombe lourdement sur les fesses',
        ),
      ],
      [
        seg(
          'p8_aplati',
          'Aplati',
          3,
          8,
          'écrasé comme une crêpe, à plat au sol, puis il reprend sa forme d’un coup, comme un ressort',
        ),
        seg(
          'p8_defaite_retro',
          'Perdre une vie',
          3,
          6,
          'il se tourne de face, sursaute, bras écartés et yeux en croix, puis tombe vers le bas',
        ),
      ],
    ],
  },
];
