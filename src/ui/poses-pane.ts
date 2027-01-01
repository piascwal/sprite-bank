/* Les poses fixes d'un héros (une image par pose). « Voir » montre celles qui existent ; « À créer » propose
   d'abord les planches de 6 poses, puis les images qui se font une par une (décor, portrait, effets, animal),
   et garde les prompts d'une seule pose dans un repli. */
import { pendingChange } from '../assets/local-changes';
import { hasSprite, spriteEntries } from '../assets/sprite-store';
import { escapeHtml } from '../core/text';
import { sheetKind } from '../catalog/pose-sheet';
import { buildPrompt } from '../catalog/prompts';
import { SPRITE_BY_KEY, SPRITE_POSES, type SpritePoseSpec } from '../catalog/sprite-poses';
import type { Character } from '../catalog/types';
import { $, copyText, newCanvas, on, toast } from './dom';
import { creating } from './hero-mode';
import { chosenGame, shownPoses } from './heroes-home';
import { drawPoseThumbnail, openPoseModal } from './pose-modal';
import { POSE_SHEET_HTML, renderPoseSheets } from './pose-sheet';

export const POSES_HTML = `<div id="paneSprites">
    <div id="chInfo"></div>
    ${POSE_SHEET_HTML}
    <div id="chGrid"></div>
    <details class="fold hidden" id="chSingles"><summary>Faire une pose à la fois</summary>
      <p class="note">Utile pour refaire une pose ratée dans une planche : chaque pose garde son propre prompt.</p>
      <div id="chSingleGrid"></div>
      <div class="row"><button class="nav sm alt" id="chCopyAll">Copier tous les prompts manquants</button></div>
    </details>
  </div>`;

let char: Character | null = null;
let refresh: () => void = () => {};

/** Les poses qui existent : celles du jeu choisi, puis celles d'autres styles gardées si aucun jeu n'est choisi. */
export function readyPoses(c: Character): { poses: SpritePoseSpec[]; kept: SpritePoseSpec[] } {
  const wanted = shownPoses(c);
  const keys = new Set(wanted.map((p) => p.key));
  const kept = chosenGame() ? [] : spriteEntries(c.id).filter(([key]) => !keys.has(key));
  return {
    poses: wanted.filter((p) => hasSprite(c.id, p.key)),
    kept: kept.map(([key]) => SPRITE_BY_KEY[key]),
  };
}

export const missingPoses = (c: Character): SpritePoseSpec[] =>
  shownPoses(c).filter((p) => !hasSprite(c.id, p.key));

function poseCard(c: Character, spec: SpritePoseSpec): HTMLButtonElement {
  const card = document.createElement('button');
  card.className = `card${hasSprite(c.id, spec.key) ? '' : ' miss'}`;
  const [canvas, ctx] = newCanvas(240);
  drawPoseThumbnail(ctx, 240, c, spec);
  card.appendChild(canvas);
  const change = pendingChange(c.id, spec.key) ? '<span class="tag local">À envoyer</span>' : '';
  card.insertAdjacentHTML('beforeend', `<span class="cl">${escapeHtml(spec.label)}</span>${change}`);
  card.addEventListener('click', () => openPoseModal(c, spec.key, refresh));
  return card;
}

/** Une section : un titre, puis une vignette par image. Rien si elle est vide. */
function addSection(grid: HTMLElement, c: Character, title: string, specs: SpritePoseSpec[]): void {
  if (!specs.length) return;
  grid.insertAdjacentHTML(
    'beforeend',
    `<h3 class="secTitle">${escapeHtml(title)} <small>${specs.length}</small></h3>`,
  );
  const box = document.createElement('div');
  box.className = 'grid';
  for (const spec of specs) box.appendChild(poseCard(c, spec));
  grid.appendChild(box);
}

function renderGallery(c: Character, grid: HTMLElement): void {
  const { poses, kept } = readyPoses(c);
  const common = new Set<string>(SPRITE_POSES.map((p) => p.key));
  const heads = poses.filter((p) => p.head);
  const body = poses.filter((p) => !p.head);
  addSection(
    grid,
    c,
    'Poses de base',
    body.filter((p) => common.has(p.key)),
  );
  addSection(
    grid,
    c,
    `Coups spéciaux · ${c.style.label}`,
    body.filter((p) => !common.has(p.key)),
  );
  addSection(grid, c, 'Grosse tête', heads);
  addSection(grid, c, 'Gardées d’un autre style', kept);
  if (!grid.firstChild)
    grid.innerHTML = '<p class="empty">Aucune pose pour l’instant. Passe dans « À créer ».</p>';
}

function renderTodo(c: Character, grid: HTMLElement): void {
  const missing = missingPoses(c);
  const inSheets = missing.filter((p) => p.key !== 'idle' && sheetKind(p.key));
  renderPoseSheets(
    c,
    inSheets.map((p) => p.key),
  );
  addSection(
    grid,
    c,
    'À faire une par une',
    missing.filter((p) => !inSheets.includes(p)),
  );
  const singles = $('#chSingleGrid');
  singles.innerHTML = '';
  addSection(singles, c, 'Toutes les poses de ces planches', inSheets);
  $('#chSingles').classList.toggle('hidden', !inSheets.length);
  if (!missing.length) grid.innerHTML = '<p class="empty">Toutes les poses sont là.</p>';
}

/** Dessine les poses de ce héros, selon le mode de la fiche. */
export function renderPoses(c: Character): void {
  char = c;
  $('#chInfo').textContent = '';
  const grid = $('#chGrid');
  grid.innerHTML = '';
  $('#psSheet').classList.toggle('hidden', !creating());
  $('#chSingles').classList.add('hidden');
  if (creating()) renderTodo(c, grid);
  else renderGallery(c, grid);
}

/** Les images du héros arrivent : rien à montrer encore. */
export function posesLoading(): void {
  $('#chInfo').textContent = 'Chargement des images…';
  $('#chGrid').innerHTML = '';
  $('#psSheet').innerHTML = '';
  $('#chSingles').classList.add('hidden');
}

function copyMissingPrompts(): void {
  const c = char;
  const missing = c ? missingPoses(c) : [];
  if (!c || !missing.length) return toast('Aucune image manquante');
  const text = missing
    .map((p, i) => `### ${i + 1}. ${p.label}  →  fichier : ${p.key}.png\n${buildPrompt(c, p.key)}`)
    .join('\n\n');
  void copyText(text, `${missing.length} prompts copiés`);
}

/** @param redraw redessine la fiche (à la fermeture d'une pose) */
export function initPoses(redraw: () => void): void {
  refresh = redraw;
  on('#chCopyAll', copyMissingPrompts);
}
