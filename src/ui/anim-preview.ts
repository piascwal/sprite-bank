/* Aperçu animé d'une planche, dans son volet : toutes ses animations jouent en grille, chacune à sa
   vitesse. Dessiné une fois à la taille réelle de la planche ; le zoom (−, +, 1:1, AJUSTER) ne change que la
   taille affichée, au plus proche voisin : on voit les vrais pixels de près, ou le rendu en petit. */
import { drawFrame } from '../assets/sheet-import';
import type { SheetEntry } from '../catalog/anim-types';

/** Zooms proposés, en pixels d'écran par pixel de la planche (1:1 = la planche telle qu'enregistrée). */
const ZOOMS = [0.125, 0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4];
const COLUMNS = 3;
const LABEL = 18;

let timer: ReturnType<typeof setInterval> | undefined;
/** Zoom choisi, gardé d'une planche à l'autre ; null = ajusté à la largeur du volet. */
let zoom: number | null = null;

export const PREVIEW_HTML = `<div class="anZoom">
    <button class="nav sm alt" data-act="zoom-out" aria-label="Dézoomer">−</button>
    <span id="anZoomVal"></span>
    <button class="nav sm alt" data-act="zoom-in" aria-label="Zoomer">+</button>
    <button class="nav sm alt" data-act="zoom-1">1:1</button>
    <button class="nav sm alt" data-act="zoom-fit">AJUSTER</button>
  </div><div class="anPrevBox"><canvas id="anPreview"></canvas></div>`;

export const stopPreview = (): void => clearInterval(timer);

/** Zoom qui fait tenir la planche dans la largeur du volet. */
function fitZoom(canvas: HTMLCanvasElement): number {
  const box = canvas.parentElement?.clientWidth || 320;
  return Math.min(4, box / canvas.width);
}

function applyZoom(): void {
  const canvas = document.querySelector<HTMLCanvasElement>('#anPreview');
  if (!canvas) return;
  const z = zoom ?? fitZoom(canvas);
  canvas.style.width = `${Math.round(canvas.width * z)}px`;
  const label = document.querySelector('#anZoomVal');
  if (label)
    label.textContent = zoom === null ? `ajusté (${Math.round(z * 100)} %)` : `${Math.round(z * 100)} %`;
}

/** Bouton de zoom du volet : « zoom-in », « zoom-out », « zoom-1 » ou « zoom-fit ». */
export function zoomPreview(act: string): void {
  const canvas = document.querySelector<HTMLCanvasElement>('#anPreview');
  if (!canvas) return;
  const now = zoom ?? fitZoom(canvas);
  if (act === 'zoom-fit') zoom = null;
  else if (act === 'zoom-1') zoom = 1;
  else if (act === 'zoom-in') zoom = ZOOMS.find((z) => z > now + 1e-3) ?? ZOOMS.at(-1)!;
  else if (act === 'zoom-out') zoom = [...ZOOMS].reverse().find((z) => z < now - 1e-3) ?? ZOOMS[0]!;
  applyZoom();
}

/** Lance l'aperçu de la planche dans #anPreview. */
export async function startPreview(src: string, entry: SheetEntry): Promise<void> {
  const image = new Image();
  image.src = src;
  await image.decode().catch(() => {});
  const canvas = document.querySelector<HTMLCanvasElement>('#anPreview');
  if (!canvas) return;
  const { frameWidth: w, frameHeight: h } = entry;
  const columns = Math.min(COLUMNS, Math.max(1, entry.animations.length));
  const rows = Math.ceil(entry.animations.length / columns);
  canvas.width = w * columns;
  canvas.height = (h + LABEL) * rows;
  applyZoom();
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const start = performance.now();
  stopPreview();
  timer = setInterval(() => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const t = (performance.now() - start) / 1000;
    entry.animations.forEach((a, i) => {
      const x = (i % columns) * w;
      const y = Math.floor(i / columns) * (h + LABEL);
      const n = Math.floor(t * a.fps);
      const frame = a.loop ? n % a.frames : Math.min(n % (a.frames + 6), a.frames - 1);
      drawFrame(ctx, image, entry, a.row, frame, x, y, 1);
      ctx.fillStyle = '#fff';
      ctx.font = '14px monospace';
      ctx.fillText(a.label.slice(0, 28), x + 4, y + h + LABEL - 4);
    });
  }, 1000 / 30);
}
