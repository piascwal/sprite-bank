/* Volet « Animations » de la fiche d'un personnage : ses planches d'animation (animations/<perso>/).
   Pensé pour le téléphone et les allers-retours avec l'appli d'IA : une liste compacte rangée par type de
   jeu (point de vue), les manquantes seulement par défaut, et sur chaque ligne de quoi COPIER le prompt et
   IMPORTER l'image, sans quitter la ligne. Une ligne touchée s'ouvre sur place (à quoi sert la planche, ses
   lignes, l'aperçu animé). Les aperçus de toutes les planches (banc d'essai) ne s'affichent qu'à la demande.
   Les planches importées restent sur l'appareil (sheet-store.ts) jusqu'à l'export en .zip. */
import { downloadZip } from '../assets/character-files';
import { sheetFiles, withImportSources } from '../assets/import-sources';
import { importFailure, loadRedoList, sheetRedo } from '../assets/redo-list';
import {
  dropSheetsInBank,
  forgetImportedSheet,
  importedSheets,
  loadImportedSheets,
  saveImportedSheet,
} from '../assets/sheet-store';
import { spriteEntry } from '../assets/sprite-store';
import type { ZipFile } from '../assets/zip';
import { escapeHtml } from '../core/text';
import { GENRES, genrePath, sheetsByGenre, type SheetGenre } from '../catalog/anim-groups';
import { sheetById, sheetsFor } from '../catalog/anim-sheets';
import type { AnimationsFile, SheetEntry, SheetSpec } from '../catalog/anim-types';
import type { Character } from '../catalog/types';
import { closeSheet, openSheet, sheetOpen } from './bottom-sheet';
import { $, copyText, on, pastedImage, shareOrDownloadImage, toast } from './dom';
import { BENCH_HTML, initBench, showBench } from './anim-bench';
import { importReviewed } from './pixel-review';
import { PREVIEW_HTML, startPreview, stopPreview, zoomPreview } from './anim-preview';
import { lastCopied, rememberCopied } from './resume';
import { wantsSheet } from '../catalog/game-needs';
import { chosenGame } from './heroes-home';
import { promptHtml, promptToCopy, promptUsed, resetPrompt, savePromptEdit } from './anim-prompt';
import { basketable } from '../catalog/anim-basket';
import {
  basketBarHtml,
  basketIds,
  copyBasketPrompt,
  emptyBasket,
  importBasket,
  renderBasket,
  setInBasket,
  showBasketBusy,
  showBasketResults,
} from './anim-basket';

const DIR = 'animations/';
const MISSING_KEY = 'sb-anim-missing';
const CLOSED_KEY = 'sb-anim-closed';

export const ANIMS_HTML = `
  <div id="paneAnims" class="hidden">
    <div class="row anTools">
      <label class="chk"><input type="checkbox" id="anMiss"> Manquantes seulement</label>
      <button class="nav sm alt" id="anBenchBtn">▶ VOIR LES ANIMATIONS</button>
      <button class="nav sm alt" id="anGarde">IMAGE DE GARDE</button>
      <button class="nav sm" id="anExport">EXPORTER</button>
    </div>
    <details class="help"><summary>Comment générer une planche</summary>
      <ol>
        <li><b>PROMPT</b> copie le prompt de la planche : colle-le dans ton IA d'images avec <b>l'image de garde</b>
        du personnage en pièce jointe (bouton IMAGE DE GARDE pour l'enregistrer ou la partager).</li>
        <li>De retour ici, <b>IMPORTER</b> sur la même ligne, ou dans le bandeau « Prompt copié » en haut : il garde
        la dernière planche copiée. Le fond est retiré, chaque image est retrouvée et la planche est rangée en
        grille ; l'aperçu animé s'ouvre pour vérifier.</li>
        <li>Les planches importées sont gardées sur l'appareil (✎, étiquette jaune EN LOCAL) jusqu'à l'export. Une
        étiquette rouge À RÉGÉNÉRER (↻) signale une planche de la banque à refaire : copier le PROMPT et réimporter. <b>EXPORTER</b> donne le .zip
        à déposer dans <code>animations/</code> de la banque.</li>
        <li>Les groupes rangent les planches par type de jeu : tout ce qui est vu de côté (combat, plateforme,
        hors combat) va ensemble ; les vues de dessus et l'isométrique demandent leurs propres planches.</li>
      </ol>
    </details>
    ${BENCH_HTML}
    <div id="anList"></div>
    <div id="anSheet" class="hidden"></div>
    <div id="anBasketBar"></div>
    <div id="anBasket" class="hidden"></div>
  </div>`;

