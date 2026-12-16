/* Quartiers isométriques (quartiers/) : l'univers « Communs » montre les éléments communs des cartes (tours
   d'avenue, terrain, camps, coffres, effets, éléments par défaut) ; le quartier et les attaques de chaque
   héros se voient dans sa fiche (volets QUARTIER et ATTAQUES). */
import {
  buildQuartierPrompt,
  buildQuartierSheetPrompt,
  quartierCell,
  quartierFileName,
  sheetLayout,
  type QuartierElement,
} from '../catalog/quartiers';
import {
  buildGroupSheetPrompt,
  groupLayout,
  groupSheetLabel,
  groupSheets,
} from '../catalog/categorie-planche';
import { estParDefaut } from '../catalog/quartier-planche';
import { CollectionTab } from './collection-tab';

const GROUPS: Record<string, string> = {
  tour: 'Tours d’avenue',
  neutre: 'Camps, coffres et objectifs',
  terrain: 'Terrain',
  decor: 'Décor',
  effet: 'Effets',
  objet: 'Objets',
  attaque: 'Attaques et capacités des héros',
};

/** Élément propre à un héros (son quartier, ses attaques), plutôt que commun à toutes les cartes. */
export const isHeroElement = (e: Pick<QuartierElement, 'id' | 'hero'>): boolean =>
  !!e.hero && !estParDefaut(e);

const CONFIG = {
  screen: 'quartiers',
  dir: 'quartiers/',
  color: '#2bd4a4',
  help: `<p>Chaque personnage a son quartier : ses bâtiments ont la même fonction partout, mais un look à
        lui. Le plus économe : <b>une planche par élément</b>, avec toutes ses évolutions (âges, niveaux,
        états) sur une seule image. Copie le prompt de la planche, puis importe l'image : l'atelier la
        découpe et range chaque case dans son emplacement.</p>
        <p>Encore plus économe : <b>la planche du quartier</b>, en tête de chaque quartier, met tous ses
        bâtiments et tous leurs niveaux sur une seule image (une ligne par bâtiment). Les images sont plus
        petites : refais à part celles qui manquent de détails.</p>
        <p>Pareil pour les catégories communes (terrain, décor, effets, tours, camps) : <b>la planche de la
        catégorie</b> met tous ses éléments sur une image (sur plusieurs images si elle est longue).</p>
        <p>Pour refaire une seule version, chaque emplacement garde son propre prompt (joins alors l'image
        de la 1re pour garder le même bâtiment, le même angle et la même échelle).</p>
        <p>Les images importées (PNG à fond transparent) restent sur cet appareil.
        <b>Exporter</b> sur un élément, ou <b>Export groupé</b> en haut pour tout ce qui n'a pas encore été
        exporté, tous quartiers confondus : le .zip se dépose dans <code>quartiers/</code> de la banque.</p>`,
  title: 'QUARTIERS ISOMÉTRIQUES',
  prompt: buildQuartierPrompt,
  fileName: quartierFileName,
  sheet: { prompt: buildQuartierSheetPrompt, layout: sheetLayout, cell: quartierCell },
  groupSheet: {
    sheets: groupSheets,
    label: groupSheetLabel,
    prompt: buildGroupSheetPrompt,
    layout: groupLayout,
  },
  group: (e: QuartierElement) =>
    estParDefaut(e)
      ? 'Par défaut (tous les héros)'
      : e.hero && e.category !== 'attaque'
        ? `Quartier de ${e.hero.toUpperCase()}`
        : (GROUPS[e.category] ?? 'Commun'),
  // les attaques d'un héros se voient aussi dans son quartier
  alsoIn: (e: QuartierElement) =>
    e.hero && e.category === 'attaque' ? [`Quartier de ${e.hero.toUpperCase()}`] : [],
};

/** Univers « Communs » : tout ce qui n'appartient pas à un héros. */
export const QUARTIERS = new CollectionTab<QuartierElement>({
  ...CONFIG,
  key: 'qt',
  title: 'ÉLÉMENTS COMMUNS',
  filter: (e) => !isHeroElement(e),
});

/** Volet QUARTIER de la fiche d'un héros : ses bâtiments et sa recrue. */
export const HERO_QUARTIER = new CollectionTab<QuartierElement>({
  ...CONFIG,
  key: 'hq',
  title: '',
  embedded: true,
  filter: () => false,
  alsoIn: () => [],
});

/** Volet ATTAQUES de la fiche d'un héros. */
export const HERO_ATTAQUES = new CollectionTab<QuartierElement>({
  ...CONFIG,
  key: 'ha',
  title: '',
  embedded: true,
  filter: () => false,
  alsoIn: () => [],
});
