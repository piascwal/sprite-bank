/* Galerie des animations d'un héros (« Voir ») : une vignette vivante par planche, qui joue ses mouvements
   l'un après l'autre. On voit d'un coup d'œil ce qui existe ; la toucher ouvre le détail. Seules les vignettes
   à l'écran chargent leur image et s'animent, pour rester fluide sur téléphone. */
import { drawFrame } from '../assets/sheet-import';
import { escapeHtml } from '../core/text';
import type { SheetEntry } from '../catalog/anim-types';

export interface GalleryCard {
  id: string;
  label: string;
  src: string;
  entry: SheetEntry;
  /** Étiquettes d'état (à régénérer, à vérifier, pas encore exportée), déjà en HTML. */
  tags: string;
}

/** Secondes passées sur chaque mouvement d'une planche. */
const SECONDS = 1.8;
const STEP_MS = 1000 / 12;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

interface Player {
  canvas: HTMLCanvasElement;
  card: GalleryCard;
  image: HTMLImageElement | null;
}

let players = new Map<Element, Player>();
let onScreen = new Set<Player>();
let observer: IntersectionObserver | null = null;
let timer: ReturnType<typeof setInterval> | undefined;

export function cardHtml(c: GalleryCard): string {
  const n = c.entry.animations.length;
  return `<button class="card" data-sheet="${c.id}" data-act="open"><canvas data-play="${c.id}"></canvas>
    <span class="cl">${escapeHtml(c.label)}</span><small>${n} mouvement${n > 1 ? 's' : ''}</small>${c.tags}</button>`;
}

function draw(p: Player, seconds: number): void {
  if (!p.image?.complete || !p.image.naturalWidth) return;
  const { animations, frameWidth: w, frameHeight: h } = p.card.entry;
  const a = animations[Math.floor(seconds / SECONDS) % animations.length];
  if (!a) return;
  if (p.canvas.width !== w) [p.canvas.width, p.canvas.height] = [w, h];
  const ctx = p.canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);
  const n = Math.floor((seconds % SECONDS) * a.fps);
  drawFrame(ctx, p.image, p.card.entry, a.row, a.loop ? n % a.frames : Math.min(n, a.frames - 1), 0, 0, 1);
}

/** Anime les vignettes de la liste. */
export function playGallery(root: HTMLElement, cards: readonly GalleryCard[]): void {
  stopGallery();
  const byId = new Map(cards.map((c) => [c.id, c]));
  observer = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const p = players.get(e.target);
        if (!p) continue;
        if (!e.isIntersecting) {
          onScreen.delete(p);
          continue;
        }
        onScreen.add(p);
        if (p.image) continue;
        p.image = new Image();
        p.image.onload = () => draw(p, 0);
        p.image.src = p.card.src;
      }
    },
    { rootMargin: '150px' },
  );
  for (const canvas of root.querySelectorAll<HTMLCanvasElement>('[data-play]')) {
    const card = byId.get(canvas.dataset.play!);
    if (!card) continue;
    players.set(canvas, { canvas, card, image: null });
    observer.observe(canvas);
  }
  if (still) return;
  const start = performance.now();
  timer = setInterval(() => {
    const seconds = (performance.now() - start) / 1000;
    for (const p of onScreen) draw(p, seconds);
  }, STEP_MS);
}

export function stopGallery(): void {
  clearInterval(timer);
  observer?.disconnect();
  observer = null;
  players = new Map();
  onScreen = new Set();
}
