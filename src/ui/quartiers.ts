/* Onglet « Quartiers » de l'atelier : les bâtiments du quartier de chaque personnage et les éléments
   communs des cartes isométriques (tours d'avenue, terrain, camps, coffres, effets), dans quartiers/. */
import {
  buildQuartierPrompt,
  buildQuartierSheetPrompt,
  quartierCell,
  quartierFileName,
  sheetLayout,
  type QuartierElement,
} from '../catalog/quartiers';
import { buildQuarterSheetPrompt, quarterLayout, quarterMembers } from '../catalog/quartier-planche';
import { CollectionTab } from './collection-tab';

const GROUPS: Record<string, string> = {
  tour: 'Tours d’avenue',
  neutre: 'Camps, coffres et objectifs',
  terrain: 'Terrain',
  effet: 'Effets',
};

export const QUARTIERS = new CollectionTab<QuartierElement>({
  key: 'qt',
  screen: 'quartiers',
  dir: 'quartiers/',
  title: 'QUARTIERS ISOMÉTRIQUES',
  color: '#2bd4a4',
  help: `<p>Chaque personnage a son quartier : ses bâtiments ont la même fonction partout, mais un look à
        lui. Le plus économe : <b>une planche par élément</b>, avec toutes ses évolutions (âges, niveaux,
        états) sur une seule image. Copie le prompt de la planche, puis importe l'image : l'atelier la
        découpe et range chaque case dans son emplacement.</p>
        <p>Encore plus économe : <b>la planche du quartier</b>, en tête de chaque quartier, met tous ses
        bâtiments et tous leurs niveaux sur une seule image (une ligne par bâtiment). Les images sont plus
        petites : refais à part celles qui manquent de détails.</p>
        <p>Pour refaire une seule version, chaque emplacement garde son propre prompt (joins alors l'image
        de la 1re pour garder le même bâtiment, le même angle et la même échelle).</p>
        <p>Les images importées (fond transparent gardé, fond magenta retiré) restent sur cet appareil.
        <b>Exporter</b> sur un élément, ou <b>Export groupé</b> en haut pour tout ce qui n'a pas encore été
        exporté, tous quartiers confondus : le .zip se dépose dans <code>quartiers/</code> de la banque.</p>`,
  prompt: buildQuartierPrompt,
  fileName: quartierFileName,
  sheet: { prompt: buildQuartierSheetPrompt, layout: sheetLayout, cell: quartierCell },
  groupSheet: { members: quarterMembers, prompt: buildQuarterSheetPrompt, layout: quarterLayout },
  group: (e) => (e.hero ? `Quartier de ${e.hero.toUpperCase()}` : (GROUPS[e.category] ?? 'Commun')),
});
