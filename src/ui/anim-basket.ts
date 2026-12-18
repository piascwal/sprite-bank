/* Panier de génération (volet Animations) : on coche des planches d'un héros, l'atelier en fait un seul
   prompt, et l'image obtenue est découpée puis rangée dans chaque planche. Une jauge dit combien d'images
   l'IA a déjà réussi en une fois (et à partir de combien elle a raté), sans rien interdire. */
import { keepsSource } from '../assets/import-sources';
import { importSheet, pixelizeCanvas, type ImportedSheet } from '../assets/sheet-import';
import { ANIM_NORM, PIXEL8_NORM } from '../assets/sheet-norm';
import { saveImportedSheet } from '../assets/sheet-store';
import { encodeImage, extensionOf } from '../assets/image-codec';
import { escapeHtml } from '../core/text';
import {
  basketImages,
  basketRows,
  buildBasketPrompt,
  combinedSpec,
  sheetImages,
  splitAnimations,
  warningsFor,
  basketable,
} from '../catalog/anim-basket';
import { sheetById } from '../catalog/anim-sheets';
import type { SheetSpec } from '../catalog/anim-types';
import type { Character } from '../catalog/types';
import { closeSheet, openSheet, sheetOpen } from './bottom-sheet';
import { $, copyText } from './dom';
import { importFailure } from '../assets/redo-list';
import { rememberCopied } from './resume';

const KEY = 'sb-basket';
const GAUGE_KEY = 'sb-basket-gauge';

interface Gauge {
  /** Plus grand nombre d'images réussies en une génération. */
  ok: number;
  /** Plus petit nombre d'images d'une génération ratée (images manquantes ou en trop). */
  fail: number | null;
}

function read<T>(key: string, fallback: T): T {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? 'null') as T | null) ?? fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // stockage indisponible : le panier vaut pour cette visite
  }
}

export const basketIds = (c: Character): string[] => read<Record<string, string[]>>(KEY, {})[c.id] ?? [];

export const basketSheets = (c: Character): SheetSpec[] =>
  basketIds(c)
    .map((id) => sheetById(c, id))
    // une planche cochée avant qu'elle ne quitte le panier (véhicule dessiné) n'y compte plus
    .filter((s): s is SheetSpec => !!s && basketable(s));

export function setInBasket(c: Character, sheetId: string, on: boolean): void {
  const all = read<Record<string, string[]>>(KEY, {});
  const mine = (all[c.id] ?? []).filter((id) => id !== sheetId);
  if (on) mine.push(sheetId);
  all[c.id] = mine;
  write(KEY, all);
}

const readGauge = (): Gauge => read<Gauge>(GAUGE_KEY, { ok: 0, fail: null });

/** Retient le résultat d'une génération combinée. */
function recordResult(images: number, warnings: readonly string[]): boolean {
  const failed = warnings.some((w) => w.includes('au lieu de') || w.includes('aucune image'));
  const g = readGauge();
  if (failed) g.fail = g.fail === null ? images : Math.min(g.fail, images);
  else g.ok = Math.max(g.ok, images);
  write(GAUGE_KEY, g);
  return !failed;
}

/** La barre du panier, en bas du volet Animations. */
export function basketBarHtml(c: Character): string {
  const sheets = basketSheets(c);
  if (!sheets.length) return '';
  const n = basketImages(sheets);
  return `<button class="anBasketBar" data-basket="open"><b>Panier : ${sheets.length} planche${sheets.length > 1 ? 's' : ''} · ${n} images</b><span>OUVRIR</span></button>`;
}

function gaugeHtml(images: number): string {
  const g = readGauge();
  const max = Math.max(images, g.ok, g.fail ?? 0, 1) * 1.2;
  const pct = (v: number) => `${Math.min(100, (v / max) * 100).toFixed(1)}%`;
  const marks =
    (g.ok ? `<i class="gOk" style="left:${pct(g.ok)}"></i>` : '') +
    (g.fail ? `<i class="gFail" style="left:${pct(g.fail)}"></i>` : '');
  const legend = [
    g.ok
      ? `<span class="gOkT">${g.ok}</span> : ta plus grosse réussite`
      : 'Pas encore de génération combinée réussie',
    g.fail ? `<span class="gFailT">${g.fail}</span> : déjà raté` : '',
  ].filter(Boolean);
  return `<div class="gauge"><div class="gBar"><b style="width:${pct(images)}"></b>${marks}</div>
    <small>${legend.join(' · ')}. Indicatif : tu peux dépasser.</small></div>`;
}

