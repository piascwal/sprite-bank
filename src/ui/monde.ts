/* Onglet « Monde » de l'atelier : ce qui entoure les multimon dans les jeux (dresseur, gardiens de zone,
   badges, œuf, coffre), dans monde-multimon/. Pour chaque variante : son image (ou l'emplacement vide), son
   prompt à copier, l'import d'une image générée. Les images importées restent en mémoire jusqu'à l'export
   (.zip à déposer dans monde-multimon/). */
import { downloadZip } from '../assets/character-files';
import { loadImage, removeMagentaBackground } from '../assets/chroma-key';
import { encodeImage, extensionOf } from '../assets/image-codec';
import type { ZipFile } from '../assets/zip';
import { escapeHtml } from '../core/text';
import { buildElementPrompt, variantFileName, type MondeElement } from '../catalog/monde';
import { $, copyText, on, toast } from './dom';

const DIR = 'monde-multimon/';

export const MONDE_HTML = `
  <div class="screen panel" id="s-monde">
    <div class="bar"><h2>MONDE DES MULTIMON</h2></div>
    <div class="scroll">
      <details class="help"><summary>Comment générer les éléments</summary>
        <p>Le dresseur, les gardiens de zone, les badges, l'œuf et le coffre de l'Aventure. La 1re variante
        de chaque élément a le prompt complet ; pour les suivantes, <b>joins l'image de la 1re</b>.</p>
        <p>Importe chaque image dans son emplacement (le fond magenta est retiré), puis <b>Exporter</b> : le
        .zip se dépose dans <code>monde-multimon/</code> de la banque.</p>
      </details>
      <div id="mdDetail" class="hidden"></div>
      <div id="mdList">Chargement…</div>
    </div>
  </div>`;

let elements: MondeElement[] = [];
/** Images importées sur cet appareil, par élément puis par variante. */
const imported = new Map<string, Map<number, Blob>>();
let current: MondeElement | null = null;

async function fetchJson<T>(url: string): Promise<T | null> {
  try {
    const response = await fetch(url, { cache: 'no-cache' });
    return response.ok ? ((await response.json()) as T) : null;
  } catch {
    return null;
  }
}

async function loadElements(): Promise<MondeElement[]> {
  const ids = (await fetchJson<string[]>(`${DIR}index.json`)) ?? [];
  const all = await Promise.all(ids.map((id) => fetchJson<MondeElement>(`${DIR}${id}/element.json`)));
  return all.filter((e): e is MondeElement => !!e);
}

const localImages = (e: MondeElement) => imported.get(e.id) ?? new Map<number, Blob>();

function variantImage(e: MondeElement, index: number): string | null {
  const blob = localImages(e).get(index);
  if (blob) return URL.createObjectURL(blob);
  const file = e.variants[index]?.file;
  return file ? `${DIR}${e.id}/${file}` : null;
}

const countReady = (e: MondeElement) => e.variants.filter((v, i) => v.file || localImages(e).has(i)).length;

function thumb(e: MondeElement, index: number): string {
  const src = variantImage(e, index);
  return src
    ? `<img src="${src}" alt="" loading="lazy" />`
    : `<span class="mmEmpty" style="--c:#b967ff">${index + 1}</span>`;
}

function card(e: MondeElement): string {
  const ready = countReady(e);
  return `<button class="nav card ${ready === e.variants.length ? 'ok' : 'miss'} mmCard" data-el="${escapeHtml(e.id)}">
      ${thumb(e, 0)}
      <span class="cl">${escapeHtml(e.name)}</span>
      <span class="badge">${escapeHtml(e.category)} · ${ready} / ${e.variants.length}</span>
    </button>`;
}

function renderList(): void {
  $('#mdList').innerHTML = elements.length
    ? `<div class="propGrid">${elements.map(card).join('')}</div>`
    : 'Aucun élément dans la banque.';
}

