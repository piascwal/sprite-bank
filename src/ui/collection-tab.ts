/* Onglet d'une collection d'éléments à variantes (monde des multimon, quartiers isométriques) : la liste
   des éléments, et pour chaque variante son image (ou l'emplacement vide), son prompt à copier, l'import
   d'une image générée, ou d'une planche qui les montre toutes (découpée en cases), voire d'une planche de
   tout un groupe (un quartier entier). Les images importées restent sur l'appareil jusqu'à l'export (.zip
   d'un élément, ou export groupé de tout ce qui n'est pas encore parti), à déposer dans la collection. */
import { downloadZip } from '../assets/character-files';
import { loadImage, removeMagentaBackground } from '../assets/chroma-key';
import { gridCells, isBackground } from '../assets/grid-cut';
import { encodeImage, extensionOf, toCanvas } from '../assets/image-codec';
import type { ExportSource } from '../assets/export-sources';
import type { ZipFile } from '../assets/zip';
import { escapeHtml } from '../core/text';
import { CollectionStore } from './collection-store';
import { closeSheet, openSheet, sheetOpen } from './bottom-sheet';
import { $, copyText, on, toast } from './dom';
import { icon } from './icons';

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
  /** Autres groupes où l'élément apparaît aussi (ex. les attaques d'un héros, aussi dans son quartier). */
  alsoIn?: (element: E) => string[];
  /** Toutes les variantes sur une seule planche : son prompt et sa grille. */
  sheet?: {
    prompt: (element: E) => string;
    layout: (element: E) => { cols: number; rows: number };
    /** Case de la planche où se trouve une variante (par défaut : la n-ième), et si on la recadre. */
    cell?: (element: E, index: number) => { cell: number; crop: boolean };
  };
  /** Éléments montrés par cet écran (par défaut : tous). */
  filter?: (element: E) => boolean;
  /** Écran inclus dans un autre (fiche du héros) plutôt qu'un onglet à lui. */
  embedded?: boolean;
  /** Tout un groupe sur une ou plusieurs planches : une ligne par élément, une colonne par variante. */
  groupSheet?: {
    /** Les planches du groupe : les éléments de chacune. */
    sheets: (elements: readonly E[]) => E[][];
    label: (members: readonly E[]) => string;
    prompt: (members: readonly E[]) => string;
    layout: (members: readonly E[]) => { cols: number; rows: number };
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

const loaded = new Map<string, Promise<CollectionElement[]>>();

/** Les fiches d'une collection, lues une seule fois pour tous ses écrans. */
function loadElements(dir: string): Promise<CollectionElement[]> {
  let all = loaded.get(dir);
  if (!all) {
    all = (async () => {
      const ids = (await fetchJson<string[]>(`${dir}index.json`)) ?? [];
      const list = await Promise.all(ids.map((x) => fetchJson<CollectionElement>(`${dir}${x}/element.json`)));
      const found = list.filter((e): e is CollectionElement => e !== null);
      // banque injoignable : on retentera à la prochaine ouverture
      if (!found.length) loaded.delete(dir);
      return found;
    })();
    loaded.set(dir, all);
  }
  return all;
}

/** Dans la fiche d'un héros, « QG (le festival de glisse) » se lit « QG » : le lieu est le même partout. */
const shortName = (name: string): string => name.replace(/ \([^)]*\)/, '');

/** L'onglet d'une collection : son HTML, puis `init()` une fois dans la page, et `open()` à chaque ouverture. */
export class CollectionTab<E extends CollectionElement> {
  private elements: E[] = [];
  /** Images importées sur cet appareil, par élément puis par variante. */
  private readonly imported: CollectionStore;
  private current: E | null = null;
  /** Fiche d'un héros : voir ce qui existe, ou ce qui manque (les planches de groupe ne servent qu'à créer). */
  private mode: 'voir' | 'creer' = 'creer';
  /** Les éléments de chaque groupe qui vont sur sa planche commune. */
  private readonly groupMembers = new Map<string, E[]>();

