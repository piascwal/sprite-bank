/* Atelier de la banque de sprites : voir les personnages et leurs images, copier les prompts, importer,
   régler et exporter. Les images importées restent sur l'appareil jusqu'à l'export (voir README). */
import './style.css';
import { applyOverrides, loadCustomCharacters } from './assets/character-files';
import { loadRepoCharacters } from './assets/repo-characters';
import { loadLocalSprites } from './assets/sprite-store';
import { addCharacter, roster } from './catalog/roster';
import { STYLE_IDS } from './catalog/needs';
import { CHARACTERS_HTML, initCharacters, openCharacters } from './ui/characters';
import { tickPoseModal } from './ui/pose-modal';
import { NPCS_HTML, initNpcs, openNpcs } from './ui/npcs';
import { PROPS_HTML, initProps, openProps } from './ui/props';
import { MULTIMONS_EXPORT, MULTIMONS_HTML, initMultimons, openMultimons } from './ui/multimons';
import { registerExportSource } from './assets/export-sources';
import { registerCharacterExports } from './ui/export-characters';
import { GLOBAL_EXPORT_BUTTON, GLOBAL_EXPORT_HTML, initGlobalExport } from './ui/global-export';
import './ui/multimons.css';
import './ui/char-panes.css';
import { MONDE } from './ui/monde';
import { QUARTIERS } from './ui/quartiers';
import { $ } from './ui/dom';

/** Onglets de l'atelier : les personnages (sprites et planches d'animation), les objets de décor, les ennemis et PNJ, les multimon et leur monde, les quartiers isométriques. */
const TABS_HTML = `
  <nav id="tabs">
    ${GLOBAL_EXPORT_BUTTON}
    <button class="nav sm on" data-tab="chars">PERSONNAGES</button>
    <button class="nav sm alt" data-tab="props">DÉCOR</button>
    <button class="nav sm alt" data-tab="npcs">ENNEMIS &amp; PNJ</button>
    <button class="nav sm alt" data-tab="multimons">MULTIMON</button>
    <button class="nav sm alt" data-tab="monde">MONDE</button>
    <button class="nav sm alt" data-tab="quartiers">QUARTIERS</button>
  </nav>`;

function initTabs(): void {
  for (const tab of document.querySelectorAll<HTMLButtonElement>('#tabs [data-tab]')) {
    tab.addEventListener('click', () => {
      const name = tab.dataset.tab!;
      for (const other of document.querySelectorAll<HTMLButtonElement>('#tabs [data-tab]')) {
        other.classList.toggle('on', other === tab);
        other.classList.toggle('alt', other !== tab);
      }
      $('#s-chars').classList.toggle('on', name === 'chars');
      $('#s-props').classList.toggle('on', name === 'props');
      $('#s-npcs').classList.toggle('on', name === 'npcs');
      $('#s-multimons').classList.toggle('on', name === 'multimons');
      $('#s-monde').classList.toggle('on', name === 'monde');
      $('#s-quartiers').classList.toggle('on', name === 'quartiers');
      if (name === 'props') void openProps();
      if (name === 'npcs') void openNpcs();
      if (name === 'multimons') void openMultimons();
      if (name === 'monde') void MONDE.open();
      if (name === 'quartiers') void QUARTIERS.open();
    });
  }
}

async function boot(): Promise<void> {
  loadCustomCharacters();
  await loadLocalSprites(() => null).catch(() => {});
  await loadRepoCharacters().catch(() => {});
  applyOverrides();
  // banque injoignable (hors ligne) : un personnage vide pour que l'atelier reste utilisable
  if (!roster.length)
    addCharacter({ id: 'recrue', name: 'RECRUE', style: STYLE_IDS[0] ?? '', color: '#ff6a2b', custom: true });
  $('#ui').innerHTML =
    TABS_HTML +
    CHARACTERS_HTML +
    PROPS_HTML +
    NPCS_HTML +
    MULTIMONS_HTML +
    MONDE.html +
    QUARTIERS.html +
    GLOBAL_EXPORT_HTML;
  $('#s-chars').classList.add('on');
  initTabs();
  initProps();
  initNpcs();
  initMultimons();
  MONDE.init();
  QUARTIERS.init();
  // export global : tout ce qui attend sur l'appareil, tous onglets confondus
  registerCharacterExports();
  registerExportSource(QUARTIERS.exportSource('Quartiers isométriques'));
  registerExportSource(MONDE.exportSource('Monde des multimon'));
  registerExportSource(MULTIMONS_EXPORT);
  // l'atelier n'a qu'un écran : le bouton Retour ne sert pas
  $('#chBack').classList.add('hidden');
  initCharacters(() => {});
  openCharacters();
  initGlobalExport();
  document.documentElement.dataset.started = '1';
  // l'aperçu de la pose ouverte suit les curseurs de réglage en direct
  const frame = () => {
    tickPoseModal();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

void boot();
