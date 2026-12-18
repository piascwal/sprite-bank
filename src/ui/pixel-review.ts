/* Avant/après du passage en vrai pixel art, à l'import d'une planche. Plein écran, au pouce : l'aperçu
   (agrandi sans lissage, zoom réglable), les réglages (couleurs, grille du dessin, nettoyage) recalculés à
   chaque changement, et trois choix : garder le vrai pixel art, garder l'original (marqué à retravailler par
   Claude à l'intégration), ou annuler l'import. */
import {
  choicesFor,
  convertSheet,
  defaultSettings,
  type Conversion,
  type PixelSettings,
  type SheetShape,
} from '../assets/pixel-review';
import { keepsSource } from '../assets/import-sources';
import { finishSheet, prepareSheet, type ImportedSheet } from '../assets/sheet-import';
import type { SheetSpec } from '../catalog/anim-types';
import { $ } from './dom';

export type ReviewChoice =
  { keep: 'pixel'; canvas: HTMLCanvasElement; warning: string | null } | { keep: 'original' } | null;

const HTML = `
  <div class="pxBox">
    <h2>VRAI PIXEL ART : <span id="pxTitle"></span></h2>
    <div class="row pxTabs">
      <button class="nav sm" data-px-view="after">APRÈS</button>
      <button class="nav sm alt" data-px-view="before">AVANT</button>
      <label class="pxZoom">Zoom <input type="range" id="pxZoom" min="1" max="6" step="1" value="1" /></label>
    </div>
    <div class="pxView"><canvas id="pxCanvas"></canvas></div>
    <p class="note" id="pxInfo"></p>
    <label>Couleurs <select id="pxColors"></select></label>
    <label class="chk"><input type="checkbox" id="pxDetect" /> Chercher la grille du dessin</label>
    <label class="chk"><input type="checkbox" id="pxClean" /> Retirer les pixels seuls (poussières)</label>
    <div class="row">
      <button class="nav sm" id="pxOk">GARDER LE PIXEL ART</button>
      <button class="nav sm alt" id="pxOriginal">GARDER L’ORIGINAL</button>
      <button class="nav sm alt" id="pxCancel">ANNULER</button>
    </div>
    <p class="note">« Garder l’original » : la planche est enregistrée telle quelle et marquée à retravailler ;
      Claude la reprendra lui-même à l’intégration de l’export, jusqu’à un vrai pixel art propre.</p>
  </div>`;

let box: HTMLElement | null = null;

function ensureBox(): HTMLElement {
  if (box) return box;
  box = document.createElement('div');
  box.id = 'px';
  box.className = 'hidden';
  box.innerHTML = HTML;
  document.body.appendChild(box);
  return box;
}

const pixelsOf = (canvas: HTMLCanvasElement) =>
  canvas.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, canvas.width, canvas.height);

function toCanvasOf(image: Conversion['image']): HTMLCanvasElement {
  const out = document.createElement('canvas');
  [out.width, out.height] = [image.width, image.height];
  const data = new Uint8ClampedArray(image.data);
  out.getContext('2d')!.putImageData(new ImageData(data, image.width, image.height), 0, 0);
  return out;
}

const percent = (n: number) => `${(n * 100).toFixed(1)} %`;

