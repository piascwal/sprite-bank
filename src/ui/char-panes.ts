/* Barre de la fiche d'un héros : d'abord l'usage, VOIR ou À CRÉER, puis le jeu, puis le type d'image (poses,
   animations, quartier, attaques) avec son compte. Et le bandeau « Prompt copié » : au retour de l'appli
   d'IA, il importe l'image de la dernière pose ou planche copiée sans avoir à la chercher. */
import { importedSheets } from '../assets/sheet-store';
import { hasSprite, importSpriteFile, localEntry } from '../assets/sprite-store';
import { escapeHtml } from '../core/text';
import { sheetById } from '../catalog/anim-sheets';
import { BASKET_ID, basketIds, copyBasketPrompt } from './anim-basket';
import { promptToCopy } from './anim-prompt';
import { buildPrompt } from '../catalog/prompts';
import { SPRITE_BY_KEY, isSpriteKey } from '../catalog/sprite-poses';
import type { Character } from '../catalog/types';
import {
  animCounts,
  hideAnimations,
  importAnimFile,
  importBasketFile,
  preloadAnimations,
  showAnimations,
} from './animations';
import type { QuartierElement } from '../catalog/quartiers';
import { heroGames, wantsElement } from '../catalog/game-needs';
import { chooseGame, chosenGame } from './heroes-home';
import { creating, heroMode, setHeroMode, type HeroMode } from './hero-mode';
import { shareGarde } from './hero-settings';
import { icon } from './icons';
import { drawPoseThumbnail } from './pose-modal';
import { missingPoses, readyPoses } from './poses-pane';
import { isLoaded } from '../assets/repo-characters';
import { $, $$, copyText, on, pastedImage, toast } from './dom';
import { HERO_ATTAQUES, HERO_QUARTIER, isHeroElement } from './quartiers';
import { forgetCopied, lastCopied, rememberCopied, type CopiedPrompt } from './resume';

type Pane = 'sprites' | 'anims' | 'quartier' | 'attaques';
const PANES: readonly Pane[] = ['sprites', 'anims', 'quartier', 'attaques'];
const PANE_KEY = 'sb-pane';

const PANE_LABELS: Record<Pane, string> = {
  sprites: 'Poses',
  anims: 'Animations',
  quartier: 'Quartier',
  attaques: 'Attaques',
};

export const PANES_HTML = `
  <div class="chSticky">
    <div class="seg" id="chMode" role="group" aria-label="Voir ou créer">
      <button data-mode="voir">Voir</button>
      <button data-mode="creer">À créer <small id="todoCount"></small></button>
    </div>
    <div class="paneTabs" role="tablist">
      ${PANES.map((p) => `<button data-pane="${p}" role="tab">${PANE_LABELS[p]}<small id="count-${p}"></small></button>`).join('')}
    </div>
    <div id="chResume" class="hidden"></div>
  </div>
  <label class="gameLine">Pour <select id="chGame"></select></label>
  <div id="makeHint" class="hidden"><canvas width="96" height="96"></canvas>
    <p>Colle chaque prompt dans ton IA d'images <b>avec cette image de garde</b>, puis importe le résultat.</p>
    <button class="nav sm alt" id="chGarde">Partager</button></div>`;

let pane: Pane = readPane();
let current: Character | null = null;
let refreshAll: () => void = () => {};

function readPane(): Pane {
  try {
    const saved = localStorage.getItem(PANE_KEY) as Pane;
    return PANES.includes(saved) ? saved : 'sprites';
  } catch {
    return 'sprites';
  }
}

/** La copie a déjà reçu son image (importée après la copie) : plus besoin du bandeau. */
function answered(c: Character, copied: CopiedPrompt): boolean {
  // le panier se vide quand sa planche combinée est importée
  if (copied.id === BASKET_ID) return !basketIds(c).length;
  if (copied.kind === 'anim') return (importedSheets(c.id).get(copied.id)?.entry.updated ?? 0) > copied.at;
  return isSpriteKey(copied.id) && (localEntry(c.id, copied.id)?.at ?? 0) > copied.at;
}

