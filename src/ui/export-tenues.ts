/* Ce que les tenues ont à envoyer, pour l'export global : dossier tenues/<perso>/ avec sa fiche
   tenues.json (banque + appareil) et les images importées (image de garde, planches). */
import { ExportMarks, registerExportSource } from '../assets/export-sources';
import { extensionOf } from '../assets/image-codec';
import {
  charactersWithTenues,
  loadBankTenues,
  loadLocalTenues,
  localTenues,
  mergedTenues,
  pendingFiles,
} from '../assets/tenue-store';
import type { ZipFile } from '../assets/zip';
import { characterById } from '../catalog/roster';

const print = (id: string): string => [...localTenues(id)].map(([t, l]) => `${t}:${l.updated}`).join(',');

async function tenueFiles(id: string): Promise<ZipFile[]> {
  await loadBankTenues(id);
  const files: ZipFile[] = [];
  const bytes = async (blob: Blob) => new Uint8Array(await blob.arrayBuffer());
  for (const [tenueId, t] of localTenues(id)) {
    if (t.garde)
      files.push({ name: `${id}/${tenueId}/garde.${extensionOf(t.garde)}`, data: await bytes(t.garde) });
    for (const [sheetId, s] of Object.entries(t.sheets))
      files.push({
        name: `${id}/${tenueId}/${sheetId}.${extensionOf(s.blob)}`,
        data: await bytes(s.blob),
        ...(s.retravailler ? { rework: true } : {}),
      });
  }
  const json = `${JSON.stringify(mergedTenues(id, extensionOf), null, 2)}\n`;
  files.push({ name: `${id}/tenues.json`, data: new TextEncoder().encode(json) });
  return files;
}

export function registerTenueExports(): void {
  const marks = new ExportMarks('export-marks:tenues');
  registerExportSource({
    dir: 'tenues/',
    title: 'Personnages : tenues',
    items: async () => {
      await loadLocalTenues();
      const ids = charactersWithTenues();
      marks.keepOnly(ids);
      return ids.map((id) => {
        const tenues = [...localTenues(id)];
        return {
          id,
          label: characterById(id)?.name ?? id.toUpperCase(),
          detail: tenues.map(([, t]) => t.nom).join(', '),
          count: Math.max(
            1,
            tenues.reduce((n, [t]) => n + pendingFiles(id, t), 0),
          ),
          exported: marks.isExported(id, print(id)),
        };
      });
    },
    files: async (ids) => (await Promise.all(ids.map(tenueFiles))).flat(),
    markExported: (ids) => ids.forEach((id) => marks.mark(id, print(id))),
  });
}
