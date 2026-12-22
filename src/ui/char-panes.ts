/* Fiche d'un héros en volets, SPRITES, ANIMATIONS, QUARTIER (bâtiments, recrue) et ATTAQUES, avec le
   bandeau « Prompt copié » : au retour de l'appli d'IA, il importe l'image de la dernière pose ou planche
   copiée sans avoir à la chercher. Le volet choisi est gardé d'une visite à l'autre. */
import { importedSheets } from '../assets/sheet-store';
import { hasSprite, importSpriteFile, localEntry, spriteCount } from '../assets/sprite-store';
import { escapeHtml } from '../core/text';
import { sheetById } from '../catalog/anim-sheets';
import { promptToCopy } from './anim-prompt';
import { buildPrompt, spritePosesFor } from '../catalog/prompts';
import { SPRITE_BY_KEY, isSpriteKey } from '../catalog/sprite-poses';
import type { Character } from '../catalog/types';
import { redoCountWith } from '../assets/redo-list';
import { animCounts, hideAnimations, importAnimFile, preloadAnimations, showAnimations } from './animations';
import type { QuartierElement } from '../catalog/quartiers';
import { wantsElement } from '../catalog/game-needs';
import { chosenGame } from './heroes-home';
import { $, copyText, on, pastedImage, toast } from './dom';
import { HERO_ATTAQUES, HERO_QUARTIER, isHeroElement } from './quartiers';
import { forgetCopied, lastCopied, rememberCopied, type CopiedPrompt } from './resume';

type Pane = 'sprites' | 'anims' | 'quartier' | 'attaques';
const PANES: readonly Pane[] = ['sprites', 'anims', 'quartier', 'attaques'];
const PANE_KEY = 'sb-pane';

export const PANES_HTML = `
  <div class="chSticky">
    <div class="paneTabs" role="tablist">
      <button class="nav sm" data-pane="sprites" role="tab">SPRITES <small id="paneSpCount"></small></button>
      <button class="nav sm alt" data-pane="anims" role="tab">ANIMATIONS <small id="paneAnCount"></small></button>
      <button class="nav sm alt" data-pane="quartier" role="tab">QUARTIER <small id="paneQtCount"></small></button>
      <button class="nav sm alt" data-pane="attaques" role="tab">ATTAQUES <small id="paneAtCount"></small></button>
    </div>
    <div id="chResume" class="hidden"></div>
  </div>`;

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
  if (copied.kind === 'anim') return (importedSheets(c.id).get(copied.id)?.entry.updated ?? 0) > copied.at;
  return isSpriteKey(copied.id) && (localEntry(c.id, copied.id)?.at ?? 0) > copied.at;
}

function renderResume(c: Character): void {
  const copied = lastCopied(c.id);
  const box = $('#chResume');
  const show = !!copied && !answered(c, copied);
  box.classList.toggle('hidden', !show);
  if (!show) return;
  const kind = copied.kind === 'anim' ? 'Animation' : 'Sprite';
  box.innerHTML =
    `<span class="resumeText">Prompt copié · ${kind} : <b>${escapeHtml(copied.label)}</b></span>` +
    `<label class="nav sm">IMPORTER<input type="file" accept="image/*" id="resumeFile" hidden /></label>` +
    `<button class="nav sm" data-resume="paste">COLLER</button>` +
    `<button class="nav sm alt" data-resume="copy">RECOPIER</button>` +
    `<button class="nav sm alt" data-resume="close" aria-label="Fermer">✕</button>`;
}

/** Met à jour les comptes des onglets et le bandeau (sans redessiner les volets). */
export function updatePanes(c: Character): void {
  current = c;
  const poses = spritePosesFor(c);
  const sprites = spriteCount(c.id) ? poses.filter((p) => hasSprite(c.id, p.key)).length : 0;
  $('#paneSpCount').textContent = `${sprites}/${poses.length}`;
  const anims = animCounts(c);
  const { redo, check } = redoCountWith(c.id, importedSheets(c.id));
  const todo = [redo ? `${redo} à régénérer` : '', check ? `${check} à vérifier` : ''].filter(Boolean);
  $('#paneAnCount').textContent = anims ? [`${anims.done}/${anims.total}`, ...todo].join(' · ') : '';
  if (!anims) void preloadAnimations(c).then(() => current === c && updatePanes(c));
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
  $('#paneQtCount').textContent = q.total ? `${q.ready}/${q.total}` : '';
  $('#paneAtCount').textContent = a.total ? `${a.ready}/${a.total}` : '';
}

/** Montre le volet choisi pour ce personnage (appelé à chaque rafraîchissement de la fiche). */
export function showPane(c: Character): void {
  updatePanes(c);
  for (const tab of document.querySelectorAll<HTMLElement>('.paneTabs [data-pane]')) {
    tab.classList.toggle('alt', tab.dataset.pane !== pane);
    tab.setAttribute('aria-selected', String(tab.dataset.pane === pane));
  }
  $('#paneSprites').classList.toggle('hidden', pane !== 'sprites');
  $('#paneAnims').classList.toggle('hidden', pane !== 'anims');
  $('#hqPane').classList.toggle('hidden', pane !== 'quartier');
  $('#haPane').classList.toggle('hidden', pane !== 'attaques');
  if (pane === 'anims') void showAnimations(c);
  else hideAnimations();
  if (pane === 'quartier') void HERO_QUARTIER.show(quartierOf(c));
  if (pane === 'attaques') void HERO_ATTAQUES.show(attaquesOf(c));
}

function setPane(next: Pane): void {
  pane = next;
  try {
    localStorage.setItem(PANE_KEY, pane);
  } catch {
    // stockage indisponible : le volet vaut pour cette visite
  }
  if (current) showPane(current);
  // un autre volet commence en haut, sous les onglets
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
    await importAnimFile(c, copied.id, file);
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
  for (const tab of document.querySelectorAll<HTMLElement>('.paneTabs [data-pane]'))
    tab.addEventListener('click', () => setPane(tab.dataset.pane as Pane));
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