function renderResume(c: Character): void {
  const copied = lastCopied(c.id);
  const box = $('#chResume');
  const show = !!copied && !answered(c, copied);
  box.classList.toggle('hidden', !show);
  if (!show) return;
  const kind = copied.kind === 'anim' ? 'Animation' : 'Pose';
  box.innerHTML =
    `<span class="resumeText">Prompt copié · ${kind} : <b>${escapeHtml(copied.label)}</b></span>` +
    `<label class="nav sm">Importer<input type="file" accept="image/*" id="resumeFile" hidden /></label>` +
    `<button class="nav sm alt" data-resume="paste">Coller</button>` +
    `<button class="nav sm alt" data-resume="copy">Recopier</button>` +
    `<button class="iconBtn" data-resume="close" aria-label="Fermer">${icon('close')}</button>`;
}

/** Combien d'images un type d'image a déjà, et combien il en manque au jeu choisi (null : pas encore lu). */
type Counts = { ready: number; todo: number } | null;

const counts = new Map<Pane, Counts>();

/** Écrit les comptes de l'usage affiché, et le total à créer. */
function writeCounts(): void {
  for (const p of PANES) {
    const n = counts.get(p);
    $(`#count-${p}`).textContent = n ? String(creating() ? n.todo : n.ready) : '';
  }
  const all = PANES.map((p) => counts.get(p));
  $('#todoCount').textContent = all.every(Boolean) ? String(all.reduce((n, c) => n + c!.todo, 0)) : '';
}

/** Met à jour les comptes et le bandeau (sans redessiner les volets). */
export function updatePanes(c: Character): void {
  if (current !== c) counts.clear();
  current = c;
  const { poses, kept } = readyPoses(c);
  // les images ne sont pas encore chargées : on attend plutôt que d'annoncer zéro
  counts.set(
    'sprites',
    isLoaded(c.id, 'all') ? { ready: poses.length + kept.length, todo: missingPoses(c).length } : null,
  );
  counts.set('anims', animCounts(c));
  if (!animCounts(c)) void preloadAnimations(c).then(() => current === c && updatePanes(c));
  writeCounts();
  renderResume(c);
  void countElements(c);
}

/** Les éléments du quartier d'un héros, et ses attaques. */
const forGame = (e: QuartierElement) => {
  const game = chosenGame();
  return !game || wantsElement(e, game);
};
const quartierOf = (c: Character) => (e: QuartierElement) =>
  e.hero === c.id && isHeroElement(e) && e.category !== 'attaque' && forGame(e);
const attaquesOf = (c: Character) => (e: QuartierElement) =>
  e.hero === c.id && isHeroElement(e) && e.category === 'attaque' && forGame(e);

async function countElements(c: Character): Promise<void> {
  const [q, a] = await Promise.all([HERO_QUARTIER.stats(quartierOf(c)), HERO_QUARTIER.stats(attaquesOf(c))]);
  if (current !== c) return;
  counts.set('quartier', { ready: q.ready, todo: q.total - q.ready });
  counts.set('attaques', { ready: a.ready, todo: a.total - a.ready });
  writeCounts();
}

/** Le jeu choisi, et le rappel de l'image de garde à joindre aux prompts. */
function renderContext(c: Character): void {
  $('#chGame').innerHTML =
    '<option value="">tous les jeux</option>' +
    heroGames()
      .map((g) => `<option value="${g.game}">${escapeHtml(g.label)}</option>`)
      .join('');
  $<HTMLSelectElement>('#chGame').value = chosenGame()?.game ?? '';
  const garde = hasSprite(c.id, 'idle');
  $('#makeHint').classList.toggle(
    'hidden',
    !creating() || !garde || pane === 'quartier' || pane === 'attaques',
  );
  if (garde)
    drawPoseThumbnail($<HTMLCanvasElement>('#makeHint canvas').getContext('2d')!, 96, c, SPRITE_BY_KEY.idle);
}

