/* Onglet « Animations » de l'atelier : les planches d'animation de chaque personnage (animations/<perso>/).
   Pour chaque planche : son prompt à copier (avec l'image de garde du personnage en pièce jointe), l'import
   de l'image générée (découpée et rangée en grille automatiquement), l'aperçu animé, puis l'export en .zip
   à déposer dans animations/. Les planches importées restent en mémoire jusqu'à l'export. */
import { downloadZip } from '../assets/character-files';
import { drawFrame, importSheet, type ImportedSheet } from '../assets/sheet-import';
import type { ZipFile } from '../assets/zip';
import { escapeHtml } from '../core/text';
import {
  FAMILY_LABELS,
  PRIORITY_LABELS,
  buildSheetPrompt,
  sheetById,
  sheetsFor,
} from '../catalog/anim-sheets';
import type { AnimationsFile, SheetEntry, SheetSpec } from '../catalog/anim-types';
import { characterById, roster } from '../catalog/roster';
import type { Character } from '../catalog/types';
import { $, copyText, on, toast } from './dom';
import { BENCH_HTML, initBench, showBench } from './anim-bench';

const DIR = 'animations/';

export const ANIMATIONS_HTML = `
  <div class="screen panel" id="s-anims">
    <div class="bar"><h2>PLANCHES D'ANIMATION</h2></div>
    <div class="scroll">
      <div class="row"><select id="anSel"></select>
        <button class="nav sm" id="anExport">EXPORTER CE PERSONNAGE</button>
        <button class="nav sm alt" id="anExportAll">EXPORT EN MASSE</button></div>
      <details class="help"><summary>Comment générer une planche</summary>
        <ol>
          <li>Choisis une planche (commence par la priorité 1), <b>COPIER LE PROMPT</b>, et colle-le dans ton IA
          d'images avec <b>l'image de garde</b> du personnage en pièce jointe (lien sous le prompt).</li>
          <li>Au plus 3 lignes par planche ; deux mouvements peuvent partager une ligne. Le prompt demande un PNG à fond <b>transparent</b> (magenta <code>#FF00FF</code> en secours, retiré à l’import)
          (ou transparent).</li>
          <li><b>IMPORTER</b> : le fond est retiré, chaque image est retrouvée et la planche est rangée en grille
          régulière, une ligne par animation. Vérifie l'aperçu animé et les avertissements.</li>
          <li><b>EXPORTER</b> : le .zip se dépose dans <code>animations/</code> de la banque. Les planches importées
          ne sont gardées que tant que la page est ouverte.</li>
        </ol>
      </details>
      <div id="anDetail" class="hidden"></div>
      <h3>Banc d'essai</h3>
      <p class="note">Toutes les planches du personnage qui jouent : le défilé, puis chaque animation seule.</p>
      ${BENCH_HTML}
      <div id="anList"></div>
    </div>
  </div>`;

/** Fiches de la banque, par personnage (null : aucune planche encore). */
const bank = new Map<string, AnimationsFile | null>();
/** Planches importées sur cet appareil, par personnage puis par planche. */
const imported = new Map<string, Map<string, ImportedSheet>>();
let charId = '';
let current: SheetSpec | null = null;
let previewTimer: ReturnType<typeof setInterval> | undefined;

const selected = (): Character => characterById(charId) ?? roster[0]!;
const localOf = (id: string) => imported.get(id) ?? new Map<string, ImportedSheet>();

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
  return file;
}

/** La planche à montrer : celle importée ici, sinon celle de la banque. */
function sheetSource(id: string, sheetId: string): { src: string; entry: SheetEntry; local: boolean } | null {
  const local = localOf(id).get(sheetId);
  if (local) return { src: URL.createObjectURL(local.blob), entry: local.entry, local: true };
  const entry = bank.get(id)?.sheets[sheetId];
  return entry ? { src: `${DIR}${id}/${entry.file}`, entry, local: false } : null;
}

