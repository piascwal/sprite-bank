/* « Départ » d'un héros, en haut de sa fiche : le parcours guidé pour un nouveau héros.
   1. L'image de garde 32 bits, d'après une photo et un héros existant comme modèle de style (le prompt de
      création, creation-prompt.ts), avec la tenue en option ;
   2. puis la posture de base de chaque autre look (8 bits, 16 bits, isométrique), d'après sa nouvelle
      image de garde et la même planche faite pour le héros modèle.
   Ouvert d'office tant que le héros n'a pas d'image de garde ; le bouton DÉPART le rouvre ensuite. */
import { importSpriteFile, spriteEntry } from '../assets/sprite-store';
import { escapeHtml } from '../core/text';
import { sheetById } from '../catalog/anim-sheets';
import { START_SHEETS, buildStartPrompt } from '../catalog/hero-start';
import { roster } from '../catalog/roster';
import type { Character } from '../catalog/types';
import { bankSheetUrl, hasSheet, importAnimFile, preloadAnimations } from './animations';
import { CREATION_HTML } from './creation-prompt';
import { $, copyImage, copyText, on, pastedImage, shareOrDownloadImage, toast } from './dom';
import { icon } from './icons';
import { rememberCopied } from './resume';

export const START_HTML = `<div id="heroStart" class="hidden">
    <div class="sheetHead"><h3>Départ du héros</h3><button class="iconBtn" data-start="close" aria-label="Fermer">${icon('close')}</button></div>
    <h4 id="stGardeT"></h4>
    ${CREATION_HTML}
    <div class="row"><label class="nav sm">Importer l'image de garde<input type="file" accept="image/*" data-start-file="garde" hidden /></label>
      <button class="nav sm" data-start="paste-garde">Coller</button></div>
    <h4>2. Les autres looks</h4>
    <p class="note">Joins l'image de garde du héros puis la planche du modèle (même modèle de style qu'au-dessus).</p>
    <div id="stLooks"></div>
  </div>`;

let char: Character | null = null;
let refresh: () => void = () => {};
/** Ouvert à la main (DÉPART) pour un héros qui a déjà son image de garde. */
const opened = new Set<string>();

const model = (): Character | undefined => roster.find((c) => c.id === $<HTMLSelectElement>('#crRef').value);
const clothes = () => $<HTMLTextAreaElement>('#crDesc').value;

/** Le héros modèle s'il a déjà cette planche, sinon le premier héros qui l'a. */
async function modelFor(c: Character, sheetId: string): Promise<{ hero: Character; url: string } | null> {
  const first = model();
  for (const hero of [first, ...roster].filter((h): h is Character => !!h && h.id !== c.id)) {
    const url = await bankSheetUrl(hero.id, sheetId);
    if (url) return { hero, url };
  }
  return null;
}

function lookRow(c: Character, id: string, label: string): string {
  const done = hasSheet(c.id, id);
  return `<div class="anItem ${done ? 'ok' : 'miss'}" data-start-sheet="${id}"><div class="anName"><b>${escapeHtml(label)}</b>${done ? '<span class="tag ok">Fait</span>' : ''}</div>
    <div class="row"><button class="nav sm alt" data-start="model">Modèle</button><button class="nav sm${done ? ' alt' : ''}" data-start="copy">Prompt</button>
    <label class="nav sm alt">Importer<input type="file" accept="image/*" data-start-file="sheet" hidden /></label>
    <button class="nav sm alt" data-start="paste">Coller</button></div></div>`;
}

