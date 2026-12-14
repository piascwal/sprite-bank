/* Onglet d'une collection d'éléments à variantes (monde des multimon, quartiers isométriques) : la liste
   des éléments, et pour chaque variante son image (ou l'emplacement vide), son prompt à copier, l'import
   d'une image générée, ou d'une planche qui les montre toutes (découpée en cases). Les images importées restent en mémoire jusqu'à l'export (.zip de l'élément, à
   déposer dans le dossier de la collection). */
import { downloadZip } from '../assets/character-files';
import { loadImage, removeMagentaBackground } from '../assets/chroma-key';
import { gridCells } from '../assets/grid-cut';
import { encodeImage, extensionOf, toCanvas } from '../assets/image-codec';
import type { ZipFile } from '../assets/zip';
import { escapeHtml } from '../core/text';
import { $, copyText, on, toast } from './dom';

/** Ce que l'onglet lit d'une fiche (element.json). */
export interface CollectionElement {
  id: string;
  name: string;
  category: string;
  use: string;
  look: string;
  variants: { name: string; change?: string; file?: string }[];
}

export interface CollectionConfig<E extends CollectionElement> {
  /** Préfixe des identifiants HTML (unique par onglet). */
  key: string;
  /** Identifiant de l'écran (#s-<screen>). */
  screen: string;
  /** Dossier de la collection, avec la barre finale. */
  dir: string;
  title: string;
  help: string;
  color: string;
  prompt: (element: E, index: number) => string;
  fileName: (index: number, ext: string) => string;
  /** Titre du groupe d'un élément (les éléments sont rangés par groupe, dans l'ordre de l'index). */
  group?: (element: E) => string;
  /** Toutes les variantes sur une seule planche : son prompt et sa grille. */
  sheet?: {
    prompt: (element: E) => string;
    layout: (element: E) => { cols: number; rows: number };
    /** Case de la planche où se trouve une variante (par défaut : la n-ième), et si on la recadre. */
    cell?: (element: E, index: number) => { cell: number; crop: boolean };
  };
}

async function fetchJson<T>(url: string): Promise<T | null> {
  try {
    const response = await fetch(url, { cache: 'no-cache' });
    return response.ok ? ((await response.json()) as T) : null;
  } catch {
    return null;
  }
}

/** L'onglet d'une collection : son HTML, puis `init()` une fois dans la page, et `open()` à chaque ouverture. */
export class CollectionTab<E extends CollectionElement> {
  private elements: E[] = [];
  /** Images importées sur cet appareil, par élément puis par variante. */
  private readonly imported = new Map<string, Map<number, Blob>>();
  private current: E | null = null;

  constructor(private readonly cfg: CollectionConfig<E>) {}

  private id(name: string): string {
    return `${this.cfg.key}${name}`;
  }

  private localImages(e: E): Map<number, Blob> {
    return this.imported.get(e.id) ?? new Map<number, Blob>();
  }

  private countReady(e: E): number {
    return e.variants.filter((v, i) => v.file || this.localImages(e).has(i)).length;
  }

  private thumb(e: E, index: number): string {
    const blob = this.localImages(e).get(index);
    const file = e.variants[index]?.file;
    const src = blob ? URL.createObjectURL(blob) : file ? `${this.cfg.dir}${e.id}/${file}` : null;
    return src
      ? `<img src="${src}" alt="" loading="lazy" />`
      : `<span class="mmEmpty" style="--c:${this.cfg.color}">${index + 1}</span>`;
  }

  private card(e: E): string {
    const ready = this.countReady(e);
    return `<button class="nav card ${ready === e.variants.length ? 'ok' : 'miss'} mmCard" data-el="${escapeHtml(e.id)}">
        ${this.thumb(e, 0)}
        <span class="cl">${escapeHtml(e.name)}</span>
        <span class="badge">${escapeHtml(e.category)} · ${ready} / ${e.variants.length}</span>
      </button>`;
  }