function card(char: Character, sheet: SheetSpec): string {
  const source = sheetSource(char.id, sheet.id);
  const state = source ? (source.local ? '✎ À ENVOYER' : '✓') : `${sheet.rows.length} ligne(s)`;
  const thumb = source
    ? `<img src="${source.src}" alt="" loading="lazy" />`
    : `<span class="mmEmpty" style="--c:${char.color}">${sheet.priority}</span>`;
  return `<button class="nav card ${source ? 'ok' : 'miss'} anCard" data-sheet="${sheet.id}">
      ${thumb}<span class="cl">${escapeHtml(sheet.label)}</span><span class="badge">${escapeHtml(state)}</span>
    </button>`;
}

function renderList(): void {
  const char = selected();
  const sheets = sheetsFor(char);
  const groups = ([1, 2, 3] as const).map((p) => {
    const list = sheets.filter((s) => s.priority === p);
    const families = [...new Set(list.map((s) => s.family))];
    return `<h3>${PRIORITY_LABELS[p]}</h3>${families
      .map(
        (f) =>
          `<h4>${FAMILY_LABELS[f]}</h4><div class="propGrid">${list
            .filter((s) => s.family === f)
            .map((s) => card(char, s))
            .join('')}</div>`,
      )
      .join('')}`;
  });
  const done = sheets.filter((s) => sheetSource(char.id, s.id)).length;
  $('#anList').innerHTML =
    `<p class="note">${escapeHtml(char.name)} : ${done} / ${sheets.length} planches</p>${groups.join('')}`;
  $('#anExport').textContent = `EXPORTER CE PERSONNAGE (${localOf(char.id).size})`;
  showBench(sheets.map((s) => sheetSource(char.id, s.id)).filter((s) => s !== null));
}

function rowsHtml(sheet: SheetSpec): string {
  return `<ol class="anRows">${sheet.rows
    .map(
      (row) =>
        `<li>${row.map((s) => `<b>${escapeHtml(s.label)}</b> · ${s.frames} images${s.loop ? ' · boucle' : ''}`).join(' &nbsp;+&nbsp; ')}</li>`,
    )
    .join('')}</ol>`;
}

function showDetail(sheet: SheetSpec): void {
  const char = selected();
  current = sheet;
  const source = sheetSource(char.id, sheet.id);
  const warnings = localOf(char.id).get(sheet.id)?.warnings ?? [];
  $('#anDetail').innerHTML =
    `<h3>${escapeHtml(sheet.label)} <small>${FAMILY_LABELS[sheet.family]} · ${PRIORITY_LABELS[sheet.priority]}</small></h3>` +
    `<p class="note">${escapeHtml(sheet.use)}</p>${rowsHtml(sheet)}` +
    `<div class="row"><button class="nav sm" id="anCopy">COPIER LE PROMPT</button>` +
    `<a class="nav sm alt" href="characters/${char.id}/idle.webp" download="${char.id}-garde.webp" target="_blank">IMAGE DE GARDE</a>` +
    `<label class="nav sm alt">IMPORTER<input type="file" accept="image/*" id="anImport" hidden /></label>` +
    `<button class="nav sm alt" id="anClose">FERMER</button></div>` +
    warnings.map((w) => `<p class="note anWarn">⚠ ${escapeHtml(w)}</p>`).join('') +
    (source ? `<canvas id="anPreview"></canvas>` : '');
  $('#anDetail').classList.remove('hidden');
  if (source) void startPreview(source.src, source.entry);
}

