/* Les animations d'un héros : ses planches (animations/<perso>/). « Voir » les fait jouer en galerie, rangées
   par genre de jeu ; « À créer » liste celles qu'un jeu demande et qui manquent, le reste du catalogue étant
   dans un repli. Une planche touchée ouvre son volet : aperçu, prompt, import. Le banc d'essai (toutes les
   animations en grand, ralenti, cases…) ne s'affiche qu'à la demande.
   Les planches importées restent sur l'appareil (sheet-store.ts) jusqu'à l'export. */
import { downloadZip } from '../assets/character-files';
import { sheetFiles, withImportSources } from '../assets/import-sources';
import { importFailure, loadRedoList, sheetRedo, sheetTodo } from '../assets/redo-list';
import {
  dropSheetsInBank,
  forgetImportedSheet,
  importedSheets,
  loadImportedSheets,
  saveImportedSheet,
} from '../assets/sheet-store';
import type { ZipFile } from '../assets/zip';
import { escapeHtml } from '../core/text';
import { GENRES, genrePath, sheetsByGenre, type SheetGenre } from '../catalog/anim-groups';
import { sheetById, sheetsFor } from '../catalog/anim-sheets';
import type { AnimationsFile, SheetEntry, SheetSpec } from '../catalog/anim-types';
import type { Character } from '../catalog/types';
import { closeSheet, openSheet, sheetOpen } from './bottom-sheet';
import { $, copyText, on, pastedImage, toast } from './dom';
import { icon } from './icons';
import { creating } from './hero-mode';
import { cardHtml, playGallery, stopGallery, type GalleryCard } from './anim-gallery';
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

export const ANIMS_HTML = `
  <div id="paneAnims" class="hidden">
    <div id="anTools"></div>
    ${BENCH_HTML}
    <div id="anList"></div>
    <div id="anSheet" class="hidden"></div>
    <div id="anBasketBar"></div>
    <div id="anBasket" class="hidden"></div>
  </div>`;

/** Fiches de la banque, par personnage (null : aucune planche encore). */
const bank = new Map<string, AnimationsFile | null>();
let char: Character | null = null;
/** Genre montré dans la galerie (vide : tous). */
let genreShown = '';
/** Repli « le reste du catalogue » ouvert (il reste ouvert quand la liste se redessine). */
let libraryOpen = false;
/** Planche ouverte (son aperçu joue). */
let openId = '';
let benchOn = false;
let changed: () => void = () => {};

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

function rowsHtml(sheet: SheetSpec): string {
  return `<ol class="anRows">${sheet.rows
    .map(
      (row) =>
        `<li>${row.map((s) => `<b>${escapeHtml(s.label)}</b> · ${s.frames} images${s.loop ? ' · boucle' : ''}`).join(' &nbsp;+&nbsp; ')}</li>`,
    )
    .join('')}</ol>`;
}

/** Les étiquettes d'état : « pas encore exportée » n'a rien à voir avec « à régénérer ». */
function tagsHtml(c: Character, sheetId: string): string {
  const local = importedSheets(c.id).get(sheetId);
  return (
    (sheetRedo(c.id, sheetId, local) ? '<span class="tag redo">À régénérer</span>' : '') +
    (local && importFailure(local.warnings) ? '<span class="tag check">À vérifier</span>' : '') +
    (local ? '<span class="tag local">Pas encore exportée</span>' : '')
  );
}

function warningsHtml(c: Character, sheet: SheetSpec): string {
  const local = importedSheets(c.id).get(sheet.id);
  const redo = sheetRedo(c.id, sheet.id, local);
  const doubt = local && importFailure(local.warnings);
  const todo = redo ? [`À régénérer : ${redo}`] : doubt ? [`À vérifier : ${doubt}`] : [];
  const box = (w: string) => `<p class="warnBox">${escapeHtml(w)}</p>`;
  const details = local?.warnings ?? [];
  // au-delà de deux, le détail des alertes cacherait l'aperçu : il se replie
  const list =
    details.length > 2
      ? `<details class="fold"><summary>Voir les ${details.length} alertes de l’import</summary>${details.map(box).join('')}</details>`
      : details.map(box).join('');
  return todo.map(box).join('') + list;
}

