/* Export global : chaque partie de l'atelier (sprites des personnages, planches d'animation, quartiers,
   monde, multimon) dit ce qu'elle a à envoyer ; l'export global en fait un seul .zip rangé comme la banque,
   à déposer à sa racine (chaque fichier tombe dans son dossier : characters/, animations/…). */
import type { ZipFile } from './zip';

/** Un ensemble de changements à envoyer : un personnage, un élément, un multimon… */
export interface ExportItem {
  id: string;
  label: string;
  detail: string;
  /** Nombre d'images (ou de changements) qu'il apporte. */
  count: number;
  /** Déjà parti dans un .zip, en attente d'intégration dans la banque : décoché par défaut. */
  exported: boolean;
}

export interface ExportSource {
  /** Dossier de la banque où vont ses fichiers, avec la barre finale (`characters/`). */
  dir: string;
  /** Titre du groupe dans la liste d'export. */
  title: string;
  items(): Promise<ExportItem[]>;
  /** Fichiers des éléments choisis, chemins relatifs à `dir`. */
  files(ids: string[]): Promise<ZipFile[]>;
  markExported(ids: string[]): void;
  /** Identifiants nouveaux à ajouter à `<dir>index.json` (nouveaux personnages). */
  newIds?(ids: string[]): string[];
}

const sources: ExportSource[] = [];

export function registerExportSource(source: ExportSource): void {
  sources.push(source);
}

export const exportSources = (): readonly ExportSource[] => sources;

/** Range les fichiers d'une source dans son dossier de la banque. */
export const underDir = (dir: string, files: ZipFile[]): ZipFile[] =>
  files.map((f) => ({
    ...f,
    name: `${dir}${f.name}`,
    ...(f.sourceOf ? { sourceOf: f.sourceOf.map((n) => `${dir}${n}`) } : {}),
  }));

/** Nombre d'images en attente d'un premier export. */
export const pendingCount = (items: readonly ExportItem[]): number =>
  items.reduce((n, item) => n + (item.exported ? 0 : item.count), 0);

/** Petit stockage clé/valeur (localStorage dans l'atelier, une Map dans les tests). */
export interface KeyValue {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/**
 * Marques « déjà exporté » des parties qui n'ont pas de marque à elles (sprites, planches d'animation) :
 * l'empreinte de ce qui a été exporté (images et dates). Un nouvel import change l'empreinte : l'élément
 * redevient à exporter.
 */
export class ExportMarks {
  constructor(
    private readonly key: string,
    private readonly store: () => KeyValue = () => localStorage,
  ) {}

  private read(): Record<string, string> {
    try {
      return JSON.parse(this.store().getItem(this.key) ?? '{}') as Record<string, string>;
    } catch {
      return {};
    }
  }

  isExported(id: string, print: string): boolean {
    return this.read()[id] === print;
  }

  mark(id: string, print: string): void {
    const all = this.read();
    all[id] = print;
    this.store().setItem(this.key, JSON.stringify(all));
  }

  /** Oublie les marques des éléments qui n'ont plus rien à envoyer (intégrés dans la banque). */
  keepOnly(ids: readonly string[]): void {
    const all = this.read();
    const kept = Object.fromEntries(Object.entries(all).filter(([id]) => ids.includes(id)));
    if (Object.keys(kept).length !== Object.keys(all).length)
      this.store().setItem(this.key, JSON.stringify(kept));
  }
}