/** Aperçu : toutes les animations de la planche jouent côte à côte, chacune à sa vitesse. */
async function startPreview(src: string, entry: SheetEntry): Promise<void> {
  clearInterval(previewTimer);
  const image = new Image();
  image.src = src;
  await image.decode().catch(() => {});
  const canvas = document.querySelector<HTMLCanvasElement>('#anPreview');
  if (!canvas) return;
  const scale = Math.min(1, 140 / entry.frameHeight);
  const cellW = entry.frameWidth * scale;
  canvas.width = Math.ceil(cellW * entry.animations.length);
  canvas.height = Math.ceil(entry.frameHeight * scale) + 16;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const start = performance.now();
  previewTimer = setInterval(() => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const t = (performance.now() - start) / 1000;
    entry.animations.forEach((a, i) => {
      const n = Math.floor(t * a.fps);
      const frame = a.loop ? n % a.frames : Math.min(n % (a.frames + 6), a.frames - 1);
      drawFrame(ctx, image, entry, a.row, frame, i * cellW, 0, scale);
      ctx.fillStyle = '#fff';
      ctx.font = '10px monospace';
      ctx.fillText(a.label.slice(0, 18), i * cellW + 2, canvas.height - 4);
    });
  }, 1000 / 30);
}

async function importFile(file: File): Promise<void> {
  const char = selected();
  if (!current) return;
  try {
    const result = await importSheet(file, current, char.styleId);
    if (!imported.has(char.id)) imported.set(char.id, new Map());
    imported.get(char.id)!.set(current.id, result);
    toast(result.warnings.length ? 'Planche importée, à vérifier' : 'Planche importée');
  } catch (error) {
    toast(error instanceof Error ? error.message : 'Image illisible');
  }
  showDetail(current);
  renderList();
}

/** Fichiers d'un personnage : sa fiche (banque + planches importées) et les images importées. */
async function characterFiles(id: string): Promise<ZipFile[]> {
  const local = localOf(id);
  if (!local.size) return [];
  const base = bank.get(id) ?? { id, sheets: {} };
  const sheets = { ...base.sheets };
  const files: ZipFile[] = [];
  for (const [sheetId, { blob, entry }] of local) {
    sheets[sheetId] = entry;
    files.push({ name: `${id}/${entry.file}`, data: new Uint8Array(await blob.arrayBuffer()) });
  }
  const json = `${JSON.stringify({ id, sheets }, null, 2)}\n`;
  files.push({ name: `${id}/animations.json`, data: new TextEncoder().encode(json) });
  return files;
}

async function exportCharacters(ids: string[], name: string): Promise<void> {
  const files = (await Promise.all(ids.map(characterFiles))).flat();
  if (!files.length) return toast('Rien à exporter : importe d’abord une planche');
  downloadZip(files, name);
}

export function initAnimations(): void {
  initBench();
  on(
    '#anSel',
    () => {
      charId = $<HTMLSelectElement>('#anSel').value;
      $('#anDetail').classList.add('hidden');
      void loadBank(charId).then(renderList);
    },
    'change',
  );
  on('#anList', (event) => {
    const id = (event.target as HTMLElement).closest<HTMLElement>('[data-sheet]')?.dataset.sheet;
    const sheet = id && sheetById(selected(), id);
    if (sheet) {
      showDetail(sheet);
      $('#anDetail').scrollIntoView({ behavior: 'smooth' });
    }
  });
  on('#anDetail', (event) => {
    const target = event.target as HTMLElement;
    if (target.id === 'anClose') {
      clearInterval(previewTimer);
      $('#anDetail').classList.add('hidden');
    }
    if (target.id === 'anCopy' && current)
      void copyText(
        buildSheetPrompt(selected(), current),
        'Prompt copié : joins l’image de garde du personnage',
      );
  });
  $('#anDetail').addEventListener('change', (event) => {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) void importFile(file);
  });
  on('#anExport', () => void exportCharacters([selected().id], `animations-${selected().id}.zip`));
  on(
    '#anExportAll',
    () =>
      void exportCharacters([...imported.keys()], `animations-${new Date().toISOString().slice(0, 10)}.zip`),
  );
}

/** Ouvre l'onglet : la liste des personnages, puis les planches du premier (ou du dernier choisi). */
export async function openAnimations(): Promise<void> {
  const select = $<HTMLSelectElement>('#anSel');
  select.innerHTML = roster.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
  charId = characterById(charId)?.id ?? roster[0]?.id ?? '';
  select.value = charId;
  await loadBank(charId);
  renderList();
}