/** Fiches de la banque, par personnage (null : aucune planche encore). */
const bank = new Map<string, AnimationsFile | null>();
let char: Character | null = null;
/** « Tout voir » : le catalogue entier malgré le jeu choisi (le temps de la visite). */
let showAll = false;
/** Ligne ouverte (son aperçu joue). */
let openId = '';
let missingOnly = readFlag(MISSING_KEY, true);
let benchOn = false;
let changed: () => void = () => {};

function readFlag(key: string, fallback: boolean): boolean {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : value === '1';
  } catch {
    return fallback;
  }
}

function readClosed(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(CLOSED_KEY) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}

function store(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // stockage indisponible : le réglage vaut pour cette visite
  }
}

async function loadBank(id: string): Promise<AnimationsFile | null> {
  if (bank.has(id)) return bank.get(id)!;
  let file: AnimationsFile | null = null;
  try {
    const response = await fetch(`${DIR}${id}/animations.json`, { cache: 'no-cache' });
    if (response.ok) file = (await response.json()) as AnimationsFile;
  } catch {
    // banque injoignable : aucune planche
  }
  bank.set(id, file);
  dropSheetsInBank(id, file);
  return file;
}

/** La planche à montrer : celle importée ici, sinon celle de la banque. */
function sheetSource(id: string, sheetId: string): { src: string; entry: SheetEntry; local: boolean } | null {
  const local = importedSheets(id).get(sheetId);
  if (local) return { src: URL.createObjectURL(local.blob), entry: local.entry, local: true };
  const entry = bank.get(id)?.sheets[sheetId];
  return entry ? { src: `${DIR}${id}/${entry.file}`, entry, local: false } : null;
}

/** L'image d'une planche dans la banque (pour la donner en modèle à un autre héros), ou null. */
export async function bankSheetUrl(id: string, sheetId: string): Promise<string | null> {
  const entry = (await loadBank(id))?.sheets[sheetId];
  return entry ? `${DIR}${id}/${entry.file}` : null;
}

export const hasSheet = (id: string, sheetId: string): boolean =>
  importedSheets(id).has(sheetId) || !!bank.get(id)?.sheets[sheetId];

/** Planches fournies sur planches du catalogue (null tant que la banque n'est pas lue). */
export function animCounts(c: Character): { done: number; total: number } | null {
  if (!bank.has(c.id)) return null;
  const sheets = sheetsFor(c);
  return { done: sheets.filter((s) => hasSheet(c.id, s.id)).length, total: sheets.length };
}

function rowsHtml(sheet: SheetSpec): string {
  return `<ol class="anRows">${sheet.rows
    .map(
      (row) =>
        `<li>${row.map((s) => `<b>${escapeHtml(s.label)}</b> · ${s.frames} images${s.loop ? ' · boucle' : ''}`).join(' &nbsp;+&nbsp; ')}</li>`,
    )
    .join('')}</ol>`;
}

function bodyHtml(c: Character, sheet: SheetSpec): string {
  const local = importedSheets(c.id).get(sheet.id);
  const redo = sheetRedo(c.id, sheet.id, local);
  const doubt = local && importFailure(local.warnings);
  const todo = redo ? [`À régénérer : ${redo}`] : doubt ? [`À vérifier : ${doubt}`] : [];
  const warnings = [...todo, ...(local?.warnings ?? [])].map(
    (w) => `<p class="note anWarn">⚠ ${escapeHtml(w)}</p>`,
  );
  const preview = hasSheet(c.id, sheet.id) ? PREVIEW_HTML : '';
  const remove = local ? '<button class="nav sm alt" data-act="forget">RETIRER L’IMPORT</button>' : '';
  return `<div class="anBody"><p class="note">${escapeHtml(sheet.use)}</p>${rowsHtml(sheet)}${warnings.join('')}${preview}${remove}</div>`;
}

