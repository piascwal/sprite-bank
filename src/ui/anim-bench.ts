/* Banc d'essai des planches d'animation d'un personnage (volet Animations) : chaque animation seule dans
   sa case, rangée dans des replis (vue, genre de jeu, planche) tous fermés au départ pour trouver vite une
   catégorie sur téléphone, et un défilé qui joue en grand, l'une après l'autre, les animations des replis
   ouverts. Ralenti, cases et ligne de sol, et pelure d'oignon (image précédente en transparence) pour
   repérer d'un coup d'œil une image qui saute, une image retournée ou un personnage qui change de taille. */
import { escapeHtml } from '../core/text';
import type { SheetAnimation, SheetEntry } from '../catalog/anim-types';
import { $ } from './dom';

/** Une planche à montrer : son image (banque ou import) et sa description. */
export interface BenchSheet {
  src: string;
  entry: SheetEntry;
  local: boolean;
  /** Replis où ranger la planche (ex. [« De côté », « Combat »]) ; la planche fait un dernier repli. */
  path?: string[];
}

export const BENCH_HTML = `
  <div id="anBench" class="hidden">
    <canvas id="anParade" class="hidden"></canvas>
    <p class="note" id="anParadeName"></p>
    <div class="row">
      <button class="nav sm alt" data-bench="slow">RALENTI ×4</button>
      <button class="nav sm alt" data-bench="grid">CASES ET SOL</button>
      <button class="nav sm alt" data-bench="onion">PELURE D'OIGNON</button>
    </div>
    <div id="anBenchGrid"></div>
  </div>`;

interface Clip {
  entry: SheetEntry;
  /** Replis, planche comprise. */
  path: string[];
  anim: SheetAnimation;
  image: HTMLImageElement;
  canvas?: HTMLCanvasElement;
}

/** Durée d'une animation dans le défilé (au moins deux tours pour une boucle). */
const PARADE_SECONDS = 2.2;

const options = { slow: false, grid: false, onion: false };
let clips: Clip[] = [];
/** Replis ouverts (par chemin), gardés tant que la page est ouverte. */
const opened = new Set<string>();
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

/** Une case est visible quand tous ses replis sont ouverts. */
const visible = (clip: Clip): boolean => !!clip.canvas && !clip.canvas.closest('details:not([open])');

function drawParade(t: number, shown: Clip[]): void {
  const canvas = $<HTMLCanvasElement>('#anParade');
  canvas.classList.toggle('hidden', !shown.length);
  if (!shown.length) {
    const hint = 'Ouvre une catégorie pour voir ses animations.';
    if ($('#anParadeName').textContent !== hint) $('#anParadeName').textContent = hint;
    return;
  }
  const ctx = fit(canvas);
  const { width: W, height: H } = ctx.canvas;
  const clip = shown[Math.floor(t / PARADE_SECONDS) % shown.length]!;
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
  const shown = clips.filter(visible);
  drawParade(clock, shown);
  for (const clip of shown) drawCell(clip, clock);
  if (!still) frameRequest = requestAnimationFrame(tick);
}

/** Montre le banc d'essai de ces planches (vide : le banc est caché). */
export function showBench(sheets: BenchSheet[]): void {
  cancelAnimationFrame(frameRequest);
  const bench = $('#anBench');
  bench.classList.toggle('hidden', !sheets.length);
  if (!sheets.length) return;
  clips = sheets.flatMap(({ src, entry, path = [] }) => {
    const image = new Image();
    image.src = src;
    return entry.animations.map((anim) => ({ entry, anim, image, path: [...path, entry.label] }));
  });
  $('#anBenchGrid').innerHTML = treeHtml(
    clips.map((c, i) => [c, i] as const),
    0,
  );
  clips.forEach((c, i) => (c.canvas = document.querySelector<HTMLCanvasElement>(`[data-clip="${i}"]`)!));
  last = performance.now();
  frameRequest = requestAnimationFrame(tick);
}

const cellHtml = (c: Clip, i: number): string =>
  `<div class="anCell"><canvas data-clip="${i}"></canvas><b>${escapeHtml(c.anim.label)}</b><small>${c.anim.frames} images · ${c.anim.fps} i/s${c.anim.loop ? ' · boucle' : ''}</small></div>`;

/** Replis imbriqués : un par valeur du chemin à ce niveau, dans l'ordre reçu ; au bout, les cases. */
function treeHtml(items: (readonly [Clip, number])[], depth: number): string {
  const leaves = items.filter(([c]) => c.path.length <= depth);
  const out = leaves.length
    ? [`<div class="anBenchGrid">${leaves.map(([c, i]) => cellHtml(c, i)).join('')}</div>`]
    : [];
  const keys = [
    ...new Set(
      items.filter(([c]) => c.path.length > depth).map(([c]) => c.path.slice(0, depth + 1).join(' › ')),
    ),
  ];
  for (const key of keys) {
    const inside = items.filter(([c]) => c.path.slice(0, depth + 1).join(' › ') === key);
    const label = inside[0]![0].path[depth]!;
    out.push(
      `<details class="anFold depth${depth}" data-fold="${escapeHtml(key)}"${opened.has(key) ? ' open' : ''}>` +
        `<summary><span>${escapeHtml(label)}</span><span class="anCount">${inside.length}</span></summary>` +
        `${treeHtml(inside, depth + 1)}</details>`,
    );
  }
  return out.join('');
}

export function initBench(): void {
  $('#anBenchGrid').addEventListener(
    'toggle',
    (event) => {
      const fold = event.target as HTMLDetailsElement;
      const key = fold.dataset.fold;
      if (!key) return;
      if (fold.open) opened.add(key);
      else opened.delete(key);
      if (still) tick(performance.now());
    },
    true,
  );
  $('#anBench').addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLElement>('[data-bench]');
    const key = button?.dataset.bench as keyof typeof options | undefined;
    if (!button || !key) return;
    options[key] = !options[key];
    button.classList.toggle('alt', !options[key]);
  });
}