/** Montre l'avant/après d'une planche préparée et attend le choix. */
export function reviewPixels(
  source: HTMLCanvasElement,
  shape: SheetShape,
  label: string,
): Promise<ReviewChoice> {
  const el = ensureBox();
  const before = pixelsOf(source);
  let settings: PixelSettings = defaultSettings(shape.family);
  let after: HTMLCanvasElement = source;
  let result: Conversion | null = null;
  let view: 'after' | 'before' = 'after';
  $('#pxTitle', el).textContent = label;
  $<HTMLSelectElement>('#pxColors', el).innerHTML = choicesFor(shape.family)
    .map((n) => `<option value="${n}"${n === settings.colors ? ' selected' : ''}>${n}</option>`)
    .join('');
  $<HTMLInputElement>('#pxDetect', el).checked = settings.detect;
  $<HTMLInputElement>('#pxClean', el).checked = settings.clean;

  const draw = () => {
    const canvas = $<HTMLCanvasElement>('#pxCanvas', el);
    const shown = view === 'after' ? after : source;
    [canvas.width, canvas.height] = [shown.width, shown.height];
    canvas.getContext('2d')!.drawImage(shown, 0, 0);
    canvas.style.width = `${Number($<HTMLInputElement>('#pxZoom', el).value) * 100}%`;
    for (const b of el.querySelectorAll<HTMLElement>('[data-px-view]'))
      b.classList.toggle('alt', b.dataset.pxView !== view);
  };
  const compute = () => {
    $('#pxInfo', el).textContent = 'Calcul…';
    // laisse l'écran afficher « Calcul… » avant le travail
    setTimeout(() => {
      result = convertSheet(before, shape, settings);
      after = toCanvasOf(result.image);
      const gap = `Écart avec l’original : silhouette ${percent(result.gap.shape)}, couleur ${result.gap.color.toFixed(1)}.`;
      $('#pxInfo', el).textContent = result.warning ? `${result.warning}. ${gap}` : gap;
      draw();
    }, 30);
  };

  el.classList.remove('hidden');
  compute();
  return new Promise((resolve) => {
    const controller = new AbortController();
    const { signal } = controller;
    const done = (choice: ReviewChoice) => {
      controller.abort();
      el.classList.add('hidden');
      resolve(choice);
    };
    const reread = () => {
      settings = {
        colors: Number($<HTMLSelectElement>('#pxColors', el).value),
        detect: $<HTMLInputElement>('#pxDetect', el).checked,
        clean: $<HTMLInputElement>('#pxClean', el).checked,
      };
      compute();
    };
    for (const id of ['#pxColors', '#pxDetect', '#pxClean'])
      $(id, el).addEventListener('change', reread, { signal });
    $('#pxZoom', el).addEventListener('input', draw, { signal });
    el.addEventListener(
      'click',
      (event) => {
        const v = (event.target as HTMLElement).closest<HTMLElement>('[data-px-view]')?.dataset.pxView;
        if (v === 'after' || v === 'before') {
          view = v;
          draw();
        }
      },
      { signal },
    );
    const click = (id: string, act: () => void) => $(id, el).addEventListener('click', act, { signal });
    click('#pxOk', () => result && done({ keep: 'pixel', canvas: after, warning: result.warning }));
    click('#pxOriginal', () => done({ keep: 'original' }));
    click('#pxCancel', () => done(null));
  });
}

/**
 * Import d'une planche à la main : préparée, montrée avant/après, puis enregistrée selon le choix.
 * Null si l'import est annulé.
 */
export async function importReviewed(
  file: Blob,
  sheet: SheetSpec,
  style: string,
): Promise<ImportedSheet | null> {
  const prepared = await prepareSheet(file, sheet, style);
  const { frameWidth, frameHeight } = prepared.entry;
  const choice = await reviewPixels(
    prepared.canvas,
    { family: sheet.family, frameWidth, frameHeight },
    sheet.label,
  );
  if (!choice) return null;
  const result =
    choice.keep === 'original'
      ? await finishSheet(sheet.id, prepared, prepared.canvas, { retravailler: true, warnings: [KEPT] })
      : await finishSheet(sheet.id, prepared, choice.canvas, {
          warnings: choice.warning ? [choice.warning] : [],
        });
  // une alerte : l'image d'origine part aussi à l'export, pour que Claude compare source et résultat
  return keepsSource(result.warnings, result.retravailler) ? { ...result, source: file } : result;
}

const KEPT = 'Original gardé : Claude le retravaillera à l’intégration';