function itemHtml(c: Character, sheet: SheetSpec, lastId: string | undefined): string {
  const imported = importedSheets(c.id).get(sheet.id);
  const local = !!imported;
  // un import raté sur cet appareil est à régénérer lui aussi, même pas encore exporté
  const redo = !!sheetRedo(c.id, sheet.id, imported);
  // import douteux : à regarder, puis régénérer ou exporter pour avis (le choix reste à faire ici)
  const check = !!imported && !!importFailure(imported.warnings);
  const state = redo ? 'redo' : check ? 'check' : local ? 'local' : hasSheet(c.id, sheet.id) ? 'ok' : 'miss';
  const mark = { local: '✎', check: '?', redo: '↻', ok: '✓', miss: '○' }[state];
  // étiquettes visibles d'un coup d'œil : « en local » (à exporter) n'a rien à voir avec « à régénérer »
  const tag =
    (redo ? '<span class="anTag redo">À RÉGÉNÉRER</span>' : '') +
    (check ? '<span class="anTag check">À VÉRIFIER</span>' : '') +
    (local ? '<span class="anTag local">EN LOCAL</span>' : '');
  const frames = sheet.rows.flat().reduce((n, s) => n + s.frames, 0);
  const open = openId === sheet.id;
  const classes = `anItem ${state}${open ? ' open' : ''}${lastId === sheet.id ? ' last' : ''}`;
  const inCart = basketIds(c).includes(sheet.id) ? ' checked' : '';
  const cart = basketable(sheet)
    ? `<label class="anCart" title="Mettre au panier"><input type="checkbox" data-cart="${sheet.id}"${inCart} /></label>`
    : '';
  return `<div class="${classes}" data-sheet="${sheet.id}">${cart}
      <button class="anName" data-act="open" aria-expanded="${open}"><span class="anMark">${mark}</span>
        <span class="anLabel">${escapeHtml(sheet.label)}${tag}<small>${sheet.rows.length} ligne${sheet.rows.length > 1 ? 's' : ''} · ${frames} images${local ? ' · à exporter' : ''}</small></span></button>
      <div class="anActs"><button class="nav sm${state === 'miss' || state === 'redo' ? '' : ' alt'}" data-act="copy">PROMPT</button>
        <label class="nav sm alt">IMPORTER<input type="file" accept="image/*" data-import="${sheet.id}" hidden /></label></div>
    </div>`;
}

function groupHtml(c: Character, genre: SheetGenre, sheets: SheetSpec[], closed: Set<string>): string {
  const lastId = lastCopied(c.id)?.kind === 'anim' ? lastCopied(c.id)?.id : undefined;
  const done = sheets.filter((s) => hasSheet(c.id, s.id)).length;
  const redoOf = (s: SheetSpec) => sheetRedo(c.id, s.id, importedSheets(c.id).get(s.id));
  const todo = (s: SheetSpec) => !hasSheet(c.id, s.id) || !!redoOf(s);
  const shown = sheets.filter(
    // les planches importées ici restent visibles jusqu'à l'export : on peut les vérifier ou les refaire
    (s) => !missingOnly || todo(s) || importedSheets(c.id).has(s.id) || openId === s.id,
  );
  const redo = sheets.filter(redoOf).length;
  const check = sheets.filter((s) => {
    const l = importedSheets(c.id).get(s.id);
    return l && importFailure(l.warnings);
  }).length;
  const items = shown.length
    ? shown.map((s) => itemHtml(c, s, lastId)).join('')
    : '<p class="note">Toutes les planches de ce groupe sont là ✓</p>';
  const complete = done === sheets.length && !redo ? ' complete' : '';
  return `<details class="anGroup${complete}" data-genre="${genre}"${closed.has(genre) ? '' : ' open'}>
      <summary><b>${escapeHtml(GENRES[genre].label)}</b><span class="anCount">${redo ? `<span class="anTag redo">${redo} À RÉGÉNÉRER</span> ` : ''}${check ? `<span class="anTag check">${check} À VÉRIFIER</span> ` : ''}${done} / ${sheets.length}</span></summary>
      <p class="note">${escapeHtml(GENRES[genre].hint)}</p>${items}</details>`;
}