/** Montre le départ pour ce héros (ouvert d'office tant qu'il n'a pas d'image de garde). */
export function renderStart(c: Character): void {
  char = c;
  const garde = !!spriteEntry(c.id, 'idle');
  // ouvert d'office sans image de garde, puis il reste ouvert pour la suite du parcours (jusqu'à Fermer)
  if (!garde) opened.add(c.id);
  const show = opened.has(c.id);
  $('#heroStart').classList.toggle('hidden', !show);
  if (!show) return;
  $('#stGardeT').textContent = `1. Image de garde 32 bits ${garde ? '✓' : ''}`;
  $<HTMLDetailsElement>('#crBox').open = !garde;
  $('#stLooks').innerHTML = garde
    ? START_SHEETS.map((s) => lookRow(c, s.id, s.label)).join('')
    : '<p class="note">D’abord l’image de garde : les autres looks partent d’elle.</p>';
  void preloadAnimations(c).then(() => {
    if (char === c && garde)
      $('#stLooks').innerHTML = START_SHEETS.map((s) => lookRow(c, s.id, s.label)).join('');
  });
}

export function openStart(c: Character): void {
  opened.add(c.id);
  renderStart(c);
  $('#heroStart').scrollIntoView({ block: 'start' });
}

async function copyModel(c: Character, sheetId: string): Promise<void> {
  const found = await modelFor(c, sheetId);
  if (!found) return toast('Aucun héros n’a encore cette planche : le prompt suffira');
  const image = new Image();
  image.src = found.url;
  await image.decode();
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [image.width, image.height];
  canvas.getContext('2d')!.drawImage(image, 0, 0);
  if (await copyImage(canvas)) toast(`Planche de ${found.hero.name} copiée`);
  else void shareOrDownloadImage(canvas, `modele-${found.hero.id}-${sheetId}.png`);
}

async function copyPrompt(c: Character, sheetId: string): Promise<void> {
  const sheet = sheetById(c, sheetId);
  if (!sheet) return;
  const found = await modelFor(c, sheetId);
  rememberCopied(c.id, { kind: 'anim', id: sheet.id, label: sheet.label });
  void copyText(
    buildStartPrompt(c, sheet, found?.hero.name ?? null, clothes()),
    'Prompt copié : joins l’image de garde, puis le modèle',
  );
}

async function importGarde(c: Character, file: File): Promise<void> {
  toast('Image reçue, préparation…', 15000);
  try {
    await importSpriteFile(c.id, 'idle', file);
    toast('Image de garde importée, fond retiré');
  } catch {
    toast('Impossible de lire cette image');
  }
  refresh();
}

async function pasted(then: (file: File) => Promise<void>): Promise<void> {
  const file = await pastedImage();
  if (!file) return toast('Aucune image à coller : copie d’abord l’image dans l’appli d’IA', 4000);
  await then(file);
}

/** @param redraw redessine la fiche du héros (après un import) */
export function initStart(redraw: () => void): void {
  refresh = redraw;
  on('#heroStart', (event) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-start]');
    const sheetId = target?.closest<HTMLElement>('[data-start-sheet]')?.dataset.startSheet;
    const c = char;
    if (!target || !c) return;
    const act = target.dataset.start;
    if (act === 'close') return void (opened.delete(c.id), $('#heroStart').classList.add('hidden'));
    if (act === 'paste-garde') return void pasted((f) => importGarde(c, f));
    if (!sheetId) return;
    if (act === 'model') void copyModel(c, sheetId);
    else if (act === 'copy') void copyPrompt(c, sheetId);
    else if (act === 'paste') void pasted((f) => importAnimFile(c, sheetId, f).then(() => renderStart(c)));
  });
  $('#heroStart').addEventListener('change', (event) => {
    const field = event.target as HTMLInputElement;
    const kind = field.dataset.startFile;
    if (!kind) return; // le modèle de style ou la description : surtout ne pas les vider
    const file = field.files?.[0];
    const sheetId = field.closest<HTMLElement>('[data-start-sheet]')?.dataset.startSheet;
    field.value = '';
    const c = char;
    if (!file || !c) return;
    if (kind === 'garde') void importGarde(c, file);
    else if (sheetId) void importAnimFile(c, sheetId, file).then(() => renderStart(c));
  });
}