const metaOf = (sheet: SheetSpec): string => {
  const moves = new Set(sheet.rows.flat().map((s) => s.anim)).size;
  const frames = sheet.rows.flat().reduce((n, s) => n + s.frames, 0);
  return `${moves} mouvement${moves > 1 ? 's' : ''} · ${frames} images`;
};

/** Une ligne de « À créer » : la cocher (panier), l'ouvrir, copier son prompt, importer. */
function itemHtml(c: Character, sheet: SheetSpec): string {
  const copied = lastCopied(c.id);
  const last = copied?.kind === 'anim' && copied.id === sheet.id ? ' last' : '';
  const inCart = basketIds(c).includes(sheet.id) ? ' checked' : '';
  const cart = basketable(sheet)
    ? `<label class="anCart" title="Générer plusieurs planches en une image"><input type="checkbox" data-cart="${sheet.id}"${inCart} aria-label="Ajouter ${escapeHtml(sheet.label)} au panier" /></label>`
    : '<span class="anCart"></span>';
  return `<div class="anItem${last}" data-sheet="${sheet.id}">${cart}
      <button class="anName" data-act="open"><b>${escapeHtml(sheet.label)}</b><small>${metaOf(sheet)}</small>${tagsHtml(c, sheet.id)}</button>
      <button class="nav sm alt" data-act="copy">Prompt</button>
      <label class="iconBtn" title="Importer l'image">${icon('import')}<input type="file" accept="image/*" data-import="${sheet.id}" aria-label="Importer" hidden /></label>
    </div>`;
}

const groupHtml = (c: Character, genre: SheetGenre, sheets: SheetSpec[]): string =>
  `<h3 class="secTitle">${escapeHtml(GENRES[genre].label)} <small>${sheets.length}</small></h3>
    <div class="list">${sheets.map((s) => itemHtml(c, s)).join('')}</div>`;

/** Le volet d'une planche : l'aperçu d'abord si elle existe (la refaire est replié), sinon de quoi la créer. */
function renderPanel(c: Character): void {
  const sheet = openId ? sheetById(c, openId) : undefined;
  const panel = $('#anSheet');
  if (!sheet) return void closeSheet();
  const has = hasSheet(c.id, sheet.id);
  const make = `<div class="row"><button class="nav sm" data-act="copy">Copier le prompt</button>
        <label class="nav sm alt">Importer<input type="file" accept="image/*" data-import="${sheet.id}" hidden /></label>
        <button class="nav sm alt" data-act="paste">Coller</button></div>${promptHtml(c, sheet)}`;
  const local = importedSheets(c.id).has(sheet.id);
  const redo = !!sheetTodo(c.id, sheet.id, importedSheets(c.id).get(sheet.id));
  const remove = local ? '<button class="nav sm alt" data-act="forget">Retirer l’import</button>' : '';
  panel.innerHTML = `<div data-sheet="${sheet.id}">
      <div class="sheetHead"><h3>${escapeHtml(sheet.label)}<small>${metaOf(sheet)}</small></h3><button class="iconBtn" data-act="close" aria-label="Fermer">${icon('close')}</button></div>
      ${warningsHtml(c, sheet)}${has ? PREVIEW_HTML : make}
      <p class="note">${escapeHtml(sheet.use)}</p>${rowsHtml(sheet)}
      ${has ? `<details class="fold"${redo ? ' open' : ''}><summary>Refaire cette planche</summary>${make}</details>` : ''}${remove}</div>`;
  if (!sheetOpen(panel))
    openSheet(panel, () => {
      openId = '';
      stopPreview();
    });
  const source = sheetSource(c.id, sheet.id);
  if (source) void startPreview(source.src, source.entry);
}

/** Les planches du jeu choisi ; tout le catalogue sans jeu choisi. */
const ofGame = (c: Character): SheetSpec[] => {
  const game = chosenGame();
  return game ? sheetsFor(c).filter((s) => wantsSheet(s, game)) : sheetsFor(c);
};

