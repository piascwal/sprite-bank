/* Sélecteur de tenue de la fiche d'un héros. « Actuelle » montre la fiche habituelle (sprites, animations…).
   Une autre tenue montre son propre volet : son image de garde (générée d'après l'image de garde actuelle),
   puis ses planches d'animation, générées d'après l'image de garde de la tenue. Tout est gardé sur
   l'appareil jusqu'à l'export global (dossier tenues/ de la banque) ; les jeux n'y voient rien changer. */
import { encodeImage, toCanvas } from '../assets/image-codec';
import {
  TENUES_DIR,
  bankTenues,
  forgetTenue,
  loadBankTenues,
  loadLocalTenues,
  localTenues,
  saveTenue,
  tenueSlug,
  type LocalTenue,
} from '../assets/tenue-store';
import { spriteEntry } from '../assets/sprite-store';
import { escapeHtml } from '../core/text';
import { GENRES, sheetsByGenre } from '../catalog/anim-groups';
import { sheetById, sheetsFor } from '../catalog/anim-sheets';
import { basketable } from '../catalog/anim-basket';
import { buildTenueGardePrompt, buildTenueSheetPrompt, type TenueText } from '../catalog/tenue-prompts';
import type { Character } from '../catalog/types';
import { hideAnimations } from './animations';
import { importReviewed } from './pixel-review';
import { $, copyText, on, shareOrDownloadImage, toast } from './dom';

const CHOICE_KEY = 'sb-tenue';

export const TENUES_HTML = `<div id="tenueBar" class="chips"></div><div id="tenuePane" class="hidden"></div>`;

let char: Character | null = null;
/** Formulaire de nouvelle tenue ouvert. */
let creating = false;
let onSwitch: () => void = () => {};

function choices(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(CHOICE_KEY) ?? '{}') as Record<string, string>;
  } catch {
    return {};
  }
}

/** La tenue affichée pour ce héros ('' : l'actuelle). */
export const chosenTenue = (c: Character): string =>
  tenueOf(c, choices()[c.id] ?? '') ? choices()[c.id]! : '';

function choose(c: Character, tenueId: string): void {
  const all = choices();
  all[c.id] = tenueId;
  try {
    localStorage.setItem(CHOICE_KEY, JSON.stringify(all));
  } catch {
    // stockage indisponible : le choix vaut pour cette visite
  }
}

/** Toutes les tenues connues du héros : celles de la banque et celles créées sur l'appareil. */
function tenueIds(c: Character): string[] {
  return [...new Set([...Object.keys(bankTenues(c.id)?.tenues ?? {}), ...localTenues(c.id).keys()])];
}

function tenueOf(c: Character, id: string): TenueText | null {
  if (!id) return null;
  return localTenues(c.id).get(id) ?? bankTenues(c.id)?.tenues[id] ?? null;
}

/** La tenue sur l'appareil, créée au besoin d'après celle de la banque (pour y ajouter des imports). */
function mine(c: Character, id: string): LocalTenue {
  const known = localTenues(c.id).get(id);
  if (known) return known;
  const base = bankTenues(c.id)?.tenues[id];
  return {
    nom: base?.nom ?? id,
    description: base?.description ?? '',
    ...(base?.reference ? { reference: base.reference } : {}),
    sheets: {},
    updated: Date.now(),
  };
}

const bankUrl = (c: Character, file: string) => `${TENUES_DIR}${c.id}/${file}`;

function gardeUrl(c: Character, id: string): string | null {
  const local = localTenues(c.id).get(id)?.garde;
  if (local) return URL.createObjectURL(local);
  const file = bankTenues(c.id)?.tenues[id]?.garde;
  return file ? bankUrl(c, file) : null;
}

function barHtml(c: Character, current: string): string {
  const chip = (id: string, label: string, pending = false) =>
    `<button class="chip" aria-pressed="${id === current && !creating}" data-tenue="${id}">${escapeHtml(label)}${pending ? ' ✎' : ''}</button>`;
  const tenues = tenueIds(c).map((id) => chip(id, tenueOf(c, id)!.nom, localTenues(c.id).has(id)));
  return `${chip('', 'Tenue actuelle')}${tenues.join('')}<button class="chip" data-tenue-act="new">+ Tenue</button>`;
}

const FORM_HTML = `<h3>Nouvelle tenue</h3>
  <label>Nom <input type="text" id="tnNom" maxlength="24" placeholder="Plage, hiver, soirée…"></label>
  <label>Description <textarea id="tnDesc" rows="3" placeholder="Short à fleurs, tongs, lunettes de soleil…"></textarea></label>
  <label class="chk"><input type="checkbox" id="tnPhoto"> D'après une photo de la personne (visage caché sur le sprite actuel…)</label>
  <div class="row"><button class="nav sm" data-tenue-act="create">Créer</button><button class="nav sm alt" data-tenue-act="cancel">Annuler</button></div>`;

