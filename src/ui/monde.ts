/* Onglet « Monde » de l'atelier : ce qui entoure les multimon dans les jeux (dresseur, gardiens de zone,
   badges, œuf, coffre), dans monde-multimon/. */
import { buildElementPrompt, variantFileName, type MondeElement } from '../catalog/monde';
import { CollectionTab } from './collection-tab';

export const MONDE = new CollectionTab<MondeElement>({
  key: 'md',
  screen: 'monde',
  dir: 'monde-multimon/',
  title: 'MONDE DES MULTIMON',
  color: '#b967ff',
  help: `<p>Le dresseur, les gardiens de zone, les badges, l'œuf et le coffre de l'Aventure. La 1re variante
        de chaque élément a le prompt complet ; pour les suivantes, <b>joins l'image de la 1re</b>.</p>
        <p>Importe chaque image dans son emplacement (fond transparent gardé, fond magenta retiré), puis <b>Exporter</b> : le
        .zip se dépose dans <code>monde-multimon/</code> de la banque.</p>`,
  prompt: buildElementPrompt,
  fileName: variantFileName,
});
