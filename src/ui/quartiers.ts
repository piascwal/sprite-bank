/* Onglet « Quartiers » de l'atelier : les bâtiments du quartier de chaque personnage et les éléments
   communs des cartes isométriques (tours d'avenue, terrain, camps, coffres, effets), dans quartiers/. */
import { buildQuartierPrompt, quartierFileName, type QuartierElement } from '../catalog/quartiers';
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
        lui. La 1re variante de chaque élément a le prompt complet ; pour les suivantes, <b>joins l'image
        de la 1re</b> pour garder le même bâtiment, le même angle et la même échelle.</p>
        <p>Importe chaque image dans son emplacement (le fond magenta est retiré), puis <b>Exporter</b> : le
        .zip se dépose dans <code>quartiers/</code> de la banque.</p>`,
  prompt: buildQuartierPrompt,
  fileName: quartierFileName,
  group: (e) => (e.hero ? `Quartier de ${e.hero.toUpperCase()}` : (GROUPS[e.category] ?? 'Commun')),
});
