/* Accueil de l'univers « Héros » : une tête par personnage, en grille, plutôt qu'une liste déroulante.
   Chaque tête dit ce qui manque pour le jeu choisi en haut (poses, planches d'animation, quartier) et ce qui
   attend un export sur cet appareil. La touche ouvre la fiche du héros. */
import { pendingChanges, settingsChanges } from '../assets/local-changes';
import { knowsSprite, repoImageUrl } from '../assets/repo-characters';
import { importedSheets } from '../assets/sheet-store';
import { escapeHtml } from '../core/text';
import { sheetsFor } from '../catalog/anim-sheets';
import { heroGames, wantedPoses, wantsElement, wantsSheet } from '../catalog/game-needs';
import { roster } from '../catalog/roster';
import { SPRITE_BY_KEY, type SpritePoseSpec } from '../catalog/sprite-poses';
import { spritePosesFor } from '../catalog/prompts';
import type { Character, GameNeeds } from '../catalog/types';
import { sheetTodo } from '../assets/redo-list';
import { animCounts, hasSheet, preloadAnimations } from './animations';
import { $, on } from './dom';
import { HERO_QUARTIER, isHeroElement } from './quartiers';

const GAME_KEY = 'sb-hero-game';

export const HOME_HTML = `
  <div id="chHome">
    <div class="row heroTools">
      <label class="heroGame">Jeu <select id="heroGame"></select></label>
      <button class="nav sm" id="chNewBtn">＋ NOUVEAU HÉROS</button>
    </div>
    <p class="heroHint">Pastille orange : ce qui manque pour le jeu choisi. En jaune : ce qui attend l'export.</p>
    <div id="heroGrid" class="heroGrid"></div>
  </div>`;

let gameId = readGame();

function readGame(): string {
  try {
    return localStorage.getItem(GAME_KEY) ?? '';
  } catch {
    return '';
  }
}

/** Le jeu choisi en haut (aucun : ce qu'au moins un jeu demande). */
export const chosenGame = (): GameNeeds | undefined => heroGames().find((g) => g.game === gameId);

interface HeroStatus {
  missing: number;
  pending: number;
}

async function statusOf(c: Character, game: GameNeeds | undefined): Promise<HeroStatus> {
  const poses = wantedPoses(c.styleId, game).filter((k) => k in SPRITE_BY_KEY && !knowsSprite(c.id, k));
  const sheets = animCounts(c)
    ? sheetsFor(c).filter(
        (s) =>
          wantsSheet(s, game) &&
          (!hasSheet(c.id, s.id) || !!sheetTodo(c.id, s.id, importedSheets(c.id).get(s.id))),
      ).length
    : 0;
  const mine = (e: { id: string; category: string; hero?: string }) => e.hero === c.id && isHeroElement(e);
  const wanted = await HERO_QUARTIER.stats((e) => mine(e) && wantsElement(e, game));
  const all = await HERO_QUARTIER.stats(mine);
  const sprites = pendingChanges(c.id).length + (settingsChanges(c).length ? 1 : 0);
  return {
    missing: poses.length + sheets + (wanted.total - wanted.ready),
    pending: sprites + importedSheets(c.id).size + all.pending,
  };
}

function face(c: Character): string {
  const src = repoImageUrl(c.id, 'head_ready') ?? repoImageUrl(c.id, 'portrait');
  return src
    ? `<img src="${src}" alt="" loading="lazy" />`
    : `<span class="heroInitial" style="background:${c.color}">${escapeHtml(c.name.slice(0, 1))}</span>`;
}

function card(c: Character, s: HeroStatus | null): string {
  const badge = !s
    ? ''
    : s.missing
      ? `<span class="heroMiss">${s.missing}</span>`
      : '<span class="heroOk">✓</span>';
  const pending = s?.pending ? `<small class="heroPending">${s.pending} à envoyer</small>` : '';
  return `<button class="heroCard" data-hero="${escapeHtml(c.id)}">${face(c)}<b>${escapeHtml(c.name)}</b>${pending}${badge}</button>`;
}

/** Dessine la grille tout de suite, puis ses pastilles une fois les planches et le quartier lus. */
export async function renderHome(): Promise<void> {
  const select = $<HTMLSelectElement>('#heroGame');
  select.innerHTML =
    '<option value="">Tous les jeux</option>' +
    heroGames()
      .map((g) => `<option value="${g.game}">${escapeHtml(g.label)}</option>`)
      .join('');
  select.value = chosenGame() ? gameId : '';
  const grid = $('#heroGrid');
  grid.innerHTML = roster.map((c) => card(c, null)).join('');
  await Promise.all(roster.map((c) => preloadAnimations(c)));
  const game = chosenGame();
  const all = await Promise.all(roster.map((c) => statusOf(c, game)));
  grid.innerHTML = roster.map((c, i) => card(c, all[i]!)).join('');
}

/** @param open ouvre la fiche d'un héros */
export function initHome(open: (id: string) => void): void {
  on('#heroGrid', (event) => {
    const id = (event.target as HTMLElement).closest<HTMLElement>('[data-hero]')?.dataset.hero;
    if (id) open(id);
  });
  on(
    '#heroGame',
    (event) => {
      gameId = (event.target as HTMLSelectElement).value;
      try {
        localStorage.setItem(GAME_KEY, gameId);
      } catch {
        // stockage indisponible : le choix vaut pour cette visite
      }
      void renderHome();
    },
    'change',
  );
}

/** Les poses de la fiche : celles du jeu choisi en haut de l'accueil (l'image de garde toujours). */
export function shownPoses(char: Character): SpritePoseSpec[] {
  const game = chosenGame();
  const asked = game && new Set(wantedPoses(char.styleId, game));
  return spritePosesFor(char).filter((p) => !asked || asked.has(p.key) || p.key === 'idle');
}