function sheetRow(c: Character, id: string, sheetId: string, label: string): string {
  const local = !!localTenues(c.id).get(id)?.sheets[sheetId];
  const inBank = !!bankTenues(c.id)?.tenues[id]?.sheets[sheetId];
  const tag = local
    ? '<span class="tag local">Pas encore exportée</span>'
    : inBank
      ? '<span class="tag ok">Fait</span>'
      : '';
  return `<div class="anItem two" data-tsheet="${sheetId}"><div class="anName"><b>${escapeHtml(label)}</b>${tag}</div>
    <div class="row"><button class="nav sm alt" data-tenue-act="sheet-copy">Prompt</button>
    <label class="nav sm alt">Importer<input type="file" accept="image/*" data-tenue-file="sheet" hidden /></label></div></div>`;
}

function paneHtml(c: Character, id: string): string {
  const tenue = tenueOf(c, id)!;
  const url = gardeUrl(c, id);
  const garde = url
    ? `<img class="tnGarde" src="${url}" alt="Image de garde de la tenue" />`
    : '<p class="note">Commence par son image de garde : tous les prompts de la tenue la prennent pour référence.</p>';
  const groups = sheetsByGenre(sheetsFor(c).filter(basketable))
    .map(
      ([genre, sheets]) =>
        `<details class="fold"><summary><b>${escapeHtml(GENRES[genre].label)}</b></summary>${sheets.map((s) => sheetRow(c, id, s.id, s.label)).join('')}</details>`,
    )
    .join('');
  const remove = localTenues(c.id).has(id)
    ? '<button class="nav sm alt" data-tenue-act="forget">Retirer les imports de cette tenue</button>'
    : '';
  return `<h3>${escapeHtml(tenue.nom)}</h3><p class="note">${escapeHtml(tenue.description) || 'Pas de description'}</p>
    <h4>1. Image de garde</h4>${garde}
    <p class="note">${
      tenue.reference === 'photo'
        ? 'Joins au prompt <b>une photo de la personne</b>, puis l’image de garde <b>actuelle</b> du héros (pour le style).'
        : 'Joins l’image de garde <b>actuelle</b> du héros au prompt.'
    }</p>
    <div class="row"><button class="nav sm" data-tenue-act="garde-copy">Prompt</button>
      <label class="nav sm">Importer<input type="file" accept="image/*" data-tenue-file="garde" hidden /></label>
      <button class="nav sm alt" data-tenue-act="garde-ref">Image de garde actuelle</button>
      ${url ? '<button class="nav sm alt" data-tenue-act="garde-share">Image de garde de la tenue</button>' : ''}</div>
    <h4>2. Planches d'animation</h4><p class="note">Joins l'image de garde <b>de la tenue</b> à chaque prompt.</p>
    ${groups}${remove}`;
}

/** Redessine le sélecteur et, pour une autre tenue que l'actuelle, son volet. */
export function renderTenues(c: Character): void {
  char = c;
  const current = chosenTenue(c);
  $('#tenueBar').innerHTML = barHtml(c, current);
  // un seul look : pas de sélecteur, la première tenue se crée depuis les réglages
  $('#tenueBar').classList.toggle('hidden', !creating && !tenueIds(c).length);
  const pane = $('#tenuePane');
  const open = creating || !!current;
  pane.classList.toggle('hidden', !open);
  $('#chSheetView').classList.toggle('inTenue', open);
  if (open) hideAnimations();
  // le formulaire déjà ouvert garde ce qui y est tapé (la fiche se redessine pendant le chargement)
  if (creating) {
    if (!pane.querySelector('#tnNom')) pane.innerHTML = FORM_HTML;
  } else if (current) pane.innerHTML = paneHtml(c, current);
}

/** Les tenues de ce héros (banque et appareil), puis le sélecteur. */
export async function showTenues(c: Character): Promise<void> {
  char = c;
  await Promise.all([loadLocalTenues(), loadBankTenues(c.id)]);
  if (char === c) renderTenues(c);
}

async function create(c: Character): Promise<void> {
  const nom = $<HTMLInputElement>('#tnNom').value.trim();
  if (!nom) return toast('Donne un nom à la tenue');
  let id = tenueSlug(nom);
  for (let n = 2; tenueOf(c, id); n++) id = `${tenueSlug(nom)}-${n}`;
  const description = $<HTMLTextAreaElement>('#tnDesc').value.trim();
  const reference = $<HTMLInputElement>('#tnPhoto').checked ? ('photo' as const) : undefined;
  await saveTenue(c.id, id, {
    nom,
    description,
    ...(reference ? { reference } : {}),
    sheets: {},
    updated: Date.now(),
  });
  creating = false;
  choose(c, id);
  toast('Tenue créée : génère d’abord son image de garde');
}

/** L'image de garde de la tenue : marges transparentes retirées, compressée. */
async function importGarde(c: Character, id: string, file: File): Promise<void> {
  const image = toCanvas(await createImageBitmap(file));
  const blob = await encodeImage(trimmed(image), 'sprite');
  await saveTenue(c.id, id, { ...mine(c, id), garde: blob, gardeAt: Date.now() });
  toast('Image de garde de la tenue importée');
}

