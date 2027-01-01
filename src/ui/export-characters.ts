/* Ce que les personnages ont à envoyer, pour l'export global : leurs sprites (images importées, réglages,
   nouveaux personnages) et leurs planches d'animation importées. */
import { characterZipFiles } from '../assets/character-files';
import { ExportMarks, registerExportSource, type ExportItem } from '../assets/export-sources';
import { pendingChanges, settingsChanges, changesZipFiles } from '../assets/local-changes';
import { ensureSprites } from '../assets/repo-characters';
import { charactersWithImports, importedSheets, loadImportedSheets } from '../assets/sheet-store';
import { localEntry, spriteCount } from '../assets/sprite-store';
import { SPRITE_BY_KEY } from '../catalog/sprite-poses';
import { characterById } from '../catalog/roster';
import type { Character } from '../catalog/types';
import { characterFiles } from './animations';
import { candidates, isNew } from '../assets/to-export';

const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`;

/** Empreinte des changements d'un personnage : change dès qu'une image est importée ou retouchée. */
function spritePrint(c: Character): string {
  const changes = pendingChanges(c.id).map((p) => `${p.kind}:${p.key}:${localEntry(c.id, p.key)?.at ?? ''}`);
  return `${spriteCount(c.id)}|${changes.join(',')}|${settingsChanges(c).join(',')}`;
}

function spriteItem(c: Character, marks: ExportMarks): ExportItem {
  const changes = pendingChanges(c.id);
  const settings = settingsChanges(c).length > 0;
  const fresh = isNew(c);
  const count = fresh ? spriteCount(c.id) : changes.length + (settings ? 1 : 0);
  const names = changes.slice(0, 3).map((p) => SPRITE_BY_KEY[p.key].label);
  const detail = fresh
    ? `nouveau personnage, ${plural(count, 'image')}`
    : [...names, ...(changes.length > 3 ? ['…'] : []), ...(settings ? ['réglages'] : [])].join(', ');
  return { id: c.id, label: c.name, detail, count, exported: marks.isExported(c.id, spritePrint(c)) };
}

function registerSprites(): void {
  const marks = new ExportMarks('export-marks:sprites');
  registerExportSource({
    dir: 'characters/',
    title: 'Personnages : sprites',
    items: async () => {
      const list = candidates();
      marks.keepOnly(list.map((c) => c.id));
      return list.map((c) => spriteItem(c, marks));
    },
    files: async (ids) => {
      const out = [];
      for (const c of ids.map(characterById).filter((x): x is Character => !!x)) {
        await ensureSprites(c.id, 'all');
        out.push(...(isNew(c) ? await characterZipFiles(c) : await changesZipFiles(c)));
      }
      return out;
    },
    markExported: (ids) => {
      for (const c of ids.map(characterById).filter((x): x is Character => !!x))
        marks.mark(c.id, spritePrint(c));
    },
    newIds: (ids) =>
      ids.filter((id) => {
        const c = characterById(id);
        return !!c && isNew(c);
      }),
  });
}

/** Empreinte des planches importées d'un personnage. */
const sheetPrint = (id: string): string =>
  [...importedSheets(id)].map(([sheet, s]) => `${sheet}:${s.blob.size}`).join(',');

function registerAnimations(): void {
  const marks = new ExportMarks('export-marks:animations');
  registerExportSource({
    dir: 'animations/',
    title: 'Personnages : planches d’animation',
    items: async () => {
      await loadImportedSheets();
      const ids = charactersWithImports();
      marks.keepOnly(ids);
      return ids.map((id) => {
        const sheets = [...importedSheets(id).keys()];
        return {
          id,
          label: characterById(id)?.name ?? id.toUpperCase(),
          detail: sheets.join(', '),
          count: sheets.length,
          exported: marks.isExported(id, sheetPrint(id)),
        };
      });
    },
    files: async (ids) => (await Promise.all(ids.map(characterFiles))).flat(),
    markExported: (ids) => ids.forEach((id) => marks.mark(id, sheetPrint(id))),
  });
}

export function registerCharacterExports(): void {
  registerSprites();
  registerAnimations();
}