/** À faire : absente, à régénérer, ou importée ici et douteuse. */
const isTodo = (c: Character, s: SheetSpec): boolean =>
  !hasSheet(c.id, s.id) || !!sheetTodo(c.id, s.id, importedSheets(c.id).get(s.id));

/** Ce que les jeux demandent et qui reste à faire, et le reste du catalogue qu'aucun d'eux ne demande. */
function todoSheets(c: Character): { wanted: SheetSpec[]; library: SheetSpec[] } {
  const todo = sheetsFor(c).filter((s) => isTodo(c, s));
  const game = chosenGame();
  return {
    wanted: todo.filter((s) => wantsSheet(s, game)),
    library: todo.filter((s) => !wantsSheet(s, game)),
  };
}

/** Planches prêtes et planches à créer, pour le jeu choisi (null tant que la banque n'est pas lue). */
export function animCounts(c: Character): { ready: number; todo: number } | null {
  if (!bank.has(c.id)) return null;
  return {
    ready: ofGame(c).filter((s) => hasSheet(c.id, s.id)).length,
    todo: todoSheets(c).wanted.length,
  };
}

const askedBy = (): string => chosenGame()?.label ?? 'un jeu';

/** « Voir » : les planches qui existent, en vignettes animées, avec un choix de genre. */
function renderGallery(c: Character): void {
  const groups = sheetsByGenre(ofGame(c).filter((s) => hasSheet(c.id, s.id)));
  if (!groups.some(([g]) => g === genreShown)) genreShown = '';
  const count = groups.reduce((n, [, list]) => n + list.length, 0);
  const chip = (id: string, label: string, n: number) =>
    `<button class="chip" data-genre="${id}" aria-pressed="${id === genreShown}">${escapeHtml(label)} <small>${n}</small></button>`;
  const scroll = document.querySelector('#anTools .chips')?.scrollLeft ?? 0;
  $('#anTools').innerHTML = count
    ? `<div class="chips" role="group" aria-label="Genre">${chip('', 'Tout', count)}${groups.map(([g, list]) => chip(g, GENRES[g].label.replace('De côté · ', ''), list.length)).join('')}</div>
      <button class="link" id="anBenchBtn">${benchOn ? 'Fermer le banc d’essai' : 'Ouvrir le banc d’essai (en grand, ralenti, cases)'}</button>`
    : '';
  const scroller = document.querySelector('#anTools .chips');
  if (scroller) scroller.scrollLeft = scroll;
  const cards: GalleryCard[] = [];
  const html = groups
    .filter(([g]) => !genreShown || g === genreShown)
    .map(([g, list]) => {
      const mine = list.map((s): GalleryCard => {
        const { src, entry } = sheetSource(c.id, s.id)!;
        return { id: s.id, label: s.label, src, entry, tags: tagsHtml(c, s.id) };
      });
      cards.push(...mine);
      return `<h3 class="secTitle">${escapeHtml(GENRES[g].label)} <small>${list.length}</small></h3><div class="grid">${mine.map(cardHtml).join('')}</div>`;
    })
    .join('');
  const game = chosenGame();
  const none =
    game && !game.animations?.length
      ? `${escapeHtml(game.label)} n’utilise pas d’animations : ce jeu se sert des poses. Choisis « Tous les jeux » pour voir celles du héros.`
      : 'Aucune animation pour l’instant. Passe dans « À créer ».';
  $('#anList').innerHTML = benchOn && count ? '' : html || `<p class="empty">${none}</p>`;
  playGallery($('#anList'), cards);
}

/** « À créer » : ce que les jeux demandent, puis le reste du catalogue dans un repli. */
function renderTodo(c: Character): void {
  $('#anTools').innerHTML = '';
  const { wanted, library } = todoSheets(c);
  const lists = (sheets: SheetSpec[]) =>
    sheetsByGenre(sheets)
      .map(([genre, list]) => groupHtml(c, genre, list))
      .join('');
  const main = wanted.length
    ? `<p class="note">Coche plusieurs planches pour les générer en une seule image.</p>${lists(wanted)}`
    : `<p class="empty">Aucune animation demandée par ${escapeHtml(askedBy())} ne manque.</p>`;
  const rest = library.length
    ? `<details class="fold" id="anLibrary"${libraryOpen ? ' open' : ''}><summary>Reste du catalogue <small>${library.length}</small></summary>
        <p class="note">Ces animations ne sont demandées par aucun ${chosenGame() ? 'autre besoin de ce jeu' : 'jeu'} : à faire seulement si tu en as envie.</p>${lists(library)}</details>`
    : '';
  $('#anList').innerHTML = main + rest;
}