/** Le volet du bas d'une planche : à quoi elle sert, prompt, import, avertissements et aperçu animé. */
function renderPanel(c: Character): void {
  const sheet = openId ? sheetById(c, openId) : undefined;
  const panel = $('#anSheet');
  if (!sheet) return closeSheet();
  const frames = sheet.rows.flat().reduce((n, s) => n + s.frames, 0);
  panel.innerHTML = `<div data-sheet="${sheet.id}">
      <h3>${escapeHtml(sheet.label)} <small>${sheet.rows.length} ligne${sheet.rows.length > 1 ? 's' : ''} · ${frames} images</small></h3>
      ${promptHtml(c, sheet)}
      <div class="row"><button class="nav sm" data-act="copy">COPIER LE PROMPT</button>
        <label class="nav sm">IMPORTER<input type="file" accept="image/*" data-import="${sheet.id}" hidden /></label>
        <button class="nav sm" data-act="paste">COLLER</button>
        <button class="nav sm alt" data-act="close">FERMER</button></div>
      ${bodyHtml(c, sheet)}</div>`;
  if (!sheetOpen(panel))
    openSheet(panel, () => {
      openId = '';
      stopPreview();
    });
  const source = sheetSource(c.id, sheet.id);
  if (source) void startPreview(source.src, source.entry);
}

/**
 * Le jeu choisi en haut de l'accueil : seules ses planches sont montrées (on passe d'un jeu à l'autre, et
 * une partie de la banque ne sert pas du tout pour un moment). « Tout voir » montre tout le catalogue.
 */
function gameFilter(c: Character): { sheets: SheetSpec[]; banner: string } {
  const all = sheetsFor(c);
  const game = chosenGame();
  if (!game?.animations?.length) return { sheets: all, banner: '' };
  const mine = all.filter((s) => wantsSheet(s, game));
  const label = escapeHtml(game.label ?? game.game);
  if (showAll)
    return {
      sheets: all,
      banner: `<div class="anFilter">Tout le catalogue <button class="nav sm" data-filter="game">SEULEMENT ${label} (${mine.length})</button></div>`,
    };
  return {
    sheets: mine,
    banner: `<div class="anFilter">Planches de <b>${label}</b> (${mine.length}) <button class="nav sm alt" data-filter="all">TOUT VOIR</button></div>`,
  };
}

function render(): void {
  stopPreview();
  if (!char) return;
  const c = char;
  const closed = readClosed();
  // la liste est redessinée sans bouger : on garde la position du défilement
  const scroller = $('#anList').closest<HTMLElement>('.scroll');
  const top = scroller?.scrollTop ?? 0;
  const { sheets, banner } = gameFilter(c);
  $('#anList').innerHTML =
    banner +
    sheetsByGenre(sheets)
      .map(([genre, list]) => groupHtml(c, genre, list, closed))
      .join('');
  if (scroller) scroller.scrollTop = top;
  $('#anExport').textContent = `EXPORTER (${importedSheets(c.id).size})`;
  $('#anBasketBar').innerHTML = basketBarHtml(c);
  $<HTMLInputElement>('#anMiss').checked = missingOnly;
  renderBench();
  if (openId) renderPanel(c);
  changed();
}

function renderBench(): void {
  if (!char) return;
  const c = char;
  // rangées comme la liste : par type de jeu (point de vue)
  const sources = sheetsByGenre(sheetsFor(c)).flatMap(([genre, sheets]) =>
    sheets
      .map((s) => sheetSource(c.id, s.id))
      .filter((s) => s !== null)
      .map((s) => ({ ...s, path: genrePath(genre) })),
  );
  $('#anBenchBtn').textContent = benchOn
    ? '■ MASQUER LES ANIMATIONS'
    : `▶ VOIR LES ANIMATIONS (${sources.length})`;
  showBench(benchOn ? sources : []);
}