function variantRow(e: MondeElement, index: number): string {
  const v = e.variants[index]!;
  const local = localImages(e).has(index) ? ' <b class="mmNew">✎ À ENVOYER</b>' : '';
  return `<div class="mmStage">
      <div class="mmThumb">${thumb(e, index)}</div>
      <div class="mmInfo">
        <b>${index + 1}. ${escapeHtml(v.name)}</b>${local}
        <small>${escapeHtml(v.change ?? e.look)}</small>
        <div class="row">
          <button class="nav sm" data-copy="${index}">COPIER LE PROMPT</button>
          <label class="nav sm alt">IMPORTER<input type="file" accept="image/*" data-import="${index}" hidden /></label>
        </div>
      </div>
    </div>`;
}

function showDetail(e: MondeElement): void {
  current = e;
  $('#mdDetail').innerHTML =
    `<h3>${escapeHtml(e.name)} <small>${escapeHtml(e.category)}</small></h3>` +
    `<p class="note">${escapeHtml(e.use)}</p>` +
    e.variants.map((_, i) => variantRow(e, i)).join('') +
    `<div class="row"><button class="nav sm" id="mdExport">EXPORTER (${localImages(e).size})</button>` +
    `<button class="nav sm alt" id="mdClose">FERMER</button></div>`;
  $('#mdDetail').classList.remove('hidden');
}

async function importVariant(e: MondeElement, index: number, file: File): Promise<void> {
  const url = URL.createObjectURL(file);
  try {
    const canvas = removeMagentaBackground(await loadImage(url));
    const blob = await encodeImage(canvas, 'sprite');
    if (!imported.has(e.id)) imported.set(e.id, new Map());
    imported.get(e.id)!.set(index, blob);
    toast(`${e.variants[index]!.name} importé`);
  } catch {
    toast('Image illisible');
  } finally {
    URL.revokeObjectURL(url);
  }
  showDetail(e);
  renderList();
}

/** Le .zip d'un élément : ses nouvelles images et sa fiche qui les cite. */
async function exportElement(e: MondeElement): Promise<void> {
  const local = localImages(e);
  if (!local.size) return toast('Rien à exporter : importe d’abord une image');
  const files: ZipFile[] = [];
  const variants = e.variants.map((v) => ({ ...v }));
  for (const [index, blob] of local) {
    const name = variantFileName(index, extensionOf(blob));
    variants[index]!.file = name;
    files.push({ name: `${e.id}/${name}`, data: new Uint8Array(await blob.arrayBuffer()) });
  }
  const json = `${JSON.stringify({ ...e, variants }, null, 2)}\n`;
  files.push({ name: `${e.id}/element.json`, data: new TextEncoder().encode(json) });
  downloadZip(files, `monde-${e.id}.zip`);
}

export function initMonde(): void {
  on('#mdList', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLElement>('[data-el]');
    const e = elements.find((x) => x.id === button?.dataset.el);
    if (e) {
      showDetail(e);
      $('#mdDetail').scrollIntoView({ behavior: 'smooth' });
    }
  });
  on('#mdDetail', (event) => {
    const target = event.target as HTMLElement;
    if (!current) return;
    if (target.id === 'mdClose') $('#mdDetail').classList.add('hidden');
    if (target.id === 'mdExport') void exportElement(current);
    const copy = target.dataset.copy;
    if (copy !== undefined)
      void copyText(
        buildElementPrompt(current, Number(copy)),
        'Prompt copié : colle-le dans ton IA d’images',
      );
  });
  $('#mdDetail').addEventListener('change', (event) => {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (current && file && input.dataset.import !== undefined)
      void importVariant(current, Number(input.dataset.import), file);
  });
}

/** Ouvre l'onglet (les fiches ne sont lues qu'à la première ouverture). */
export async function openMonde(): Promise<void> {
  if (!elements.length) {
    elements = await loadElements();
    renderList();
  }
}
