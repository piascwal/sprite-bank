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
import { icon } from './icons';
import { HERO_QUARTIER, isHeroElement } from './quartiers';

const GAME_KEY = 'sb-hero-game';

export const HOME_HTML = `
  <div id="chHome">
    <div class="pageHead"><h1>Héros</h1><button class="nav sm" id="chNewBtn">${icon('plus')}<span>Nouveau</span></button></div>
    <div id="heroGame" class="chips" role="group" aria-label="Jeu"></div>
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

/** Choisit le jeu (vide : tous), pour l'accueil et la fiche des héros. */
export function chooseGame(id: string): void {
  gameId = id;
  try {
    localStorage.setItem(GAME_KEY, id);
  } catch {
    // stockage indisponible : le choix vaut pour cette visite
  }
}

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
    : `<span class="heroInitial" style="--c:${c.color}">${escapeHtml(c.name.slice(0, 1))}</span>`;
}

function card(c: Character, s: HeroStatus | null): string {
  const todo = !s ? '&nbsp;' : s.missing ? `${s.missing} à créer` : 'Complet';
  const pending = s?.pending ? `<i class="heroPending" title="À exporter">${s.pending}</i>` : '';
  return `<button class="heroCard" data-hero="${escapeHtml(c.id)}">${face(c)}<b>${escapeHtml(c.name)}</b><small${s && !s.missing ? ' class="ok"' : ''}>${todo}</small>${pending}</button>`;
}

/** Dessine la grille tout de suite, puis ses pastilles une fois les planches et le quartier lus. */
export async function renderHome(): Promise<void> {
  const current = chosenGame()?.game ?? '';
  const chip = (id: string, label: string) =>
    `<button class="chip" data-game="${id}" aria-pressed="${id === current}">${escapeHtml(label)}</button>`;
  $('#heroGame').innerHTML =
    chip('', 'Tous les jeux') +
    heroGames()
      .map((g) => chip(g.game, g.label))
      .join('');
  const grid = $('#heroGrid');
  grid.innerHTML = roster.map((c) => card(c, null)).join('');
  await Promise.all(roster.map((c) => preloadAnimations(c)));
  const game = chosenGame();
  const all = await Promise.all(roster.map((c) => statusOf(c, game)));
  // un autre jeu a été choisi pendant le calcul : son propre passage écrira la grille
  if (chosenGame() !== game) return;
  grid.innerHTML = roster.map((c, i) => card(c, all[i]!)).join('');
}

/** @param open ouvre la fiche d'un héros */
export function initHome(open: (id: string) => void): void {
  on('#heroGrid', (event) => {
    const id = (event.target as HTMLElement).closest<HTMLElement>('[data-hero]')?.dataset.hero;
    if (id) open(id);
  });
  on('#heroGame', (event) => {
    const id = (event.target as HTMLElement).closest<HTMLElement>('[data-game]')?.dataset.game;
    if (id === undefined) return;
    const scroll = $('#heroGame').scrollLeft;
    chooseGame(id);
    void renderHome();
    $('#heroGame').scrollLeft = scroll;
  });
}

/** Les poses de la fiche : celles du jeu choisi en haut de l'accueil (l'image de garde toujours). */
export function shownPoses(char: Character): SpritePoseSpec[] {
  const game = chosenGame();
  const asked = game && new Set(wantedPoses(char.styleId, game));
  return spritePosesFor(char).filter((p) => !asked || asked.has(p.key) || p.key === 'idle');
}
