/* Prompts des figures à deux corps du duo de skate : MAT et MAR-1 dessinés ENSEMBLE, sans planche ni caméra (les
   planches sont ajoutées par script). Quatre séries de 6 figures. À joindre : les deux références 8 bits. Pour un
   autre que MAT, adapter sa description entre parenthèses. */

const AVANT = `À partir des DEUX images de référence jointes, « {nom} » (le grand, barbe grise, t-shirt noir, jean) et « MAR-1 » (casque blanc, maillot bleu marine et orange), garde exactement les mêmes visages, les mêmes corpulences, les mêmes vêtements et les mêmes couleurs, dans le même pixel art 8 bits, avec la même taille de pixel. Dessine UNE planche de 6 FIGURES ACROBATIQUES À DEUX, en plein vol : à chaque fois {nom} et MAR-1 ENSEMBLE, accrochés l'un à l'autre, comme une seule silhouette. Vu de côté, tournés vers la DROITE.

AUCUNE PLANCHE DE SKATE : les références en montrent une, ne la dessine JAMAIS. Le jeu l'ajoutera ensuite. Les pieds sont bien visibles, à plat comme s'ils étaient posés sur une planche invisible. Rien dans les mains : pas de caméra, pas d'accessoire.

Disposition : 3 lignes de 2 figures, bien espacées, sans que deux figures se touchent (même bras et jambes tendus). Exactement 2 personnages par figure, soit 12 en tout. {nom} est toujours un peu plus grand que MAR-1, et l'échelle est la même partout. Expressions exagérées, façon dessin animé. Chaque figure se reconnaît à sa silhouette seule.`;

const APRES = `INTERDIT : planche de skate, roues, caméra, troisième personnage, membre en trop, texte, nom des figures, ombre au sol, effets, traits de vitesse, décor.

Rappel : vrai pixel art sur une grille régulière, aucun anticrénelage ; PNG à FOND TRANSPARENT (pas de fond gris, pas de damier, pas de couleur unie).`;

const serie = (figures: string) => `${AVANT}\n\n${figures}\n\n${APRES}`;

