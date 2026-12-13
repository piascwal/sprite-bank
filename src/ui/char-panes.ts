/* Fiche d'un personnage en deux volets, SPRITES et ANIMATIONS, sous un même choix de personnage, avec le
   bandeau « Prompt copié » : au retour de l'appli d'IA, il importe l'image de la dernière pose ou planche
   copiée sans avoir à la chercher. Le volet choisi est gardé d'une visite à l'autre. */
import { importedSheets } from '../assets/sheet-store';
import { hasSprite, importSpriteFile, localEntry, spriteCount } from '../assets/sprite-store';
import { escapeHtml } from '../core/text';
import { buildSheetPrompt, sheetById } from '../catalog/anim-sheets';
import { buildPrompt, spritePosesFor } from '../catalog/prompts';
import { SPRITE_BY_KEY, isSpriteKey } from '../catalog/sprite-poses';
import type { Character } from '../catalog/types';
import { animCounts, hideAnimations, importAnimFile, preloadAnimations, showAnimations } from './animations';
import { $, copyText, on, toast } from './dom';
import { forgetCopied, lastCopied, rememberCopied, type CopiedPrompt } from './resume';

type Pane = 'sprites' | 'anims';
const PANE_KEY = 'sb-pane';

export const PANES_HTML = `
  <div class="chSticky">
    <div class="paneTabs" role="tablist">
      <button class="nav sm" data-pane="sprites" role="tab">SPRITES <small id="paneSpCount"></small></button>
      <button class="nav sm alt" data-pane="anims" role="tab">ANIMATIONS <small id="paneAnCount"></small></button>
    </div>
    <div id="chResume" class="hidden"></div>
  </div>`;

let pane: Pane = readPane();
let current: Character | null = null;
let refreshAll: () => void = () => {};

function readPane(): Pane {
  try {
    return localStorage.getItem(PANE_KEY) === 'anims' ? 'anims' : 'sprites';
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
  $('#paneAnCount').textContent = anims ? `${anims.done}/${anims.total}` : '';
  if (!anims) void preloadAnimations(c).then(() => current === c && updatePanes(c));
  renderResume(c);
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
  if (pane === 'anims') void showAnimations(c);
  else hideAnimations();
}

function setPane(next: Pane): void {
  pane = next;
  try {
    localStorage.setItem(PANE_KEY, pane);
  } catch {
    // stockage indisponible : le volet vaut pour cette visite
  }
  if (current) showPane(current);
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
      toast('Image importée, fond magenta retiré');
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
  const text = sheet ? buildSheetPrompt(c, sheet) : pose ? buildPrompt(c, pose) : '';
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