  constructor(private readonly cfg: CollectionConfig<E>) {
    this.imported = CollectionStore.for(cfg.screen);
  }

  private id(name: string): string {
    return `${this.cfg.key}${name}`;
  }

  private localImages(e: E): Map<number, Blob> {
    return new Map([...this.imported.of(e.id)].map(([i, s]) => [i, s.blob]));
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
    return `<button class="card${ready ? '' : ' miss'}" data-el="${escapeHtml(e.id)}">
        ${this.thumb(e, 0)}
        <span class="cl">${escapeHtml(this.cfg.embedded ? shortName(e.name) : e.name)}</span>
        <small>${ready} / ${e.variants.length}</small>
      </button>`;
  }

  /** Les éléments de cet écran (filtre de la configuration, ou celui du héros ouvert). */
  private visible(): E[] {
    const keep = this.cfg.filter;
    return keep ? this.elements.filter(keep) : this.elements;
  }

  /** Change les éléments montrés (fiche du héros) et redessine la liste. */
  async show(filter: (element: E) => boolean, mode: 'voir' | 'creer'): Promise<void> {
    await this.open();
    // « voir » : ce qui a au moins une image ; « à créer » : ce à quoi il en manque
    this.cfg.filter = (e) =>
      filter(e) && (mode === 'voir' ? this.countReady(e) > 0 : this.countReady(e) < e.variants.length);
    this.mode = mode;
    this.renderList();
  }

  /** Variantes demandées, prêtes (banque ou appareil) et en attente d'export, pour ces éléments. */
  async stats(keep: (element: E) => boolean): Promise<{ total: number; ready: number; pending: number }> {
    await this.open();
    let total = 0;
    let ready = 0;
    let pending = 0;
    for (const e of this.elements.filter(keep)) {
      total += e.variants.length;
      ready += this.countReady(e);
      pending += [...this.imported.of(e.id).values()].filter((x) => !x.exported).length;
    }
    return { total, ready, pending };
  }

  private renderList(): void {
    const list = document.querySelector(`#${this.id('List')}`);
    if (!list) return;
    const groups = new Map<string, E[]>();
    for (const e of this.visible()) {
      for (const name of [this.cfg.group?.(e) ?? '', ...(this.cfg.alsoIn?.(e) ?? [])])
        groups.set(name, [...(groups.get(name) ?? []), e]);
    }
    this.groupMembers.clear();
    list.innerHTML = this.visible().length
      ? [...groups]
          .map(
            ([name, list]) =>
              (name ? `<h3 class="secTitle">${escapeHtml(name)} <small>${list.length}</small></h3>` : '') +
              this.groupSheetRow(name, list) +
              `<div class="grid">${list.map((e) => this.card(e)).join('')}</div>`,
          )
          .join('')
      : `<p class="empty">${this.cfg.embedded ? (this.mode === 'voir' ? 'Rien pour l’instant.' : 'Rien à créer ici.') : 'Aucun élément dans la banque.'}</p>`;
    this.renderBulk();
  }

  /** Les blocs « planche du groupe » : tous ses éléments et leurs variantes sur une ou plusieurs images. */
  private groupSheetRow(name: string, list: E[]): string {
    if (this.mode === 'voir') return '';
    const sheets = (this.cfg.groupSheet?.sheets(list) ?? []).filter((m) => m.length >= 2);
    return sheets
      .map((members, k) => {
        const key = escapeHtml(`${name}|${k}`);
        this.groupMembers.set(`${name}|${k}`, members);
        const n = members.reduce((sum, e) => sum + e.variants.length, 0);
        const part = sheets.length > 1 ? ` (${k + 1}/${sheets.length})` : '';
        const label = escapeHtml(this.cfg.groupSheet?.label(members) ?? '');
        return `<div class="todo"><div>
        <b>${label} et leurs ${n} versions sur une seule image${part}</b>
        <small>${escapeHtml(members.map((e) => e.name).join(', '))} : une ligne par élément ; l'atelier découpe la planche et range chaque case.</small></div>
        <div class="row">
          <button class="nav sm" data-group-copy="${key}">Copier le prompt de la planche</button>
          <label class="nav sm alt">Importer la planche<input type="file" accept="image/*" data-group-import="${key}" hidden /></label>
        </div></div>`;
      })
      .join('');
  }