  private renderList(): void {
    const groups = new Map<string, E[]>();
    for (const e of this.elements) {
      const name = this.cfg.group?.(e) ?? '';
      groups.set(name, [...(groups.get(name) ?? []), e]);
    }
    $(`#${this.id('List')}`).innerHTML = this.elements.length
      ? [...groups]
          .map(
            ([name, list]) =>
              (name ? `<h3>${escapeHtml(name)}</h3>` : '') +
              `<div class="propGrid">${list.map((e) => this.card(e)).join('')}</div>`,
          )
          .join('')
      : 'Aucun élément dans la banque.';
  }

  private variantRow(e: E, index: number): string {
    const v = e.variants[index]!;
    const local = this.localImages(e).has(index) ? ' <b class="mmNew">✎ À ENVOYER</b>' : '';
    return `<div class="mmStage">
        <div class="mmThumb">${this.thumb(e, index)}</div>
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

  /** Le bloc « planche complète », pour un élément à plusieurs variantes. */
  private sheetRow(e: E): string {
    if (!this.cfg.sheet || e.variants.length < 2) return '';
    return `<div class="mmStage">
        <div class="mmInfo">
          <b>Planche complète : les ${e.variants.length} versions sur une seule image</b>
          <small>Une seule génération ; l'atelier la découpe et range chaque case dans son emplacement.</small>
          <div class="row">
            <button class="nav sm" data-copy-sheet="1">COPIER LE PROMPT DE LA PLANCHE</button>
            <label class="nav sm alt">IMPORTER LA PLANCHE<input type="file" accept="image/*" data-import-sheet="1" hidden /></label>
          </div>
        </div>
      </div>`;
  }

  private showDetail(e: E): void {
    this.current = e;
    const detail = $(`#${this.id('Detail')}`);
    detail.innerHTML =
      `<h3>${escapeHtml(e.name)} <small>${escapeHtml(e.category)}</small></h3>` +
      `<p class="note">${escapeHtml(e.use)}</p>` +
      this.sheetRow(e) +
      e.variants.map((_, i) => this.variantRow(e, i)).join('') +
      `<div class="row"><button class="nav sm" id="${this.id('Export')}">EXPORTER (${this.localImages(e).size})</button>` +
      `<button class="nav sm alt" id="${this.id('Close')}">FERMER</button></div>`;
    detail.classList.remove('hidden');
  }

  private async importVariant(e: E, index: number, file: File): Promise<void> {
    const url = URL.createObjectURL(file);
    try {
      const canvas = removeMagentaBackground(await loadImage(url));
      this.store(e, index, await encodeImage(canvas, 'sprite'));
      toast(`${e.variants[index]!.name} importé`);
    } catch {
      toast('Image illisible');
    } finally {
      URL.revokeObjectURL(url);
    }
    this.showDetail(e);
    this.renderList();
  }

  private store(e: E, index: number, blob: Blob): void {
    if (!this.imported.has(e.id)) this.imported.set(e.id, new Map());
    this.imported.get(e.id)!.set(index, blob);
  }

  /** Découpe une planche en cases : chacune, détourée, devient l'image de sa variante. */
  private async importSheet(e: E, file: File): Promise<void> {
    const layout = this.cfg.sheet?.layout(e);
    const url = URL.createObjectURL(file);
    try {
      if (!layout) return;
      const whole = toCanvas(await loadImage(url));
      const ctx = whole.getContext('2d', { willReadFrequently: true })!;
      const { data } = ctx.getImageData(0, 0, whole.width, whole.height);
      const cells = gridCells(data, whole.width, whole.height, layout.cols, layout.rows);
      for (let i = 0; i < e.variants.length; i++) {
        const place = this.cfg.sheet?.cell?.(e, i) ?? { cell: i, crop: true };
        const c = cells[place.cell];
        if (!c) continue;
        const cell = document.createElement('canvas');
        cell.width = c.x1 - c.x0;
        cell.height = c.y1 - c.y0;
        cell
          .getContext('2d')!
          .drawImage(whole, c.x0, c.y0, cell.width, cell.height, 0, 0, cell.width, cell.height);
        this.store(e, i, await encodeImage(removeMagentaBackground(cell, undefined, place.crop), 'sprite'));
      }
      toast(`Planche découpée : ${e.variants.length} images`);
    } catch {
      toast('Planche illisible');
    } finally {
      URL.revokeObjectURL(url);
    }
    this.showDetail(e);
    this.renderList();
  }

