/* Taille habituelle du personnage dans chaque mouvement, rapportée à sa taille debout (1 par défaut).
   Sert à mesurer l'échelle d'une planche importée : un personnage accroupi mesure environ les trois quarts
   de sa taille debout, un bras levé le grandit. 0 : posture trop variable (couché, roulade, KO…), la
   ligne ne sert pas à mesurer l'échelle et suit celle du reste de la planche.
   Valeurs mesurées sur les planches de LOLO (déc. 2026) ; à compléter pour un nouveau mouvement qui
   n'est pas debout. */

export const ANIM_HEIGHTS: Readonly<Record<string, number>> = {
  // accroupi
  accroupi: 0.75,
  garde_basse: 0.77,
  poing_accroupi: 0.77,
  pied_bas: 0.77,
  parade_basse: 0.75,
  balayette: 0.7,
  balayage: 0.78,
  // penché, en élan
  course: 0.9,
  course_se: 0.95,
  course_ne: 0.95,
  poing_fort: 0.95,
  touche_bas: 0.95,
  pousser: 0.9,
  tirer: 0.9,
  // en l'air, jambes repliées
  saut: 0.95,
  saut_avant: 0.8,
  saut_long: 0.85,
  pied_saute: 0.9,
  pied_saute_fort: 0.85,
  salto_arriere: 0.8,
  // à genoux, les mains au sol (mesuré sur vie_depassement de LOLO)
  epuise: 0.68,
  // assis
  assis: 0.65,
  chaise_assis: 0.65,
  v_conduire: 0.65,
  v_klaxon: 0.65,
  v_assis_passager: 0.65,
  v_regarder_fenetre: 0.65,
  v_pedaler: 0.8,
  // véhicules : on monte, on descend, la posture change trop
  v_monter_voiture: 0,
  v_descendre_voiture: 0,
  v_enfourcher: 0,
  v_descendre_deux_roues: 0,
  v_monter_marche: 0.95,
  v_ouvrir_portiere: 0.95,
  v_debout_barre: 1.1,
  // look 8 bits
  p8_accroupi: 0.75,
  p8_saut: 0.85,
  p8_ko: 0,
  p8_touche: 0.95,
  s_asseoir: 0.7,
  se_lever: 0.7,
  chaise_lever: 0.7,
  // bras levés au-dessus de la tête
  suspendu: 1.1,
  echelle: 1.05,
  brandir_bas: 1.15,
  porter_bas: 1.15,
  // trop variable : ne mesure pas l'échelle
  se_ressaisir: 0,
  reception: 0,
  ko: 0,
  ko_se: 0,
  ko_bas: 0,
  projete: 0,
  defaite: 0,
  relever: 0,
  se_relever: 0,
  roulade: 0,
  roulade_bas: 0,
  roulade_droite: 0,
  glissade: 0,
  glisser: 0,
  ramper: 0,
  nager: 0,
  dormir: 0,
  s_allonger: 0,
  esquive: 0,
  se_hisser: 0,
  ramasser: 0,
  ramasser_bas: 0,
  ramasser_se: 0,
  soulever: 0,
  chute: 0,
  trebucher: 0,
};

/** Taille habituelle du personnage dans le mouvement `anim`, rapportée à sa taille debout. */
export const animHeight = (anim: string): number => ANIM_HEIGHTS[anim] ?? 1;
