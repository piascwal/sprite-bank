/* Onglet « Multimon » de l'atelier : les créatures compagnons et leurs évolutions (multimons/). Pour chaque
   évolution : son image (ou l'emplacement vide), son prompt à copier, l'import d'une image générée. Les
   images importées restent sur l'appareil (IndexedDB) jusqu'à l'export (.zip à déposer dans multimons/). */
import { downloadZip } from '../assets/character-files';
import { loadImage, removeMagentaBackground } from '../assets/chroma-key';
import { encodeImage, extensionOf } from '../assets/image-codec';
import type { ExportSource } from '../assets/export-sources';
import type { ZipFile } from '../assets/zip';
import { escapeHtml } from '../core/text';
import { buildMultimonPrompt, stageFileName, type Multimon } from '../catalog/multimons';
import { CollectionStore } from './collection-store';
import { $, copyText, on, toast } from './dom';

const DIR = 'multimons/';

export const MULTIMONS_HTML = `
  <div class="screen panel" id="s-multimons">
    <div class="bar"><h2>MULTIMON</h2></div>
    <div class="scroll">
      <details class="help"><summary>Comment générer les évolutions</summary>
        <p>Chaque multimon a 12 évolutions, du bébé tout mignon à la forme ultime. Le prompt de
        l'évolution 1 donne la définition complète (style, identité, fond, format).</p>
        <p>Les suivants sont courts : <b>joins l'image de l'évolution précédente</b> et le prompt dit
        seulement ce qu'elle gagne. Pas d'aura ni de décor : la puissance vient du personnage et de son
        équipement. Fond transparent (PNG).</p>
        <p>Importe chaque image dans son emplacement, puis <b>Exporter</b> : le .zip se dépose dans
        <code>multimons/</code> de la banque. Les images importées restent sur cet appareil jusqu'à ce que la
        banque les ait.</p>
      </details>
      <div id="mmDetail" class="hidden"></div>
      <div id="mmList">Chargement des multimon…</div>
    </div>
  </div>`;

let multimons: Multimon[] = [];
/** Images importées sur cet appareil, par multimon puis par évolution. */
const imported = new CollectionStore('multimons');
let current: Multimon | null = null;

async function fetchJson<T>(url: string): Promise<T | null> {
  try {
    const response = await fetch(url, { cache: 'no-cache' });
    return response.ok ? ((await response.json()) as T) : null;
  } catch {
    return null;
  }
}

async function loadMultimons(): Promise<Multimon[]> {
  const ids = (await fetchJson<string[]>(`${DIR}index.json`)) ?? [];
  const all = await Promise.all(ids.map((id) => fetchJson<Multimon>(`${DIR}${id}/multimon.json`)));
  return all.filter((m): m is Multimon => !!m);
}

const localImages = (m: Multimon): Map<number, Blob> =>
  new Map([...imported.of(m.id)].map(([i, s]) => [i, s.blob]));

/** Image affichée pour une évolution : importée ici, sinon celle de la banque, sinon rien. */
function stageImage(m: Multimon, index: number): string | null {
  const blob = localImages(m).get(index);
  if (blob) return URL.createObjectURL(blob);
  const file = m.stages[index]?.file;
  return file ? `${DIR}${m.id}/${file}` : null;
}

function countReady(m: Multimon): number {
  return m.stages.filter((s, i) => s.file || localImages(m).has(i)).length;
}

function thumb(m: Multimon, index: number): string {
  const src = stageImage(m, index);
  return src
    ? `<img src="${src}" alt="" loading="lazy" />`
    : `<span class="mmEmpty" style="--c:${m.color}">${index + 1}</span>`;
}

function card(m: Multimon): string {
  const ready = countReady(m);
  return `<button class="nav card ${ready === m.stages.length ? 'ok' : 'miss'} mmCard" data-mm="${escapeHtml(m.id)}">
      ${thumb(m, 0)}
      <span class="cl">${escapeHtml(m.name)}</span>
      <span class="badge">${escapeHtml(m.typeLabel)} · ${ready} / ${m.stages.length}</span>
    </button>`;
}

function renderList(): void {
  $('#mmList').innerHTML = multimons.length
    ? `<div class="propGrid">${multimons.map(card).join('')}</div>`
    : 'Aucun multimon dans la banque.';
}

function stageRow(m: Multimon, index: number): string {
  const stage = m.stages[index]!;
  const local = localImages(m).has(index) ? ' <b class="mmNew">✎ À ENVOYER</b>' : '';
  return `<div class="mmStage">
      <div class="mmThumb">${thumb(m, index)}</div>
      <div class="mmInfo">
        <b>${index + 1}. ${escapeHtml(stage.name)}</b>${local}
        <small>${escapeHtml(stage.look)}</small>
        <div class="row">
          <button class="nav sm" data-copy="${index}">COPIER LE PROMPT</button>
          <label class="nav sm alt">IMPORTER<input type="file" accept="image/*" data-import="${index}" hidden /></label>
        </div>
      </div>
    </div>`;
}

