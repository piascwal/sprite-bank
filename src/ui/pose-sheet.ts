/* Volet « Planches de poses » de l'onglet Sprites : les poses fixes qui manquent au héros, par planches de
   6 au plus. Une génération donne une planche ; l'atelier la redécoupe et range chaque image dans sa pose,
   comme si elle avait été importée seule. */
import { loadImage, removeMagentaBackground } from '../assets/chroma-key';
import { findFrames } from '../assets/sheet-slicer';
import { importSpriteFile } from '../assets/sprite-store';
import { escapeHtml } from '../core/text';
import { buildPoseSheetPrompt, poseSheets, rowCounts, type PoseSheetKind } from '../catalog/pose-sheet';
import { SPRITE_BY_KEY, type SpriteKey } from '../catalog/sprite-poses';
import type { Character } from '../catalog/types';
import { closeSheet, openSheet, sheetOpen } from './bottom-sheet';
import { $, copyText, on, pastedImage, toast } from './dom';

export const POSE_SHEET_HTML = '<div id="psSheet" class="hidden"></div>';

let char: Character | null = null;
let packs: { kind: PoseSheetKind; keys: SpriteKey[] }[] = [];
let done: () => void = () => {};

/** Ouvre le volet pour ces poses manquantes. */
export function openPoseSheets(c: Character, missing: readonly SpriteKey[]): void {
  char = c;
  packs = poseSheets(missing);
  const panel = $('#psSheet');
  const items = packs
    .map(
      (
        p,
        i,
      ) => `<div class="bkItem" data-pack="${i}"><b>${i + 1}</b><span>${p.kind === 'tete' ? 'Grosse tête' : 'Corps'} · ${p.keys.length} pose${p.keys.length > 1 ? 's' : ''}
        <small>${p.keys.map((k) => escapeHtml(SPRITE_BY_KEY[k].label)).join(', ')}</small></span>
        <span class="anActs"><button class="nav sm" data-ps="copy">PROMPT</button>
        <label class="nav sm alt">IMPORTER<input type="file" accept="image/*" data-ps-file hidden /></label>
        <button class="nav sm alt" data-ps="paste">COLLER</button></span></div>`,
    )
    .join('');
  panel.innerHTML = `<h3>PLANCHES DE POSES <small>${missing.length} pose${missing.length > 1 ? 's' : ''} manquante${missing.length > 1 ? 's' : ''}</small></h3>
    <p class="note">Une génération par planche au lieu d'une par pose : joins l'image de garde du héros au prompt, puis importe la planche, elle est redécoupée pose par pose.</p>
    ${items || '<p class="note">Aucune pose à faire en planche (décor, portrait, effets et animal gardent leur prompt d’une image).</p>'}
    <div class="row"><button class="nav sm alt" data-ps="close">FERMER</button></div>`;
  if (!sheetOpen(panel)) openSheet(panel);
}

/** Découpe la planche et range chaque image dans sa pose ; refuse si le nombre d'images ne colle pas. */
async function importPack(c: Character, keys: SpriteKey[], file: Blob): Promise<void> {
  toast('Image reçue, découpe…', 15000);
  const url = URL.createObjectURL(file);
  try {
    const sheet = removeMagentaBackground(await loadImage(url), 2400);
    const { width: w, height: h } = sheet;
    const pixels = sheet.getContext('2d')!.getImageData(0, 0, w, h).data;
    const frames = findFrames(pixels, w, h, rowCounts(keys.length)).flat();
    if (frames.length !== keys.length)
      throw new Error(`${frames.length} image(s) trouvée(s) au lieu de ${keys.length} : régénère la planche`);
    for (const [i, f] of frames.entries()) {
      const pad = 6;
      const crop = document.createElement('canvas');
      crop.width = f.x1 - f.x0 + 2 * pad;
      crop.height = f.y1 - f.y0 + 2 * pad;
      crop
        .getContext('2d')!
        .drawImage(sheet, f.x0 - pad, f.y0 - pad, crop.width, crop.height, 0, 0, crop.width, crop.height);
      const blob = await new Promise<Blob>((ok, ko) =>
        crop.toBlob((b) => (b ? ok(b) : ko(new Error('Image illisible'))), 'image/png'),
      );
      await importSpriteFile(c.id, keys[i]!, new File([blob], `${keys[i]}.png`, { type: 'image/png' }));
    }
    toast(
      `Planche découpée : ${keys.length} pose${keys.length > 1 ? 's' : ''} importée${keys.length > 1 ? 's' : ''}`,
    );
    closeSheet();
    done();
  } catch (error) {
    toast(error instanceof Error ? error.message : 'Image illisible', 5000);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** @param refresh redessine la fiche après un import */
export function initPoseSheets(refresh: () => void): void {
  done = refresh;
  on('#psSheet', (event) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-ps]');
    const index = Number(target?.closest<HTMLElement>('[data-pack]')?.dataset.pack);
    const pack = packs[index];
    const act = target?.dataset.ps;
    if (act === 'close') return closeSheet();
    if (!char || !pack) return;
    const c = char;
    if (act === 'copy')
      void copyText(
        buildPoseSheetPrompt(c, pack.kind, pack.keys),
        'Prompt copié : joins l’image de garde du héros',
      );
    if (act === 'paste')
      void pastedImage().then((file) =>
        file
          ? importPack(c, pack.keys, file)
          : toast('Aucune image à coller : copie d’abord l’image dans l’appli d’IA', 4000),
      );
  });
  $('#psSheet').addEventListener('change', (event) => {
    const field = event.target as HTMLInputElement;
    const file = field.files?.[0];
    const pack = packs[Number(field.closest<HTMLElement>('[data-pack]')?.dataset.pack)];
    field.value = '';
    if (file && pack && char) void importPack(char, pack.keys, file);
  });
}