/** Le volet du panier : planches cochées, jauge, prompt combiné et import. */
export function renderBasket(c: Character): void {
  const panel = $('#anBasket');
  const sheets = basketSheets(c);
  if (!sheets.length) return void (sheetOpen(panel) && closeSheet());
  const n = basketImages(sheets);
  const items = sheets
    .map(
      (s, i) =>
        `<div class="bkItem"><b>${i + 1}</b><span>${escapeHtml(s.label)}<small>${s.rows.length} ligne${s.rows.length > 1 ? 's' : ''} · ${sheetImages(s)} images</small></span>
        <button class="nav sm alt" data-basket="remove" data-id="${s.id}" aria-label="Retirer du panier">✕</button></div>`,
    )
    .join('');
  panel.innerHTML = `<h3>PANIER DE ${escapeHtml(c.name)} <small>${n} images · ${basketRows(sheets)} lignes</small></h3>
    ${gaugeHtml(n)}${items}
    <p class="note">Joins l'image de garde (IMAGE DE GARDE en haut du volet) au prompt combiné.</p>
    <div class="row"><button class="nav sm" data-basket="copy">COPIER LE PROMPT COMBINÉ</button>
      <label class="nav sm">IMPORTER LA PLANCHE COMBINÉE<input type="file" accept="image/*" data-basket-file hidden /></label></div>
    <div class="row"><button class="nav sm alt" data-basket="empty">VIDER</button><button class="nav sm alt" data-basket="close">FERMER</button></div>`;
  if (!sheetOpen(panel)) openSheet(panel);
}

export function copyBasketPrompt(c: Character): void {
  const sheets = basketSheets(c);
  if (!sheets.length) return;
  rememberCopied(c.id, { kind: 'anim', id: 'panier', label: `Panier (${sheets.length} planches)` });
  void copyText(buildBasketPrompt(c, sheets), 'Prompt combiné copié : joins l’image de garde');
}

export function emptyBasket(c: Character): void {
  for (const id of basketIds(c)) setInBasket(c, id, false);
}

/** Ce que l'import du panier a donné pour une planche. */
export interface BasketResult {
  id: string;
  label: string;
  /** Animations rangées (0 : aucune image trouvée pour cette planche, rien d'enregistré). */
  animations: number;
  warnings: string[];
}

type Whole = Awaited<ReturnType<typeof importSheet>>;
type Parts = ReturnType<typeof splitAnimations> extends Map<string, infer V> ? V : never;

/** Range un bloc de la planche combinée dans sa planche, et l'enregistre sur l'appareil. */
async function storeBlock(
  c: Character,
  sheet: SheetSpec,
  parts: Parts,
  image: ImageBitmap,
  whole: Whole,
  extra: { warnings: string[]; file: File },
): Promise<void> {
  const { frameWidth: w, frameHeight: h } = whole.entry;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, ...parts.map((p) => p.animation.frames)) * w;
  canvas.height = parts.length * h;
  const ctx = canvas.getContext('2d')!;
  for (const p of parts)
    ctx.drawImage(image, 0, p.from * h, canvas.width, h, 0, p.animation.row * h, canvas.width, h);
  // une planche 8 bits du panier passe en vrai pixel art à part, avec sa propre palette
  const pixel = sheet.family === 'pixel8';
  const converted = pixel ? pixelizeCanvas(canvas, w, h, PIXEL8_NORM.standing / ANIM_NORM.standing) : null;
  const blob = converted ? await encodeImage(converted.canvas, 'pixel') : await encodeImage(canvas, 'sprite');
  if (converted?.warning) extra.warnings.push(converted.warning);
  const entry = {
    ...whole.entry,
    file: `${sheet.id}.${extensionOf(blob)}`,
    label: sheet.label,
    family: sheet.family,
    view: sheet.view,
    animations: parts.map((p) => p.animation),
  };
  if (pixel) entry.hauteurDebout = PIXEL8_NORM.standing;
  if (sheet.family !== 'style') delete entry.style;
  const { warnings, file } = extra;
  // une alerte : l'image combinée d'origine part aussi à l'export (une seule fois pour tout le panier)
  const imported: ImportedSheet = {
    blob,
    entry,
    warnings,
    ...(keepsSource(warnings) ? { source: file } : {}),
  };
  await saveImportedSheet(c.id, sheet.id, imported);
}