  /** Le bouton d'export groupé, avec le nombre d'images pas encore exportées. */
  private renderBulk(): void {
    let n = 0;
    for (const indexes of this.imported.pending().values()) n += indexes.length;
    const button = $(`#${this.id('Bulk')}`);
    button.textContent = `Export groupé (${n})`;
    button.classList.toggle('hidden', n === 0);
  }

  private variantRow(e: E, index: number): string {
    const v = e.variants[index]!;
    const local = this.localImages(e).has(index) ? ' <b class="mmNew">✎ À envoyer</b>' : '';
    return `<div class="mmStage">
        <div class="mmThumb">${this.thumb(e, index)}</div>
        <div class="mmInfo">
          <b>${index + 1}. ${escapeHtml(v.name)}</b>${local}
          <small>${escapeHtml(v.change ?? e.look)}</small>
          <div class="row">
            <button class="nav sm" data-copy="${index}">Copier le prompt</button>
            <label class="nav sm alt">Importer<input type="file" accept="image/*" data-import="${index}" hidden /></label>
          </div>
        </div>
      </div>`;
  }

  /** Le bloc « planche complète », pour un élément à plusieurs variantes. */
  private sheetRow(e: E): string {
    if (!this.cfg.sheet || e.variants.length < 2) return '';
    return `<div class="todo"><div>
          <b>Planche complète : les ${e.variants.length} versions sur une seule image</b>
          <small>Une seule génération ; l'atelier la découpe et range chaque case dans son emplacement.</small></div>
          <div class="row">
            <button class="nav sm" data-copy-sheet="1">Copier le prompt de la planche</button>
            <label class="nav sm alt">Importer la planche<input type="file" accept="image/*" data-import-sheet="1" hidden /></label>
          </div>
      </div>`;
  }

  private showDetail(e: E): void {
    this.current = e;
    const detail = $(`#${this.id('Detail')}`);
    detail.innerHTML =
      `<div class="sheetHead"><h3>${escapeHtml(e.name)}<small>${escapeHtml(e.category)}</small></h3><button class="iconBtn" id="${this.id('Close')}" aria-label="Fermer">${icon('close')}</button></div>` +
      `<p class="note">${escapeHtml(e.use)}</p>` +
      this.sheetRow(e) +
      e.variants.map((_, i) => this.variantRow(e, i)).join('') +
      `<div class="row"><button class="nav sm" id="${this.id('Export')}">Exporter (${this.localImages(e).size})</button></div>`;
    if (!sheetOpen(detail)) openSheet(detail, () => (this.current = null));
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
    this.imported.put(e.id, index, blob);
  }

