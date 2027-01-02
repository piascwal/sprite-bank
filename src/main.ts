/* Atelier de la banque de sprites : voir les personnages et leurs images, copier les prompts, importer,
   régler et exporter. Les images importées restent sur l'appareil jusqu'à l'export (voir README). */
import './styles/tokens.css';
import './styles/base.css';
import './styles/shell.css';
import './styles/cards.css';
import './styles/hero.css';
import './styles/sheets.css';
import { applyOverrides, loadCustomCharacters } from './assets/character-files';
import { loadRepoCharacters } from './assets/repo-characters';
import { loadLocalSprites } from './assets/sprite-store';
import { addCharacter, roster } from './catalog/roster';
import { STYLE_IDS } from './catalog/needs';
import { CHARACTERS_HTML, initCharacters, openCharacters, openHero } from './ui/characters';
import { closePoseModal, isPoseModalOpen, tickPoseModal } from './ui/pose-modal';
import { AUTRES_HTML, initAutresHeros, openAutresHeros } from './ui/autres-heros';
import { NPCS_HTML, initNpcs, openNpcs } from './ui/npcs';
import { PROPS_HTML, initProps, openProps } from './ui/props';
import { MULTIMONS_EXPORT, MULTIMONS_HTML, initMultimons, openMultimons } from './ui/multimons';
import { registerExportSource } from './assets/export-sources';
import { registerCharacterExports } from './ui/export-characters';
import { registerTenueExports } from './ui/export-tenues';
import { GLOBAL_EXPORT_BUTTON, GLOBAL_EXPORT_HTML, initGlobalExport } from './ui/global-export';
import { MONDE } from './ui/monde';
import { HERO_ATTAQUES, HERO_QUARTIER, QUARTIERS } from './ui/quartiers';
import { closeSheet } from './ui/bottom-sheet';
import { icon, type IconName } from './ui/icons';
import { initRouter, navigate, onBack } from './ui/router';
import { $, on } from './ui/dom';
import { escapeHtml } from './core/text';

/**
 * Univers de l'atelier : les héros (sprites, animations, quartier et attaques de chacun ; et les « autres héros »,
 * gardés à part), Multix (multimon et
 * leur monde), DKK (décor, ennemis et PNJ), et les éléments communs des cartes isométriques. Un univers à
 * plusieurs écrans les propose dans une seconde barre.
 */
const UNIVERSES: { id: IconName; label: string; screens: [string, string][] }[] = [
  {
    id: 'heros',
    label: 'Héros',
    screens: [
      ['chars', 'Héros'],
      ['autres', 'Autres héros'],
    ],
  },
  {
    id: 'multix',
    label: 'Multix',
    screens: [
      ['multimons', 'Multimon'],
      ['monde', 'Monde'],
    ],
  },
  {
    id: 'dkk',
    label: 'DKK',
    screens: [
      ['props', 'Décor'],
      ['npcs', 'Ennemis et PNJ'],
    ],
  },
  { id: 'communs', label: 'Communs', screens: [['quartiers', '']] },
];
const SCREENS = UNIVERSES.flatMap((u) => u.screens.map(([id]) => id));

const TOP_HTML = `
  <header id="topbar"><b class="brand">Sprite Bank</b>${GLOBAL_EXPORT_BUTTON}</header>
  <nav id="subtabs" class="seg hidden" aria-label="Écrans"></nav>`;

/** Barre des univers : en bas, à portée de pouce (en haut sur grand écran). */
const TABS_HTML = `
  <nav id="tabs" aria-label="Univers">
    ${UNIVERSES.map((u) => `<button data-universe="${u.id}">${icon(u.id)}<span>${u.label}</span></button>`).join('')}
  </nav>`;

const OPEN: Record<string, () => unknown> = {
  chars: () => openCharacters(),
  autres: openAutresHeros,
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
    b.setAttribute('aria-pressed', String(b.dataset.screen === name));
  void OPEN[name]?.();
}

function showUniverse(id: string): void {
  const universe = UNIVERSES.find((u) => u.id === id) ?? UNIVERSES[0]!;
  for (const b of document.querySelectorAll<HTMLButtonElement>('#tabs [data-universe]'))
    b.setAttribute('aria-current', String(b.dataset.universe === universe.id));
  const sub = $('#subtabs');
  const several = universe.screens.length > 1;
  sub.classList.toggle('hidden', !several);
  sub.innerHTML = several
    ? universe.screens
        .map(([s, label]) => `<button data-screen="${s}">${escapeHtml(label)}</button>`)
        .join('')
    : '';
  showScreen(universe.screens[0]![0]);
}

/** Affiche l'écran d'une adresse : un univers, ou la fiche d'un héros (heros/<id>). */
function showRoute(route: string): void {
  const [universe = '', hero] = route.split('/');
  closePoseModal();
  showUniverse(universe || 'heros');
  if (hero) openHero(decodeURIComponent(hero));
}

function initTabs(): void {
  on('#tabs', (event) => {
    const id = (event.target as HTMLElement).closest<HTMLElement>('[data-universe]')?.dataset.universe;
    if (!id) return;
    // retoucher l'univers déjà ouvert ramène à son accueil
    navigate(id);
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
    '<button class="nav sm">Recharger</button>';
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
    TOP_HTML +
    CHARACTERS_HTML +
    AUTRES_HTML +
    PROPS_HTML +
    NPCS_HTML +
    MULTIMONS_HTML +
    MONDE.html +
    QUARTIERS.html +
    TABS_HTML +
    GLOBAL_EXPORT_HTML;
  initTabs();
  initAutresHeros();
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
  initCharacters();
  onBack(() => isPoseModalOpen() && (closePoseModal(), true));
  onBack(closeSheet);
  initRouter(showRoute);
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
