/* Images d'origine jointes à l'export : quand l'import d'une planche a donné des alertes (taille, grille,
   images manquantes) ou que l'original a été gardé, l'image générée par l'IA part aussi dans le .zip, à part
   (sources-import/), avec la liste des alertes. À l'intégration, Claude compare la source et le résultat :
   corriger lui-même, décider qu'il faut régénérer, et améliorer l'algorithme. Rien de ce dossier n'entre
   dans la banque. */
import { extensionOf } from './image-codec';
import type { ImportedSheet } from './sheet-import';
import type { ZipFile } from './zip';

export const SOURCES_DIR = 'sources-import/';
export const ALERTS_FILE = `${SOURCES_DIR}alertes.json`;

/** L'image d'origine vaut d'être gardée : l'import a signalé quelque chose, ou l'original a été gardé. */
export const keepsSource = (warnings: readonly string[], retravailler?: boolean): boolean =>
  !!retravailler || warnings.length > 0;

/** Même image d'origine (le panier combiné la partage entre plusieurs planches) : envoyée une seule fois. */
const sourceKey = (blob: Blob): string =>
  blob instanceof File ? `${blob.name}:${blob.lastModified}:${blob.size}` : `${blob.type}:${blob.size}`;

/**
 * Fichiers d'une planche importée pour l'export : l'image, et son image d'origine si elle en a une.
 * @param dir dossier de la planche dans l'export (ex. « mat/ »)
 * @param seen images d'origine déjà ajoutées pour cet export, par clé
 */
export async function sheetFiles(
  dir: string,
  sheetId: string,
  sheet: ImportedSheet,
  seen: Map<string, ZipFile>,
): Promise<ZipFile[]> {
  const name = `${dir}${sheet.entry.file}`;
  const file: ZipFile = {
    name,
    data: new Uint8Array(await sheet.blob.arrayBuffer()),
    ...(sheet.retravailler ? { rework: true } : {}),
    ...(sheet.warnings.length ? { alerts: [...sheet.warnings] } : {}),
  };
  if (!sheet.source) return [file];
  const key = sourceKey(sheet.source);
  const known = seen.get(key);
  if (known) {
    known.sourceOf!.push(name);
    return [file];
  }
  const source: ZipFile = {
    name: `${dir}${sheetId}.source.${extensionOf(sheet.source)}`,
    data: new Uint8Array(await sheet.source.arrayBuffer()),
    sourceOf: [name],
  };
  seen.set(key, source);
  return [file, source];
}

/**
 * Range les images d'origine dans sources-import/ et ajoute sources-import/alertes.json :
 * { planche: { alertes, source } } pour chaque planche importée avec des alertes ou une image d'origine.
 */
export function withImportSources(files: readonly ZipFile[]): ZipFile[] {
  const out = files.map((f) => (f.sourceOf ? { ...f, name: `${SOURCES_DIR}${f.name}` } : f));
  const report: Record<string, { alertes: string[]; source?: string }> = {};
  for (const f of out) if (f.alerts?.length) report[f.name] = { alertes: f.alerts };
  for (const f of out)
    for (const sheet of f.sourceOf ?? [])
      report[sheet] = { alertes: report[sheet]?.alertes ?? [], source: f.name };
  if (!Object.keys(report).length) return out;
  const json = `${JSON.stringify(report, null, 2)}\n`;
  return [...out, { name: ALERTS_FILE, data: new TextEncoder().encode(json) }];
}