/** Montre le volet choisi pour ce personnage (appelé à chaque rafraîchissement de la fiche). */
export function showPane(c: Character): void {
  updatePanes(c);
  for (const tab of $$('.paneTabs [data-pane]'))
    tab.setAttribute('aria-selected', String(tab.dataset.pane === pane));
  for (const b of $$('#chMode [data-mode]'))
    b.setAttribute('aria-pressed', String(b.dataset.mode === heroMode()));
  renderContext(c);
  $('#paneSprites').classList.toggle('hidden', pane !== 'sprites');
  $('#paneAnims').classList.toggle('hidden', pane !== 'anims');
  $('#hqPane').classList.toggle('hidden', pane !== 'quartier');
  $('#haPane').classList.toggle('hidden', pane !== 'attaques');
  if (pane === 'anims') void showAnimations(c);
  else hideAnimations();
  if (pane === 'quartier') void HERO_QUARTIER.show(quartierOf(c), heroMode());
  if (pane === 'attaques') void HERO_ATTAQUES.show(attaquesOf(c), heroMode());
}

function setPane(next: Pane): void {
  pane = next;
  try {
    localStorage.setItem(PANE_KEY, pane);
  } catch {
    // stockage indisponible : le volet vaut pour cette visite
  }
  if (current) showPane(current);
  toTop();
}

/** Un autre volet, usage ou jeu commence en haut, sous la barre. */
function toTop(): void {
  const scroller = document.querySelector<HTMLElement>('#s-chars .scroll');
  const tabs = document.querySelector<HTMLElement>('.chSticky');
  if (scroller && tabs && scroller.scrollTop > tabs.offsetTop) scroller.scrollTop = tabs.offsetTop;
}

async function importResumed(file: File): Promise<void> {
  const c = current;
  const copied = c && lastCopied(c.id);
  if (!c || !copied) return;
  if (copied.kind === 'anim') {
    setPane('anims');
    if (copied.id === BASKET_ID) await importBasketFile(c, file);
    else await importAnimFile(c, copied.id, file);
  } else if (isSpriteKey(copied.id)) {
    try {
      await importSpriteFile(c.id, copied.id, file);
      toast('Image importée, fond retiré');
    } catch {
      toast('Impossible de lire cette image');
    }
    refreshAll();
  }
  updatePanes(c);
}

function recopy(): void {
  const c = current;
  const copied = c && lastCopied(c.id);
  if (!c || !copied) return;
  if (copied.id === BASKET_ID) return copyBasketPrompt(c);
  const sheet = copied.kind === 'anim' ? sheetById(c, copied.id) : undefined;
  // une pose de décor a un prompt à part : il se recopie depuis sa fenêtre
  const pose = isSpriteKey(copied.id) && !SPRITE_BY_KEY[copied.id].stage ? copied.id : undefined;
  const text = sheet ? promptToCopy(c, sheet) : pose ? buildPrompt(c, pose) : '';
  if (!text) return toast('Ouvre la pose pour recopier son prompt');
  rememberCopied(c.id, copied);
  void copyText(text, 'Prompt recopié');
}

/** @param refresh redessine toute la fiche (après un import de sprite) */
export function initPanes(refresh: () => void): void {
  refreshAll = refresh;
  for (const tab of $$('.paneTabs [data-pane]'))
    tab.addEventListener('click', () => setPane(tab.dataset.pane as Pane));
  on('#chMode', (event) => {
    const mode = (event.target as HTMLElement).closest<HTMLElement>('[data-mode]')?.dataset.mode;
    if (!mode) return;
    setHeroMode(mode as HeroMode);
    refreshAll();
    toTop();
  });
  on(
    '#chGame',
    (event) => {
      chooseGame((event.target as HTMLSelectElement).value);
      refreshAll();
    },
    'change',
  );
  on('#chGarde', () => current && shareGarde(current));
  on('#chResume', (event) => {
    const act = (event.target as HTMLElement).closest<HTMLElement>('[data-resume]')?.dataset.resume;
    if (act === 'copy') recopy();
    if (act === 'paste')
      void pastedImage().then((file) =>
        file
          ? importResumed(file)
          : toast('Aucune image à coller : copie d’abord l’image dans l’appli d’IA', 4000),
      );
    if (act === 'close' && current) {
      forgetCopied(current.id);
      renderResume(current);
    }
  });
  $('#chResume').addEventListener('change', (event) => {
    const field = event.target as HTMLInputElement;
    const file = field.files?.[0];
    field.value = '';
    if (file) void importResumed(file);
  });
}