export const PROMPTS_TANDEM: Readonly<Record<string, string>> = {
  p8_skate_tandem:
    serie(`Ligne 1, figure 1 « Piggyback Grab » : MAR-1 est accroché sur le dos de {nom}, un bras autour de ses épaules, l'autre poing levé vers le ciel, il rit. {nom} est très accroupi, genoux contre lui, une main descendue juste sous ses pieds, doigts refermés comme s'il attrapait une planche, l'autre bras tendu derrière.
Ligne 1, figure 2 « Cross Grab » : face à face, tous les deux accroupis en l'air, genoux remontés, front contre front. Chacun tend un bras vers le bas pour attraper sous les pieds de l'autre, les deux bras se croisent en X. L'autre bras est levé derrière.
Ligne 2, figure 1 « Double Superman » : les deux corps à l'horizontale, allongés dans le vide vers la droite, MAR-1 juste au-dessus de {nom}, une main posée sur son épaule. Chacun a l'autre poing tendu devant, jambes tendues derrière, bouche ouverte qui crie.
Ligne 2, figure 2 « Wheelbarrow » : {nom} est debout, genoux fléchis, et tient les deux chevilles de MAR-1. MAR-1 est à l'horizontale devant lui, vers la droite, les bras grands ouverts comme un avion, très fier.
Ligne 3, figure 1 « Helicopter » : {nom}, penché en arrière, tient MAR-1 par les deux mains et le fait tournoyer. MAR-1 vole à l'horizontale vers la droite, jambes tendues au loin. Tous les deux ont la bouche grande ouverte.
Ligne 3, figure 2 « Leapfrog » : MAR-1 passe par-dessus {nom} à saute-mouton, les deux mains appuyées sur ses épaules, jambes écartées en grand écart. {nom} est accroupi dessous, il rentre la tête et lève les yeux vers lui, inquiet.`),
  p8_skate_tandem_b:
    serie(`Ligne 1, figure 1 « Human Guitar » : {nom} tient MAR-1 à l'horizontale en travers de son ventre, comme une guitare : une main sous ses épaules, l'autre qui gratte son ventre comme des cordes. {nom} rejette la tête en arrière, bouche ouverte de rockeur, une jambe lancée devant. MAR-1 est raide comme une planche, bras collés au corps, mort de rire.
Ligne 1, figure 2 « Dad Surfer » : {nom} est à plat ventre à l'horizontale, bras tendus devant et jambes tendues derrière, comme une planche de surf, l'air résigné. MAR-1 est debout sur son dos, genoux fléchis, bras écartés comme un surfeur, grand sourire.
Ligne 2, figure 1 « Dad Bowling » : {nom}, une jambe pliée devant et l'autre tendue loin derrière, lance MAR-1 vers la droite, le bras tendu devant lui. MAR-1 est roulé en boule bien ronde, genoux contre la poitrine, posé sur la main de {nom}, les yeux écarquillés.
Ligne 2, figure 2 « Couch Potatoes » : assis côte à côte dans le vide comme sur un canapé invisible, jambes croisées. {nom} a un bras autour des épaules de MAR-1, MAR-1 a les deux mains derrière la tête. Tous les deux ont l'air complètement détendus, yeux mi-clos.
Ligne 3, figure 1 « Yin Yang » : les deux corps courbés forment un grand cercle, tête-bêche : {nom} en haut, la tête vers la droite, MAR-1 en bas, la tête vers la gauche. Chacun tient les chevilles de l'autre. Le milieu du cercle est vide.
Ligne 3, figure 2 « Totem Pole » : MAR-1 est assis sur les épaules de {nom}, qui est accroupi en tailleur dans le vide. Tous les deux ont les bras croisés sur la poitrine, le menton levé et le même air très sérieux.`),
  p8_skate_tandem_c:
    serie(`Ligne 1, figure 1 « Rocket Launch » : {nom}, accroupi, les deux bras tendus vers le ciel, propulse MAR-1 en le poussant sous les pieds. MAR-1 est à la verticale au-dessus, tout droit comme une fusée, bras collés le long du corps, menton levé, joues gonflées.
Ligne 1, figure 2 « Human Flag » : {nom} est debout, tout droit comme un mât, un bras levé. MAR-1 s'accroche à ce bras avec ses deux mains et flotte à l'horizontale vers la droite comme un drapeau, jambes tendues.
Ligne 2, figure 1 « Zombie Train » : l'un derrière l'autre, MAR-1 devant à droite, {nom} derrière. {nom} a les deux bras raides posés sur les épaules de MAR-1, MAR-1 a les deux bras raides tendus devant lui. Têtes penchées sur le côté, yeux vides, langue pendante, genoux pliés.
Ligne 2, figure 2 « Turtle Shell » : dos contre dos, bras accrochés par les coudes. {nom} est penché en avant, plié en deux, et porte MAR-1 couché sur son dos, ventre vers le ciel, bras et jambes qui gigotent en l'air comme une tortue retournée.
Ligne 3, figure 1 « Disco Fever » : côte à côte, une jambe tendue sur le côté et le bassin déhanché. Chacun a un doigt pointé vers le ciel en diagonale et l'autre main sur la hanche, MAR-1 en miroir de {nom}. Sourires de star.
Ligne 3, figure 2 « Double Thinker » : assis dos à dos dans le vide, chacun le coude sur le genou et le menton posé sur le poing, sourcils froncés, plongés dans leurs pensées comme deux statues.`),
  p8_skate_tandem_d:
    serie(`Ligne 1, figure 1 « Catch of the Day » : {nom}, très fier, le torse bombé, tient MAR-1 à bout de bras par une cheville, la tête en bas, comme un énorme poisson qu'il vient de pêcher. MAR-1 a les bras croisés et boude.
Ligne 1, figure 2 « Reverse Dad » : les rôles sont inversés : MAR-1 porte {nom} couché dans ses deux bras, genoux qui tremblent, dents serrées. {nom} a un bras autour de son cou, l'autre main derrière la tête, une jambe levée, tout à fait à l'aise.
Ligne 2, figure 1 « Sole Mates » : coup de pied sauté l'un vers l'autre : {nom} à gauche, MAR-1 à droite, une jambe tendue à l'horizontale, les semelles collées l'une contre l'autre au milieu. L'autre jambe est repliée, poings de karaté, bouches qui crient.
Ligne 2, figure 2 « Double Cannonball » : côte à côte, roulés en boule, genoux serrés contre la poitrine avec un bras. De l'autre main, chacun se pince le nez comme avant de sauter dans l'eau, joues gonflées, yeux fermés.
Ligne 3, figure 1 « Crab Stack » : {nom} est en crabe, ventre vers le ciel, bras et jambes pliés vers le bas. MAR-1 est dans la même position, juste au-dessus, les pieds et les mains posés sur {nom}. Tous les deux regardent vers la droite, ravis.
Ligne 3, figure 2 « Nap Time » : allongés sur le dos dans le vide, l'un contre l'autre, jambes croisées. MAR-1 dort la tête posée sur le ventre de {nom}, {nom} ronfle bouche grande ouverte, un bras qui pend.`),
};
