/* Tenues d'un héros : le même personnage, habillé autrement (plage, hiver, soirée…). La tenue actuelle
   reste celle de characters/<perso>/ et de animations/<perso>/ : les jeux n'y voient aucun changement.
   Une autre tenue a son dossier à part, tenues/<perso>/<tenue>/, décrit par tenues/<perso>/tenues.json :
   son image de garde (référence de tous ses prompts) et ses planches d'animation, au même gabarit.
   Ce qui est importé sur l'appareil est gardé dans IndexedDB jusqu'à l'export. */
import { kvStore } from '../core/storage';
import type { SheetEntry } from '../catalog/anim-types';
import type { ImportedSheet } from './sheet-import';

export const TENUES_DIR = 'tenues/';

/** Une tenue telle que la décrit la banque. Les chemins sont relatifs à tenues/<perso>/. */
export interface BankTenue {
  nom: string;
  description: string;
  /** Référence de l'image de garde : l'image de garde actuelle (par défaut) ou une photo de la personne. */
  reference?: 'garde' | 'photo';
  garde?: string;
  sheets: Record<string, SheetEntry>;
  updated?: number;
}

export interface TenuesFile {
  id: string;
  tenues: Record<string, BankTenue>;
}

/** Une tenue sur l'appareil : sa description, et ce qui a été importé depuis. */
export interface LocalTenue {
  nom: string;
  description: string;
  reference?: 'garde' | 'photo';
  garde?: Blob;
  gardeAt?: number;
  sheets: Record<string, ImportedSheet>;
  updated: number;
}

const PREFIX = 'tenue:';
const keyOf = (charId: string, tenueId: string) => `${PREFIX}${charId}:${tenueId}`;

const local = new Map<string, Map<string, LocalTenue>>();
const bank = new Map<string, TenuesFile | null>();
let loading: Promise<void> | null = null;

/** Identifiant de dossier d'une tenue, tiré de son nom (« Tenue de plage » → tenue-de-plage). */
export const tenueSlug = (nom: string): string =>
  nom
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 24) || 'tenue';

export function loadLocalTenues(): Promise<void> {
  loading ??= kvStore
    .entries<LocalTenue>()
    .then((all) => {
      for (const { key, value } of all) {
        if (!key.startsWith(PREFIX)) continue;
        const [charId, tenueId] = key.slice(PREFIX.length).split(':');
        if (charId && tenueId) remember(charId, tenueId, value);
      }
    })
    .catch(() => {});
  return loading;
}

function remember(charId: string, tenueId: string, tenue: LocalTenue): void {
  if (!local.has(charId)) local.set(charId, new Map());
  local.get(charId)!.set(tenueId, tenue);
}

export const localTenues = (charId: string): Map<string, LocalTenue> => local.get(charId) ?? new Map();

export const charactersWithTenues = (): string[] => [...local].filter(([, m]) => m.size).map(([id]) => id);

export async function saveTenue(charId: string, tenueId: string, tenue: LocalTenue): Promise<void> {
  remember(charId, tenueId, { ...tenue, updated: Date.now() });
  await kvStore.set(keyOf(charId, tenueId), local.get(charId)!.get(tenueId)).catch(() => {});
}

export async function forgetTenue(charId: string, tenueId: string): Promise<void> {
  local.get(charId)?.delete(tenueId);
  await kvStore.delete(keyOf(charId, tenueId)).catch(() => {});
}

/** Lit tenues/<perso>/tenues.json (null : aucune tenue dans la banque). */
export async function loadBankTenues(charId: string): Promise<TenuesFile | null> {
  if (bank.has(charId)) return bank.get(charId)!;
  let file: TenuesFile | null = null;
  try {
    const response = await fetch(`${TENUES_DIR}${charId}/tenues.json`, { cache: 'no-cache' });
    if (response.ok) file = (await response.json()) as TenuesFile;
  } catch {
    // banque injoignable : aucune tenue
  }
  bank.set(charId, file);
  // déjà dans la banque (même date, ou plus récente) : plus rien à garder sur l'appareil
  for (const [tenueId, mine] of localTenues(charId))
    if ((file?.tenues[tenueId]?.updated ?? 0) >= mine.updated) void forgetTenue(charId, tenueId);
  return file;
}

export const bankTenues = (charId: string): TenuesFile | null => bank.get(charId) ?? null;

/** Ce que l'appareil a de plus que la banque pour cette tenue (image de garde, planches). */
export function pendingFiles(charId: string, tenueId: string): number {
  const mine = localTenues(charId).get(tenueId);
  if (!mine) return 0;
  return (mine.garde ? 1 : 0) + Object.keys(mine.sheets).length;
}

/** Fiche fusionnée (banque + appareil) d'un personnage, prête pour l'export. */
export function mergedTenues(charId: string, extension: (blob: Blob) => string): TenuesFile {
  const merged: TenuesFile = { id: charId, tenues: { ...(bankTenues(charId)?.tenues ?? {}) } };
  for (const [tenueId, mine] of localTenues(charId)) {
    const base = merged.tenues[tenueId] ?? { nom: mine.nom, description: mine.description, sheets: {} };
    const sheets = { ...base.sheets };
    for (const [sheetId, s] of Object.entries(mine.sheets))
      sheets[sheetId] = { ...s.entry, file: `${tenueId}/${sheetId}.${extension(s.blob)}` };
    merged.tenues[tenueId] = {
      ...base,
      nom: mine.nom,
      description: mine.description,
      ...(mine.reference === 'photo' ? { reference: 'photo' as const } : {}),
      ...(mine.garde ? { garde: `${tenueId}/garde.${extension(mine.garde)}` } : {}),
      sheets,
      updated: mine.updated,
    };
  }
  return merged;
}