/** Importe l'image générée pour une planche (depuis sa ligne ou le bandeau « Prompt copié »). */
export async function importAnimFile(c: Character, sheetId: string, file: File): Promise<void> {
  const sheet = sheetById(c, sheetId);
  if (!sheet) return;
  // retour immédiat : sur téléphone, préparer une grande image prend quelques secondes
  toast('Image reçue, préparation…', 15000);
  try {
    const result = await importReviewed(file, sheet, c.styleId);
    if (!result) return toast('Import annulé');
    const prompt = promptUsed(c, sheet.id);
    await saveImportedSheet(
      c.id,
      sheet.id,
      prompt ? { ...result, entry: { ...result.entry, prompt } } : result,
    );
    openId = sheet.id;
    toast(
      result.retravailler
        ? 'Original gardé : à retravailler par Claude'
        : result.warnings.length
          ? 'Planche importée, à vérifier'
          : 'Planche importée',
    );
  } catch (error) {
    toast(error instanceof Error ? error.message : 'Image illisible');
  }
  if (char?.id === c.id) render();
}

function copyPrompt(c: Character, sheet: SheetSpec): void {
  rememberCopied(c.id, { kind: 'anim', id: sheet.id, label: sheet.label });
  void copyText(promptToCopy(c, sheet), 'Prompt copié : joins l’image de garde du personnage');
  render();
}

/** Fichiers d'un personnage : sa fiche (banque + planches importées) et les images importées. */
export async function characterFiles(id: string): Promise<ZipFile[]> {
  const local = importedSheets(id);
  if (!local.size) return [];
  const base = (await loadBank(id)) ?? { id, sheets: {} };
  const sheets = { ...base.sheets };
  const files: ZipFile[] = [];
  const seen = new Map<string, ZipFile>();
  for (const [sheetId, sheet] of local) {
    sheets[sheetId] = sheet.entry;
    files.push(...(await sheetFiles(`${id}/`, sheetId, sheet, seen)));
  }
  const json = `${JSON.stringify({ id, sheets }, null, 2)}\n`;
  files.push({ name: `${id}/animations.json`, data: new TextEncoder().encode(json) });
  return files;
}

async function exportCharacters(ids: string[], name: string): Promise<void> {
  const files = (await Promise.all(ids.map(characterFiles))).flat();
  if (!files.length) return toast('Rien à exporter : importe d’abord une planche');
  downloadZip(withImportSources(files), name);
}

/** COLLER : l'image copiée dans l'appli d'IA, sans passer par la galerie. */
export async function pasteInto(c: Character, sheetId: string): Promise<void> {
  const file = await pastedImage();
  if (!file) return toast('Aucune image à coller : copie d’abord l’image dans l’appli d’IA', 4000);
  await importAnimFile(c, sheetId, file);
}

function onListClick(event: Event): void {
  const target = event.target as HTMLElement;
  const filter = target.closest<HTMLElement>('[data-filter]')?.dataset.filter;
  if (filter) return void ((showAll = filter === 'all'), render());
  const act = target.closest<HTMLElement>('[data-act]')?.dataset.act;
  const id = target.closest<HTMLElement>('[data-sheet]')?.dataset.sheet;
  const sheet = char && id ? sheetById(char, id) : undefined;
  if (!char || !sheet || !act) return;
  if (act.startsWith('zoom-')) return zoomPreview(act);
  if (act === 'close') closeSheet();
  else if (act === 'open') {
    openId = sheet.id;
    renderPanel(char);
  } else if (act === 'copy') copyPrompt(char, sheet);
  else if (act === 'paste') void pasteInto(char, sheet.id);
  else if (act === 'prompt-reset') {
    resetPrompt(sheet.id);
    renderPanel(char);
  } else if (act === 'forget') {
    void forgetImportedSheet(char.id, sheet.id).then(render);
    toast('Import retiré de l’appareil');
  }
}

