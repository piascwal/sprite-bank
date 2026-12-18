/* Planches d'animation importées sur cet appareil, enregistrées dans IndexedDB : sur téléphone, passer à
   l'appli d'IA puis revenir peut recharger la page, et rien ne doit se perdre avant l'export.
   Une planche importée avant le gabarit commun des planches y est remise au rechargement.
   Une planche importée disparaît d'elle-même quand la banque a reçu la même (ou une plus récente). */
import { kvStore } from '../core/storage';
import type { AnimationsFile } from '../catalog/anim-types';
import { encodeImage, extensionOf, toCanvas } from './image-codec';
import type { ImportedSheet } from './sheet-import';
import { isNormalized, renormalizeSheet } from './sheet-renorm';

const PREFIX = 'anim:';
const keyOf = (charId: string, sheetId: string) => `${PREFIX}${charId}:${sheetId}`;

/** Par personnage, puis par planche. */
const imported = new Map<string, Map<string, ImportedSheet>>();
let loading: Promise<void> | null = null;

export const importedSheets = (charId: string): Map<string, ImportedSheet> =>
  imported.get(charId) ?? new Map<string, ImportedSheet>();

export const charactersWithImports = (): string[] =>
  [...imported].filter(([, m]) => m.size).map(([id]) => id);

/** Recharge une fois les planches importées lors des visites précédentes. */
export function loadImportedSheets(): Promise<void> {
  loading ??= kvStore
    .entries<ImportedSheet>()
    .then(async (all) => {
      for (const { key, value } of all) {
        if (!key.startsWith(PREFIX)) continue;
        const [charId, sheetId] = key.slice(PREFIX.length).split(':');
        if (!charId || !sheetId) continue;
        // importée avant le gabarit commun : remise au gabarit avant d'être montrée ou exportée
        if (isNormalized(value.entry)) remember(charId, sheetId, value);
        else await saveImportedSheet(charId, sheetId, await toNorm(value, sheetId)).catch(() => {});
      }
    })
    .catch(() => {});
  return loading;
}

async function toNorm(sheet: ImportedSheet, sheetId: string): Promise<ImportedSheet> {
  const image = toCanvas(await createImageBitmap(sheet.blob));
  const { canvas, entry, warnings } = renormalizeSheet(image, sheet.entry, sheetId);
  const blob = await encodeImage(canvas, 'sprite');
  return {
    ...sheet,
    blob,
    entry: { ...entry, file: `${sheetId}.${extensionOf(blob)}` },
    warnings: [...sheet.warnings, ...warnings],
  };
}

function remember(charId: string, sheetId: string, sheet: ImportedSheet): void {
  if (!imported.has(charId)) imported.set(charId, new Map());
  imported.get(charId)!.set(sheetId, sheet);
}

export async function saveImportedSheet(
  charId: string,
  sheetId: string,
  sheet: ImportedSheet,
): Promise<void> {
  remember(charId, sheetId, sheet);
  await kvStore.set(keyOf(charId, sheetId), sheet).catch(() => {});
}

export async function forgetImportedSheet(charId: string, sheetId: string): Promise<void> {
  imported.get(charId)?.delete(sheetId);
  await kvStore.delete(keyOf(charId, sheetId)).catch(() => {});
}

/** Oublie les planches que la banque a déjà reçues (même date d'import, ou plus récente). */
export function dropSheetsInBank(charId: string, bank: AnimationsFile | null): void {
  if (!bank) return;
  for (const [sheetId, sheet] of importedSheets(charId)) {
    const inBank = bank.sheets[sheetId];
    if (inBank && inBank.updated >= sheet.entry.updated) void forgetImportedSheet(charId, sheetId);
  }
}