function showDetail(m: Multimon): void {
  current = m;
  $('#mmDetail').innerHTML =
    `<h3 style="color:${m.color}">${escapeHtml(m.name)} <small>type ${escapeHtml(m.typeLabel)}</small></h3>` +
    `<p class="note">${escapeHtml(m.identity)}</p>` +
    m.stages.map((_, i) => stageRow(m, i)).join('') +
    `<div class="row"><button class="nav sm" id="mmExport">EXPORTER (${localImages(m).size})</button>` +
    `<button class="nav sm alt" id="mmClose">FERMER</button></div>`;
  $('#mmDetail').classList.remove('hidden');
}

async function importStage(m: Multimon, index: number, file: File): Promise<void> {
  const url = URL.createObjectURL(file);
  try {
    const canvas = removeMagentaBackground(await loadImage(url));
    const blob = await encodeImage(canvas, 'sprite');
    imported.put(m.id, index, blob);
    toast(`${m.stages[index]!.name} importé`);
  } catch {
    toast('Image illisible');
  } finally {
    URL.revokeObjectURL(url);
  }
  showDetail(m);
  renderList();
}

/** Les fichiers d'un multimon : ses nouvelles images et sa fiche qui les cite. */
async function multimonFiles(m: Multimon): Promise<ZipFile[]> {
  const local = localImages(m);
  const files: ZipFile[] = [];
  const stages = m.stages.map((s) => ({ ...s }));
  for (const [index, blob] of local) {
    const name = stageFileName(index, extensionOf(blob));
    stages[index]!.file = name;
    files.push({ name: `${m.id}/${name}`, data: new Uint8Array(await blob.arrayBuffer()) });
  }
  const json = `${JSON.stringify({ ...m, stages }, null, 2)}\n`;
  files.push({ name: `${m.id}/multimon.json`, data: new TextEncoder().encode(json) });
  return files;
}

/** Le .zip d'un multimon. */
async function exportMultimon(m: Multimon): Promise<void> {
  if (!localImages(m).size) return toast('Rien à exporter : importe d’abord une image');
  downloadZip(await multimonFiles(m), `multimon-${m.id}.zip`);
  imported.markExported(m.id, localImages(m).keys());
}

/** Ce que les multimon ont à envoyer, pour l'export global. */
export const MULTIMONS_EXPORT: ExportSource = {
  dir: DIR,
  title: 'Multimon',
  items: async () => {
    await imported.load();
    if (!imported.size) return [];
    await openMultimons();
    return multimons
      .filter((m) => imported.of(m.id).size)
      .map((m) => {
        const saved = [...imported.of(m.id).values()];
        const exported = saved.every((s) => s.exported);
        const count = exported ? saved.length : saved.filter((s) => !s.exported).length;
        return { id: m.id, label: m.name, detail: 'évolutions', count, exported };
      });
  },
  files: async (ids) =>
    (await Promise.all(multimons.filter((m) => ids.includes(m.id)).map(multimonFiles))).flat(),
  markExported: (ids) => ids.forEach((id) => imported.markExported(id, imported.of(id).keys())),
};

export function initMultimons(): void {
  on('#mmList', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLElement>('[data-mm]');
    const m = multimons.find((x) => x.id === button?.dataset.mm);
    if (m) {
      showDetail(m);
      $('#mmDetail').scrollIntoView({ behavior: 'smooth' });
    }
  });
  on('#mmDetail', (event) => {
    const target = event.target as HTMLElement;
    if (!current) return;
    if (target.id === 'mmClose') $('#mmDetail').classList.add('hidden');
    if (target.id === 'mmExport') void exportMultimon(current);
    const copy = target.dataset.copy;
    if (copy !== undefined)
      void copyText(
        buildMultimonPrompt(current, Number(copy)),
        'Prompt copié : colle-le dans ton IA d’images',
      );
  });
  $('#mmDetail').addEventListener('change', (event) => {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (current && file && input.dataset.import !== undefined)
      void importStage(current, Number(input.dataset.import), file);
  });
}

/** Ouvre l'onglet (les fiches ne sont lues qu'à la première ouverture). */
export async function openMultimons(): Promise<void> {
  if (!multimons.length) {
    multimons = await loadMultimons();
    await imported.load();
    // une image déjà exportée que la banque a reçue n'a plus à rester sur l'appareil
    for (const m of multimons)
      for (const [index, saved] of imported.of(m.id))
        if (saved.exported && m.stages[index]?.file) imported.forget(m.id, index);
    renderList();
  }
}