  /** Découpe une planche en cases : chacune, détourée, devient l'image de sa variante. */
  private async importSheet(e: E, file: File): Promise<void> {
    const layout = this.cfg.sheet?.layout(e);
    const url = URL.createObjectURL(file);
    try {
      if (!layout) return;
      const cells = await cutSheet(url, layout.cols, layout.rows);
      for (let i = 0; i < e.variants.length; i++) {
        const place = this.cfg.sheet?.cell?.(e, i) ?? { cell: i, crop: true };
        const cell = cells[place.cell];
        if (cell)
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

  /** Découpe la planche d'un groupe : chaque ligne est un élément, chaque colonne une de ses variantes. */
  private async importGroupSheet(name: string, file: File): Promise<void> {
    const members = this.groupMembers.get(name);
    const layout = members && this.cfg.groupSheet?.layout(members);
    const url = URL.createObjectURL(file);
    try {
      if (!members || !layout) return;
      const cells = await cutSheet(url, layout.cols, layout.rows);
      let n = 0;
      for (const [row, e] of members.entries())
        for (let i = 0; i < e.variants.length; i++) {
          const cell = cells[row * layout.cols + i];
          if (!cell || !hasSubject(cell)) continue;
          this.store(e, i, await encodeImage(removeMagentaBackground(cell), 'sprite'));
          n++;
        }
      toast(`Planche découpée : ${n} images`);
    } catch {
      toast('Planche illisible');
    } finally {
      URL.revokeObjectURL(url);
    }
    this.renderList();
    if (this.current) this.showDetail(this.current);
  }

  /** Les fichiers d'un élément dans un .zip : les images demandées et sa fiche qui cite toutes ses images. */
  private async elementFiles(e: E, indexes: readonly number[]): Promise<ZipFile[]> {
    const files: ZipFile[] = [];
    const variants = e.variants.map((v) => ({ ...v }));
    for (const [index, blob] of this.localImages(e)) {
      const name = this.cfg.fileName(index, extensionOf(blob));
      variants[index]!.file = name;
      if (indexes.includes(index))
        files.push({ name: `${e.id}/${name}`, data: new Uint8Array(await blob.arrayBuffer()) });
    }
    const json = `${JSON.stringify({ ...e, variants }, null, 2)}\n`;
    files.push({ name: `${e.id}/element.json`, data: new TextEncoder().encode(json) });
    return files;
  }

  /** Le .zip d'un élément : ses nouvelles images et sa fiche qui les cite. */
  private async exportElement(e: E): Promise<void> {
    const indexes = [...this.localImages(e).keys()];
    if (!indexes.length) return toast('Rien à exporter : importe d’abord une image');
    downloadZip(await this.elementFiles(e, indexes), `${this.cfg.screen}-${e.id}.zip`);
    this.imported.markExported(e.id, indexes);
    this.renderBulk();
  }

  /** Un seul .zip avec tout ce qui n'a pas encore été exporté, un dossier par élément. */
  private async exportPending(): Promise<void> {
    const pending = this.imported.pending();
    const files: ZipFile[] = [];
    for (const [id, indexes] of pending) {
      const e = this.elements.find((x) => x.id === id);
      if (e) files.push(...(await this.elementFiles(e, indexes)));
    }
    if (!files.length) return toast('Rien de nouveau à exporter');
    downloadZip(files, `${this.cfg.screen}-export-${new Date().toISOString().slice(0, 10)}.zip`);
    for (const [id, indexes] of pending) this.imported.markExported(id, indexes);
    toast(`${pending.size} élément${pending.size > 1 ? 's' : ''} exporté${pending.size > 1 ? 's' : ''}`);
    this.renderBulk();
  }

  private onDetailClick(target: HTMLElement): void {
    const e = this.current;
    if (!e) return;
    if (target.id === this.id('Close')) closeSheet();
    if (target.id === this.id('Export')) void this.exportElement(e);
    if (target.dataset.copySheet && this.cfg.sheet)
      void copyText(this.cfg.sheet.prompt(e), 'Prompt de la planche copié : colle-le dans ton IA d’images');
    const copy = target.dataset.copy;
    if (copy !== undefined)
      void copyText(this.cfg.prompt(e, Number(copy)), 'Prompt copié : colle-le dans ton IA d’images');
  }

  init(): void {
    on(`#${this.id('Bulk')}`, () => void this.exportPending());
    $(`#${this.id('List')}`).addEventListener('change', (event) => {
      const input = event.target as HTMLInputElement;
      const file = input.files?.[0];
      if (file && input.dataset.groupImport !== undefined)
        void this.importGroupSheet(input.dataset.groupImport, file);
    });
    on(`#${this.id('List')}`, (event) => {
      const group = (event.target as HTMLElement).closest<HTMLElement>('[data-group-copy]')?.dataset
        .groupCopy;
      const members = group !== undefined ? this.groupMembers.get(group) : undefined;
      if (members && this.cfg.groupSheet)
        return void copyText(
          this.cfg.groupSheet.prompt(members),
          'Prompt de la planche copié : colle-le dans ton IA d’images',
        );
      const button = (event.target as HTMLElement).closest<HTMLElement>('[data-el]');
      const e = this.elements.find((x) => x.id === button?.dataset.el);
      if (!e) return;
      this.showDetail(e);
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

  /** Ce que la collection a à envoyer, pour l'export global (voir export-sources.ts). */
  exportSource(title: string): ExportSource {
    const withImages = () => this.elements.filter((e) => this.imported.of(e.id).size);
    return {
      dir: this.cfg.dir,
      title,
      items: async () => {
        await this.imported.load();
        if (!this.imported.size) return [];
        await this.open();
        return withImages().map((e) => {
          const saved = [...this.imported.of(e.id).values()];
          const exported = saved.every((s) => s.exported);
          const count = exported ? saved.length : saved.filter((s) => !s.exported).length;
          return { id: e.id, label: e.name, detail: e.category, count, exported };
        });
      },
      files: async (ids) => {
        const out: ZipFile[] = [];
        for (const e of withImages().filter((x) => ids.includes(x.id)))
          out.push(...(await this.elementFiles(e, [...this.imported.of(e.id).keys()])));
        return out;
      },
      markExported: (ids) => {
        for (const id of ids) this.imported.markExported(id, this.imported.of(id).keys());
        this.renderBulk();
      },
    };
  }

  /** Les fiches ne sont lues qu'à la première ouverture (une fois pour tous les écrans de la collection). */
  async open(): Promise<void> {
    if (this.elements.length) return;
    this.elements = (await loadElements(this.cfg.dir)) as E[];
    await this.imported.load();
    this.forgetMerged();
    this.renderList();
  }

  /** Une image déjà exportée que la banque a reçue (la fiche cite un fichier) est oubliée de l'appareil. */
  private forgetMerged(): void {
    for (const e of this.elements)
      for (const [index, saved] of this.imported.of(e.id))
        if (saved.exported && e.variants[index]?.file) this.imported.forget(e.id, index);
  }

  get html(): string {
    const { screen, title, help } = this.cfg;
    if (this.cfg.embedded)
      return `<div id="${this.id('Pane')}" class="hidden">
      <div id="${this.id('Detail')}" class="hidden"></div>
      <div id="${this.id('List')}">Chargement…</div>
      <button class="hidden" id="${this.id('Bulk')}"></button></div>`;
    return `
  <div class="screen" id="s-${screen}">
    <div class="scroll">
      <div class="pageHead"><h1>${title}</h1><button class="nav sm alt" id="${this.id('Bulk')}" title="Tout ce qui n'a pas encore été exporté, dans un seul .zip">Export groupé (0)</button></div>
      <details class="help"><summary>Comment générer les éléments</summary>${help}</details>
      <div id="${this.id('Detail')}" class="hidden"></div>
      <div id="${this.id('List')}">Chargement…</div>
    </div>
  </div>`;
  }
}

/** Les cases d'une planche, chacune sur sa toile (pas encore détourée). */
async function cutSheet(url: string, cols: number, rows: number): Promise<HTMLCanvasElement[]> {
  const whole = toCanvas(await loadImage(url));
  const ctx = whole.getContext('2d', { willReadFrequently: true })!;
  const { data } = ctx.getImageData(0, 0, whole.width, whole.height);
  return gridCells(data, whole.width, whole.height, cols, rows).map((c) => {
    const cell = document.createElement('canvas');
    cell.width = c.x1 - c.x0;
    cell.height = c.y1 - c.y0;
    cell
      .getContext('2d')!
      .drawImage(whole, c.x0, c.y0, cell.width, cell.height, 0, 0, cell.width, cell.height);
    return cell;
  });
}

/** Part minimale de la case occupée par le sujet : en dessous, la case est vide (rien à importer). */
const MIN_SUBJECT = 0.01;

function hasSubject(cell: HTMLCanvasElement): boolean {
  const { data } = cell
    .getContext('2d', { willReadFrequently: true })!
    .getImageData(0, 0, cell.width, cell.height);
  let n = 0;
  for (let i = 0; i < data.length; i += 4)
    if (!isBackground(data[i]!, data[i + 1]!, data[i + 2]!, data[i + 3]!)) n++;
  return n > (data.length / 4) * MIN_SUBJECT;
}
