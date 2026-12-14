/* Banc d'essai des planches d'animation d'un personnage (onglet Animations) : un défilé qui joue chaque
   animation en grand, l'une après l'autre, puis chaque animation seule dans sa case, avec ralenti, cases
   et ligne de sol, et pelure d'oignon (image précédente en transparence) pour repérer d'un coup d'œil une
   image qui saute, une image retournée ou un personnage qui change de taille. */
import { escapeHtml } from '../core/text';
import type { SheetAnimation, SheetEntry } from '../catalog/anim-types';
import { $ } from './dom';

/** Une planche à montrer : son image (banque ou import) et sa description. */
export interface BenchSheet {
  src: string;
  entry: SheetEntry;
  local: boolean;
  /** Groupe (type de jeu) : le banc range les animations sous ce titre, dans l'ordre reçu. */
  group?: string;
}

export const BENCH_HTML = `
  <div id="anBench" class="hidden">
    <canvas id="anParade"></canvas>
    <p class="note" id="anParadeName"></p>
    <div class="row">
      <button class="nav sm alt" data-bench="slow">RALENTI ×4</button>
      <button class="nav sm alt" data-bench="grid">CASES ET SOL</button>
      <button class="nav sm alt" data-bench="onion">PELURE D'OIGNON</button>
    </div>
    <div class="anBenchGrid" id="anBenchGrid"></div>
  </div>`;

interface Clip {
  entry: SheetEntry;
  group?: string;
  anim: SheetAnimation;
  image: HTMLImageElement;
  canvas?: HTMLCanvasElement;
}

/** Durée d'une animation dans le défilé (au moins deux tours pour une boucle). */
const PARADE_SECONDS = 2.2;

const options = { slow: false, grid: false, onion: false };
let clips: Clip[] = [];
let frameRequest = 0;
let clock = 0;
let last = 0;
/** Mouvement réduit demandé par l'appareil : une seule image, sans animation. */
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

const frameAt = (clip: Clip, t: number): number => {
  const n = Math.floor(t * clip.anim.fps);
  return clip.anim.loop ? n % clip.anim.frames : Math.min(n % (clip.anim.frames + 4), clip.anim.frames - 1);
};

/** Dessine une image d'animation, pieds au milieu du bas de la zone (x, bas), à la hauteur `h`. */
function drawClip(
  ctx: CanvasRenderingContext2D,
  clip: Clip,
  frame: number,
  x: number,
  bottom: number,
  h: number,
) {
  const { frameWidth: fw, frameHeight: fh } = clip.entry;
  const w = (fw * h) / fh;
  ctx.drawImage(clip.image, frame * fw, clip.anim.row * fh, fw, fh, x - w / 2, bottom - h, w, h);
}

function fit(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ratio = Math.min(2, devicePixelRatio || 1);
  const box = canvas.getBoundingClientRect();
  const w = Math.max(1, Math.round(box.width * ratio));
  const h = Math.max(1, Math.round(box.height * ratio));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return ctx;
}

function drawCell(clip: Clip, t: number): void {
  const ctx = fit(clip.canvas!);
  const { width: W, height: H } = ctx.canvas;
  ctx.clearRect(0, 0, W, H);
  const { frameWidth: fw, frameHeight: fh } = clip.entry;
  const h = Math.min(H * 0.94, (W * 0.94 * fh) / fw);
  const bottom = H * 0.97;
  const frame = frameAt(clip, t);
  if (options.grid) {
    const w = (fw * h) / fh;
    ctx.strokeStyle = '#ff4d6d99';
    ctx.lineWidth = 1;
    ctx.strokeRect(W / 2 - w / 2, bottom - h, w, h);
    ctx.beginPath();
    // ligne de sol du gabarit (sous laquelle restent quelques pixels de marge)
    const ground = bottom - (h * (fh - clip.entry.sol)) / fh;
    ctx.moveTo(0, ground);
    ctx.lineTo(W, ground);
    ctx.moveTo(W / 2, 0);
    ctx.lineTo(W / 2, H);
    ctx.stroke();
  }
  if (options.onion) {
    ctx.globalAlpha = 0.3;
    drawClip(ctx, clip, (frame + clip.anim.frames - 1) % clip.anim.frames, W / 2, bottom, h);
    ctx.globalAlpha = 1;
  }
  drawClip(ctx, clip, frame, W / 2, bottom, h);
}

function drawParade(t: number): void {
  const canvas = document.querySelector<HTMLCanvasElement>('#anParade');
  if (!canvas || !clips.length) return;
  const ctx = fit(canvas);
  const { width: W, height: H } = ctx.canvas;
  const index = Math.floor(t / PARADE_SECONDS) % clips.length;
  const clip = clips[index]!;
  const local = t % PARADE_SECONDS;
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#3a1f45');
  sky.addColorStop(1, '#f07a4a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#4b2433';
  ctx.fillRect(0, H * 0.84, W, H * 0.16);
  ctx.fillStyle = '#00000055';
  ctx.beginPath();
  ctx.ellipse(W / 2, H * 0.85, H * 0.12, H * 0.02, 0, 0, 7);
  ctx.fill();
  drawClip(ctx, clip, frameAt(clip, local), W / 2, H * 0.86, H * 0.72);
  const name = `${clip.anim.label} · ${clip.entry.label} · image ${frameAt(clip, local) + 1} / ${clip.anim.frames}`;
  const label = $('#anParadeName');
  if (label.textContent !== name) label.textContent = name;
}

function tick(now: number): void {
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
  last = now;
  clock += dt * (options.slow ? 0.25 : 1);
  drawParade(clock);
  for (const clip of clips) if (clip.canvas) drawCell(clip, clock);
  if (!still) frameRequest = requestAnimationFrame(tick);
}

/** Montre le banc d'essai de ces planches (vide : le banc est caché). */
export function showBench(sheets: BenchSheet[]): void {
  cancelAnimationFrame(frameRequest);
  const bench = $('#anBench');
  bench.classList.toggle('hidden', !sheets.length);
  if (!sheets.length) return;
  clips = sheets.flatMap(({ src, entry, group }) => {
    const image = new Image();
    image.src = src;
    return entry.animations.map((anim) => ({ entry, anim, image, group }));
  });
  $('#anBenchGrid').innerHTML = clips
    .map(
      (c, i) =>
        (c.group && c.group !== clips[i - 1]?.group
          ? `<h4 class="anBenchGroup">${escapeHtml(c.group)}</h4>`
          : '') +
        `<div class="anCell"><canvas data-clip="${i}"></canvas><b>${escapeHtml(c.anim.label)}</b><small>${escapeHtml(c.entry.label)} · ${c.anim.frames} images · ${c.anim.fps} i/s${c.anim.loop ? ' · boucle' : ''}</small></div>`,
    )
    .join('');
  clips.forEach((c, i) => (c.canvas = document.querySelector<HTMLCanvasElement>(`[data-clip="${i}"]`)!));
  last = performance.now();
  frameRequest = requestAnimationFrame(tick);
}

export function initBench(): void {
  $('#anBench').addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLElement>('[data-bench]');
    const key = button?.dataset.bench as keyof typeof options | undefined;
    if (!button || !key) return;
    options[key] = !options[key];
    button.classList.toggle('alt', !options[key]);
  });
}