function trimmed(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const { width: w, height: h } = canvas;
  const data = canvas.getContext('2d')!.getImageData(0, 0, w, h).data;
  let [x0, y0, x1, y1] = [w, h, -1, -1];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (data[(y * w + x) * 4 + 3]! > 16)
        [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
  if (x1 < 0) return canvas;
  const out = document.createElement('canvas');
  [out.width, out.height] = [x1 - x0 + 1, y1 - y0 + 1];
  out.getContext('2d')!.drawImage(canvas, -x0, -y0);
  return out;
}

async function importTenueSheet(c: Character, id: string, sheetId: string, file: File): Promise<void> {
  const sheet = sheetById(c, sheetId);
  if (!sheet) return;
  const result = await importReviewed(file, sheet, c.styleId);
  if (!result) return;
  const tenue = mine(c, id);
  await saveTenue(c.id, id, { ...tenue, sheets: { ...tenue.sheets, [sheetId]: result } });
  toast(
    result.warnings.length
      ? `Planche importée, à vérifier : ${result.warnings[0]}`
      : 'Planche de la tenue importée',
  );
}

async function shareGarde(c: Character, id: string | null): Promise<void> {
  if (!id) {
    const garde = spriteEntry(c.id, 'idle');
    if (!garde) return toast('Ce personnage n’a pas encore d’image de garde');
    return shareOrDownloadImage(garde.img, `${c.id}-garde.png`);
  }
  const url = gardeUrl(c, id);
  if (!url) return;
  const image = new Image();
  image.src = url;
  await image.decode();
  await shareOrDownloadImage(toCanvas(image), `${c.id}-${id}-garde.png`);
}

function onAction(act: string, c: Character, id: string, sheetId: string | undefined): void {
  const tenue = tenueOf(c, id);
  if (act === 'new') creating = true;
  else if (act === 'cancel') {
    creating = false;
    renderTenues(c);
    return onSwitch();
  } else if (act === 'create')
    return void create(c)
      .catch((error: unknown) => toast(error instanceof Error ? error.message : 'Tenue non créée'))
      .then(() => (renderTenues(c), onSwitch()));
  else if (act === 'garde-copy' && tenue)
    void copyText(
      buildTenueGardePrompt(c, tenue),
      tenue.reference === 'photo'
        ? 'Prompt copié : joins la photo puis l’image de garde actuelle'
        : 'Prompt copié : joins l’image de garde actuelle',
    );
  else if (act === 'garde-ref') void shareGarde(c, null);
  else if (act === 'garde-share') void shareGarde(c, id);
  else if (act === 'sheet-copy' && tenue && sheetId) {
    const sheet = sheetById(c, sheetId);
    if (sheet)
      void copyText(
        buildTenueSheetPrompt(c, sheet, tenue),
        'Prompt copié : joins l’image de garde de la tenue',
      );
  } else if (act === 'forget' && confirm('Retirer de l’appareil les imports de cette tenue ?'))
    return void forgetTenue(c.id, id).then(() => renderTenues(c));
  renderTenues(c);
}

/** Ouvre le formulaire d'une nouvelle tenue (depuis les réglages du héros). */
export function newTenue(): void {
  if (char) onAction('new', char, '', undefined);
}

/** @param switched appelé quand on passe d'une tenue à l'autre (la fiche se redessine) */
export function initTenues(switched: () => void): void {
  onSwitch = switched;
  on('#tenueBar', (event) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-tenue],[data-tenue-act]');
    if (!char || !target) return;
    if (target.dataset.tenueAct) return onAction(target.dataset.tenueAct, char, '', undefined);
    creating = false;
    choose(char, target.dataset.tenue ?? '');
    renderTenues(char);
    onSwitch();
  });
  on('#tenuePane', (event) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-tenue-act]');
    const sheetId = target?.closest<HTMLElement>('[data-tsheet]')?.dataset.tsheet;
    if (char && target) onAction(target.dataset.tenueAct!, char, chosenTenue(char), sheetId);
  });
  $('#tenuePane').addEventListener('change', (event) => {
    const field = event.target as HTMLInputElement;
    const file = field.files?.[0];
    const kind = field.dataset.tenueFile;
    if (!kind) return; // le nom ou la description du formulaire
    const sheetId = field.closest<HTMLElement>('[data-tsheet]')?.dataset.tsheet;
    field.value = '';
    const c = char;
    const id = c && chosenTenue(c);
    if (!file || !c || !id) return;
    const done =
      kind === 'garde' ? importGarde(c, id, file) : sheetId ? importTenueSheet(c, id, sheetId, file) : null;
    void done
      ?.catch((error: unknown) => toast(error instanceof Error ? error.message : 'Image illisible'))
      .then(() => char === c && renderTenues(c));
  });
}