/**
 * Découpe la planche combinée et range chaque bloc dans sa planche, en disant où il en est.
 * @param progress appelé à chaque étape, avec un texte court à afficher
 */
export async function importBasket(
  c: Character,
  file: File,
  progress: (step: string) => void = () => {},
): Promise<BasketResult[]> {
  const sheets = basketSheets(c);
  if (!sheets.length) return [];
  progress('Fond retiré, images retrouvées…');
  const whole = await importSheet(file, combinedSpec(sheets), c.styleId, false);
  const image = await createImageBitmap(whole.blob);
  const split = splitAnimations(whole.entry.animations, sheets);
  const results: BasketResult[] = [];
  for (const [i, sheet] of sheets.entries()) {
    progress(`Planche ${i + 1}/${sheets.length} : ${sheet.label}…`);
    const parts = split.get(sheet.id) ?? [];
    // chaque planche ne garde que ses alertes : une voisine ratée ne la rend pas douteuse
    const warnings = warningsFor(whole.warnings, sheets, sheet);
    if (parts.length) await storeBlock(c, sheet, parts, image, whole, { warnings, file });
    results.push({ id: sheet.id, label: sheet.label, animations: parts.length, warnings });
  }
  recordResult(basketImages(sheets), whole.warnings);
  emptyBasket(c);
  return results;
}

/** Pendant l'import du panier : le volet reste ouvert et dit ce qui se passe. */
export function showBasketBusy(step: string): void {
  const panel = $('#anBasket');
  panel.innerHTML = `<h3>IMPORT DU PANIER</h3>
    <p class="bkBusy"><span class="spin" aria-hidden="true"></span>${escapeHtml(step)}</p>
    <p class="note">Ne ferme pas : la découpe et le pixel art prennent quelques secondes par planche.</p>`;
  if (!sheetOpen(panel)) openSheet(panel);
}

function resultHtml(r: BasketResult): string {
  const [cls, text] = !r.animations
    ? ['bad', 'RIEN TROUVÉ']
    : importFailure(r.warnings)
      ? ['check', 'À VÉRIFIER']
      : r.warnings.length
        ? ['ok', 'RETOUCHÉE']
        : ['ok', 'OK'];
  const detail = r.animations
    ? `${r.animations} animation${r.animations > 1 ? 's' : ''} rangée${r.animations > 1 ? 's' : ''}`
    : 'aucune image de cette planche dans l’image importée : rien enregistré';
  const see = r.animations ? `<button class="nav sm" data-basket="see" data-id="${r.id}">VOIR</button>` : '';
  return `<div class="bkItem bkRes"><span class="anTag ${cls}">${text}</span><span>${escapeHtml(r.label)}<small>${detail}</small></span>${see}</div>`;
}

/** Après l'import du panier : chaque planche, ce qu'elle a donné, et VOIR pour ouvrir son aperçu. */
export function showBasketResults(results: readonly BasketResult[]): void {
  const panel = $('#anBasket');
  const saved = results.filter((r) => r.animations).length;
  panel.innerHTML = `<h3>PANIER IMPORTÉ <small>${saved}/${results.length} planche${results.length > 1 ? 's' : ''} enregistrée${saved > 1 ? 's' : ''}</small></h3>
    ${results.map(resultHtml).join('')}
    <p class="note">VOIR ouvre l'aperçu animé (zoom avant et arrière). Une planche À VÉRIFIER : regarde-la, puis
      régénère-la ou exporte-la telle quelle pour avoir l'avis de Claude.</p>
    <div class="row"><button class="nav sm alt" data-basket="close">FERMER</button></div>`;
  if (!sheetOpen(panel)) openSheet(panel);
}