/** Le panier : la barre (ouvrir) et son volet (copier, retirer, vider, importer). */
function initBasketEvents(): void {
  for (const where of ['#anBasketBar', '#anBasket'])
    on(where, (event) => {
      const button = (event.target as HTMLElement).closest<HTMLElement>('[data-basket]');
      const act = button?.dataset.basket;
      if (!char || !act) return;
      if (act === 'open') renderBasket(char);
      else if (act === 'copy') copyBasketPrompt(char);
      else if (act === 'close') closeSheet();
      else if (act === 'see') {
        // le volet de la planche remplace celui du panier : aperçu animé et alertes
        openId = button.dataset.id ?? '';
        closeSheet();
        render();
      } else {
        if (act === 'remove') setInBasket(char, button.dataset.id ?? '', false);
        else if (act === 'empty') emptyBasket(char);
        renderBasket(char);
        render();
      }
    });
  $('#anBasket').addEventListener('change', (event) => {
    const field = event.target as HTMLInputElement;
    const file = field.files?.[0];
    field.value = '';
    if (!file || !char) return;
    const c = char;
    showBasketBusy('Lecture de l’image…');
    void importBasket(c, file, showBasketBusy)
      .then(showBasketResults)
      .catch((error: unknown) => {
        toast(error instanceof Error ? error.message : 'Image illisible');
        renderBasket(c);
      })
      .then(() => char?.id === c.id && render());
  });
}

/** @param onChange appelé quand les comptes changent (onglets et bandeau de la fiche) */
export function initAnimations(onChange: () => void): void {
  changed = onChange;
  initBench();
  for (const where of ['#anList', '#anSheet']) {
    on(where, onListClick);
    $(where).addEventListener('change', (event) => {
      const field = event.target as HTMLInputElement;
      if (field.dataset.prompt && char) {
        const edited = sheetById(char, field.dataset.prompt);
        if (edited) savePromptEdit(char, edited, field.value);
        return;
      }
      if (field.dataset.cart && char)
        return void (setInBasket(char, field.dataset.cart, field.checked), render());
      const file = field.files?.[0];
      const id = field.dataset.import;
      field.value = '';
      if (file && id && char) void importAnimFile(char, id, file);
    });
  }
  initBasketEvents();
  // un groupe replié le reste d'une visite à l'autre
  $('#anList').addEventListener(
    'toggle',
    (event) => {
      const group = (event.target as HTMLElement).closest<HTMLDetailsElement>('[data-genre]');
      if (!group) return;
      const closed = readClosed();
      if (group.open) closed.delete(group.dataset.genre!);
      else closed.add(group.dataset.genre!);
      store(CLOSED_KEY, JSON.stringify([...closed]));
    },
    true,
  );
  on(
    '#anMiss',
    (event) => {
      missingOnly = (event.target as HTMLInputElement).checked;
      store(MISSING_KEY, missingOnly ? '1' : '0');
      render();
    },
    'change',
  );
  on('#anBenchBtn', () => ((benchOn = !benchOn), renderBench()));
  on('#anGarde', () => {
    const garde = char && spriteEntry(char.id, 'idle');
    if (!char || !garde) return toast('Ce personnage n’a pas encore d’image de garde');
    void shareOrDownloadImage(garde.img, `${char.id}-garde.png`);
  });
  on('#anExport', () => char && void exportCharacters([char.id], `animations-${char.id}.zip`));
}

/** Montre les planches de ce personnage (la banque est lue au premier passage). */
export async function showAnimations(c: Character): Promise<void> {
  if (char?.id !== c.id && openId) closeSheet();
  char = c;
  await Promise.all([loadImportedSheets(), loadBank(c.id), loadRedoList()]);
  if (char === c) render();
}

/** Le volet est caché : plus d'animation qui tourne pour rien. */
export function hideAnimations(): void {
  stopPreview();
  if (openId) closeSheet();
  showBench([]);
}

/** Lit la banque de ce personnage sans rien afficher (pour le compte de l'onglet). */
export const preloadAnimations = (c: Character): Promise<unknown> =>
  Promise.all([loadImportedSheets(), loadBank(c.id), loadRedoList()]);
