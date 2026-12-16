/* Images importées dans un onglet de collection (monde, quartiers) : gardées sur l'appareil (IndexedDB)
   jusqu'à ce que la banque les ait, avec ce qui a déjà été exporté, pour que l'export groupé n'envoie
   que le nouveau. */
import { kvStore } from '../core/storage';

/** Une image importée et si elle est déjà partie dans un .zip. */
export interface SavedImage {
  blob: Blob;
  exported: boolean;
}

export class CollectionStore {
  private static readonly shared = new Map<string, CollectionStore>();

  /** Un seul stockage par collection, partagé par ses écrans (onglet commun et fiche du héros). */
  static for(screen: string): CollectionStore {
    let store = CollectionStore.shared.get(screen);
    if (!store) CollectionStore.shared.set(screen, (store = new CollectionStore(screen)));
    return store;
  }

  private readonly images = new Map<string, Map<number, SavedImage>>();

  private constructor(private readonly screen: string) {}

  private key(id: string, index: number): string {
    return `collection:${this.screen}:${id}:${index}`;
  }

  private remember(id: string, index: number, saved: SavedImage): void {
    if (!this.images.has(id)) this.images.set(id, new Map());
    this.images.get(id)!.set(index, saved);
  }

  private loading: Promise<void> | null = null;

  /** Relit une fois les images gardées sur l'appareil ; sans IndexedDB, on garde seulement celles de la session. */
  load(): Promise<void> {
    this.loading ??= this.read();
    return this.loading;
  }

  /** Y a-t-il des images importées (exportées ou non) ? */
  get size(): number {
    return this.images.size;
  }

  private async read(): Promise<void> {
    const prefix = `collection:${this.screen}:`;
    try {
      for (const { key, value } of await kvStore.entries<SavedImage>()) {
        if (!key.startsWith(prefix) || !(value.blob instanceof Blob)) continue;
        const rest = key.slice(prefix.length);
        const cut = rest.lastIndexOf(':');
        this.remember(rest.slice(0, cut), Number(rest.slice(cut + 1)), value);
      }
    } catch {
      // stockage indisponible (navigation privée) : rien à relire
    }
  }

  of(id: string): Map<number, SavedImage> {
    return this.images.get(id) ?? new Map<number, SavedImage>();
  }

  put(id: string, index: number, blob: Blob): void {
    this.save(id, index, { blob, exported: false });
  }

  private save(id: string, index: number, saved: SavedImage): void {
    this.remember(id, index, saved);
    kvStore.set(this.key(id, index), saved).catch(() => undefined);
  }

  /** Une image exportée que la banque cite désormais n'a plus à rester sur l'appareil. */
  forget(id: string, index: number): void {
    this.images.get(id)?.delete(index);
    kvStore.delete(this.key(id, index)).catch(() => undefined);
  }

  markExported(id: string, indexes: Iterable<number>): void {
    for (const index of indexes) {
      const saved = this.images.get(id)?.get(index);
      if (saved && !saved.exported) this.save(id, index, { ...saved, exported: true });
    }
  }

  /** Les images pas encore exportées, élément par élément. */
  pending(): Map<string, number[]> {
    const out = new Map<string, number[]>();
    for (const [id, map] of this.images) {
      const indexes = [...map].filter(([, s]) => !s.exported).map(([i]) => i);
      if (indexes.length) out.set(id, indexes);
    }
    return out;
  }
}