function render(): void {
  stopPreview();
  stopGallery();
  if (!char) return;
  const c = char;
  // la liste est redessinée sans bouger : on garde la position du défilement
  const scroller = $('#anList').closest<HTMLElement>('.scroll');
  const top = scroller?.scrollTop ?? 0;
  if (creating()) renderTodo(c);
  else renderGallery(c);
  if (scroller) scroller.scrollTop = top;
  $('#anBasketBar').innerHTML = creating() ? basketBarHtml(c) : '';
  renderBench();
  if (openId) renderPanel(c);
  changed();
}

function renderBench(): void {
  if (!char) return;
  const c = char;
  // rangées comme la liste : par type de jeu (point de vue)
  const sources = sheetsByGenre(ofGame(c)).flatMap(([genre, sheets]) =>
    sheets
      .map((s) => sheetSource(c.id, s.id))
      .filter((s) => s !== null)
      .map((s) => ({ ...s, path: genrePath(genre) })),
  );
  showBench(benchOn && !creating() ? sources : []);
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

/** Un .zip des animations importées de ce héros (l'export global reste la voie normale). */
export async function exportSheets(c: Character): Promise<void> {
  const files = await characterFiles(c.id);
  if (!files.length) return toast('Rien à exporter : importe d’abord une planche');
  downloadZip(withImportSources(files), `animations-${c.id}.zip`);
}

/** Coller : l'image copiée dans l'appli d'IA, sans passer par la galerie. */
export async function pasteInto(c: Character, sheetId: string): Promise<void> {
  const file = await pastedImage();
  if (!file) return toast('Aucune image à coller : copie d’abord l’image dans l’appli d’IA', 4000);
  await importAnimFile(c, sheetId, file);
}

function onListClick(event: Event): void {
  const target = event.target as HTMLElement;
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

/** Importe la planche combinée du panier (depuis son volet ou le bandeau « Prompt copié »). */
export async function importBasketFile(c: Character, file: File): Promise<void> {
  showBasketBusy('Lecture de l’image…');
  try {
    showBasketResults(await importBasket(c, file, showBasketBusy));
  } catch (error) {
    toast(error instanceof Error ? error.message : 'Image illisible');
    renderBasket(c);
  }
  if (char?.id === c.id) render();
}

/** Le panier : la barre (ouvrir) et son volet (copier, retirer, vider, importer). */
function initBasketEvents(): void {
  for (const where of ['#anBasketBar', '#anBasket'])
    on(where, (event) => {
      const button = (event.target as HTMLElement).closest<HTMLElement>('[data-basket]');
      const act = button?.dataset.basket;
      if (!char || !act) return;
      if (act === 'open') renderBasket(char);
      else if (act === 'copy') {
        copyBasketPrompt(char);
        // le bandeau « Prompt copié » attend la planche combinée
        changed();
      } else if (act === 'close') closeSheet();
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
    void importBasketFile(char, file);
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
  // le repli du catalogue reste comme on l'a laissé quand la liste se redessine
  $('#anList').addEventListener(
    'toggle',
    (event) => {
      const fold = event.target as HTMLDetailsElement;
      if (fold.id === 'anLibrary') libraryOpen = fold.open;
    },
    true,
  );
  on('#anTools', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLElement>('button');
    if (!button) return;
    if (button.id === 'anBenchBtn') benchOn = !benchOn;
    else genreShown = button.dataset.genre ?? '';
    render();
  });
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
  stopGallery();
  if (openId) closeSheet();
  showBench([]);
}

/** Lit la banque de ce personnage sans rien afficher (pour le compte de l'onglet). */
export const preloadAnimations = (c: Character): Promise<unknown> =>
  Promise.all([loadImportedSheets(), loadBank(c.id), loadRedoList()]);
