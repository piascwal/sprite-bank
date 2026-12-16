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
import { registerTenueExports } from './ui/export-tenues';
import { GLOBAL_EXPORT_BUTTON, GLOBAL_EXPORT_HTML, initGlobalExport } from './ui/global-export';
import './ui/multimons.css';
import './ui/char-panes.css';
import './ui/heroes.css';
import { MONDE } from './ui/monde';
import { HERO_ATTAQUES, HERO_QUARTIER, QUARTIERS } from './ui/quartiers';
import { closeSheet } from './ui/bottom-sheet';
import { $, on } from './ui/dom';
import { escapeHtml } from './core/text';

/**
 * Univers de l'atelier : les héros (sprites, animations, quartier et attaques de chacun), Multix (multimon et
 * leur monde), DKK (décor, ennemis et PNJ), et les éléments communs des cartes isométriques. Un univers à
 * plusieurs écrans les propose dans une seconde barre.
 */
const UNIVERSES: { id: string; label: string; screens: [string, string][] }[] = [
  { id: 'heros', label: 'HÉROS', screens: [['chars', '']] },
  {
    id: 'multix',
    label: 'MULTIX',
    screens: [
      ['multimons', 'MULTIMON'],
      ['monde', 'MONDE'],
    ],
  },
  {
    id: 'dkk',
    label: 'DKK',
    screens: [
      ['props', 'DÉCOR'],
      ['npcs', 'ENNEMIS & PNJ'],
    ],
  },
  { id: 'communs', label: 'COMMUNS', screens: [['quartiers', '']] },
];
const SCREENS = UNIVERSES.flatMap((u) => u.screens.map(([id]) => id));

const TABS_HTML = `
  <nav id="tabs">
    ${GLOBAL_EXPORT_BUTTON}
    ${UNIVERSES.map((u) => `<button class="nav sm alt" data-universe="${u.id}">${u.label}</button>`).join('')}
  </nav>
  <nav id="subtabs" class="hidden"></nav>`;

const OPEN: Record<string, () => unknown> = {
  chars: () => openCharacters(),
  props: openProps,
  npcs: openNpcs,
  multimons: openMultimons,
  monde: () => MONDE.open(),
  quartiers: () => QUARTIERS.open(),
};

function showScreen(name: string): void {
  closeSheet();
  for (const id of SCREENS) $(`#s-${id}`).classList.toggle('on', id === name);
  for (const b of document.querySelectorAll<HTMLButtonElement>('#subtabs [data-screen]'))
    b.classList.toggle('alt', b.dataset.screen !== name);
  void OPEN[name]?.();
}

function showUniverse(id: string): void {
  const universe = UNIVERSES.find((u) => u.id === id) ?? UNIVERSES[0]!;
  for (const b of document.querySelectorAll<HTMLButtonElement>('#tabs [data-universe]')) {
    b.classList.toggle('on', b.dataset.universe === universe.id);
    b.classList.toggle('alt', b.dataset.universe !== universe.id);
  }
  const sub = $('#subtabs');
  const several = universe.screens.length > 1;
  sub.classList.toggle('hidden', !several);
  document.body.classList.toggle('withSub', several);
  sub.innerHTML = several
    ? universe.screens
        .map(([s, label]) => `<button class="nav sm alt" data-screen="${s}">${escapeHtml(label)}</button>`)
        .join('')
    : '';
  showScreen(universe.screens[0]![0]);
}

function initTabs(): void {
  on('#tabs', (event) => {
    const id = (event.target as HTMLElement).closest<HTMLElement>('[data-universe]')?.dataset.universe;
    if (id) showUniverse(id);
  });
  on('#subtabs', (event) => {
    const name = (event.target as HTMLElement).closest<HTMLElement>('[data-screen]')?.dataset.screen;
    if (name) showScreen(name);
  });
}

function showOffline(): void {
  const bar = document.createElement('div');
  bar.id = 'offline';
  bar.innerHTML =
    'La banque ne répond pas (réseau ?) : les héros ne sont pas chargés. Tes imports restent sur cet appareil. ' +
    '<button class="nav sm">RECHARGER</button>';
  bar.querySelector('button')!.addEventListener('click', () => location.reload());
  document.body.appendChild(bar);
}

async function boot(): Promise<void> {
  loadCustomCharacters();
  await loadLocalSprites(() => null).catch(() => {});
  const heroes = await loadRepoCharacters().catch(() => 0);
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
  initTabs();
  initProps();
  initNpcs();
  initMultimons();
  MONDE.init();
  QUARTIERS.init();
  HERO_QUARTIER.init();
  HERO_ATTAQUES.init();
  // export global : tout ce qui attend sur l'appareil, tous onglets confondus
  registerCharacterExports();
  registerTenueExports();
  registerExportSource(QUARTIERS.exportSource('Quartiers isométriques'));
  registerExportSource(MONDE.exportSource('Monde des multimon'));
  registerExportSource(MULTIMONS_EXPORT);
  // l'atelier n'a qu'un écran : le bouton Retour ne sert pas
  $('#chBack').classList.add('hidden');
  initCharacters(() => {});
  showUniverse('heros');
  // banque injoignable : on le dit plutôt que de montrer un atelier vide (tes imports restent sur l'appareil)
  if (!heroes) showOffline();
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