  /** Le .zip d'un élément : ses nouvelles images et sa fiche qui les cite. */
  private async exportElement(e: E): Promise<void> {
    const local = this.localImages(e);
    if (!local.size) return toast('Rien à exporter : importe d’abord une image');
    const files: ZipFile[] = [];
    const variants = e.variants.map((v) => ({ ...v }));
    for (const [index, blob] of local) {
      const name = this.cfg.fileName(index, extensionOf(blob));
      variants[index]!.file = name;
      files.push({ name: `${e.id}/${name}`, data: new Uint8Array(await blob.arrayBuffer()) });
    }
    const json = `${JSON.stringify({ ...e, variants }, null, 2)}\n`;
    files.push({ name: `${e.id}/element.json`, data: new TextEncoder().encode(json) });
    downloadZip(files, `${this.cfg.screen}-${e.id}.zip`);
  }

  private onDetailClick(target: HTMLElement): void {
    const e = this.current;
    if (!e) return;
    if (target.id === this.id('Close')) $(`#${this.id('Detail')}`).classList.add('hidden');
    if (target.id === this.id('Export')) void this.exportElement(e);
    if (target.dataset.copySheet && this.cfg.sheet)
      void copyText(this.cfg.sheet.prompt(e), 'Prompt de la planche copié : colle-le dans ton IA d’images');
    const copy = target.dataset.copy;
    if (copy !== undefined)
      void copyText(this.cfg.prompt(e, Number(copy)), 'Prompt copié : colle-le dans ton IA d’images');
  }

  init(): void {
    on(`#${this.id('List')}`, (event) => {
      const button = (event.target as HTMLElement).closest<HTMLElement>('[data-el]');
      const e = this.elements.find((x) => x.id === button?.dataset.el);
      if (!e) return;
      this.showDetail(e);
      $(`#${this.id('Detail')}`).scrollIntoView({ behavior: 'smooth' });
    });
    on(`#${this.id('Detail')}`, (event) => this.onDetailClick(event.target as HTMLElement));
    $(`#${this.id('Detail')}`).addEventListener('change', (event) => {
      const input = event.target as HTMLInputElement;
      const file = input.files?.[0];
      if (this.current && file && input.dataset.importSheet) void this.importSheet(this.current, file);
      else if (this.current && file && input.dataset.import !== undefined)
        void this.importVariant(this.current, Number(input.dataset.import), file);
    });
  }

  /** Les fiches ne sont lues qu'à la première ouverture. */
  async open(): Promise<void> {
    if (this.elements.length) return;
    const ids = (await fetchJson<string[]>(`${this.cfg.dir}index.json`)) ?? [];
    const all: (E | null)[] = await Promise.all(
      ids.map((x) => fetchJson<E>(`${this.cfg.dir}${x}/element.json`)),
    );
    this.elements = all.filter((e): e is E => e !== null);
    this.renderList();
  }

  get html(): string {
    const { screen, title, help } = this.cfg;
    return `
  <div class="screen panel" id="s-${screen}">
    <div class="bar"><h2>${title}</h2></div>
    <div class="scroll">
      <details class="help"><summary>Comment générer les éléments</summary>${help}</details>
      <div id="${this.id('Detail')}" class="hidden"></div>
      <div id="${this.id('List')}">Chargement…</div>
    </div>
  </div>`;
  }
}
