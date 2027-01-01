/* Réglages d'un héros, dans un volet du bas : style de combat, taille, couleur, où il en est pour chaque jeu,
   et les actions rares (départ guidé, nouvelle tenue, image de garde, .zip, suppression). Ils ne prennent
   plus de place dans la fiche, qui ne montre que les images. */
import { exportCharacterZip, saveCharacterSettings } from '../assets/character-files';
import { exportChanges, hasRepoLayer, pendingChanges, settingsChanges } from '../assets/local-changes';
import { ensureSprites } from '../assets/repo-characters';
import { hasSprite, spriteCount, spriteEntry } from '../assets/sprite-store';
import { escapeHtml } from '../core/text';
import { GAMES, STYLES, STYLE_IDS, gamePoses } from '../catalog/needs';
import { SIZES, restyleCharacter, styleUsers } from '../catalog/roster';
import { SPRITE_BY_KEY } from '../catalog/sprite-poses';
import type { Character, StyleId } from '../catalog/types';
import { exportSheets } from './animations';
import { closeSheet, openSheet } from './bottom-sheet';
import { $, on, shareOrDownloadImage, toast } from './dom';
import { icon } from './icons';

export const SIZE_OPTIONS = SIZES.map(
  (s) => `<option value="${s.value}"${s.value === 1 ? ' selected' : ''}>${s.label}</option>`,
).join('');

export const SETTINGS_HTML = `<div id="hsSheet" class="hidden">
    <div class="sheetHead"><h3>Réglages de <span id="hsName"></span></h3><button class="iconBtn" data-hs="close" aria-label="Fermer">${icon('close')}</button></div>
    <div class="fields">
      <label class="wide">Style de combat <select id="edStyle"></select></label>
      <label>Taille <select id="edSize">${SIZE_OPTIONS}</select></label>
      <label>Couleur <input type="color" id="edCol"></label>
    </div>
    <div id="styleNote"></div>
    <h4>Images fixes, jeu par jeu</h4>
    <div id="hsGames"></div>
    <h4>Actions</h4>
    <div class="menuList">
      <button data-hs="start">Départ guidé du héros</button>
      <button data-hs="tenue">Nouvelle tenue</button>
      <button data-hs="garde">Partager / enregistrer l'image de garde</button>
      <button data-hs="zip">Télécharger toutes ses poses (.zip)</button>
      <button data-hs="changes" id="hsChanges">Télécharger ses poses modifiées (.zip)</button>
      <button data-hs="sheets">Télécharger ses animations importées (.zip)</button>
      <button data-hs="delete" id="edDel" class="danger">Supprimer le personnage</button>
    </div>
  </div>`;

/** Styles connus des jeux, avec leur identifiant. */
const STYLE_LIST = STYLE_IDS.map((id) => ({ id, ...STYLES[id]! }));

/**
 * Liste des styles : les styles libres d'abord, puis ceux déjà pris (avec le nom de qui les a),
 * pour que chaque personnage ait de préférence un style à lui.
 * @param owner personnage dont on choisit le style (son propre style compte comme libre pour lui)
 */
export function fillStyleSelect(select: HTMLSelectElement, value?: StyleId, owner?: Character): void {
  const option = (s: (typeof STYLE_LIST)[number]) => {
    const users = styleUsers(s.id, owner).map((c) => c.name);
    const taken = users.length ? ` · pris par ${users.join(', ')}` : '';
    const archetype = s.archetype ? ` (${s.archetype})` : '';
    return `<option value="${s.id}">${escapeHtml(`${s.label}${archetype} — ${s.hint ?? ''}${taken}`)}</option>`;
  };
  const free = STYLE_LIST.filter((s) => !styleUsers(s.id, owner).length);
  const taken = STYLE_LIST.filter((s) => styleUsers(s.id, owner).length);
  select.innerHTML =
    `<optgroup label="Styles libres">${free.map(option).join('')}</optgroup>` +
    (taken.length ? `<optgroup label="Déjà pris">${taken.map(option).join('')}</optgroup>` : '');
  // nouveau personnage : on propose d'emblée le premier style libre
  select.value = value ?? free[0]?.id ?? STYLE_LIST[0]!.id;
  if (value) select.value = value;
}

/** Où en est le personnage pour chaque jeu qui utilise la banque : images fournies sur images demandées. */
function gamesHtml(char: Character): string {
  // un jeu qui ne demande aucune image de personnage (ex. multimon seulement) n'est pas listé
  const rows = GAMES.filter((game) => gamePoses(game, char.styleId).length).map((game) => {
    const keys = gamePoses(game, char.styleId);
    const done = keys.filter((key) => hasSprite(char.id, key)).length;
    const mark = done === keys.length ? '✓' : `il en manque ${keys.length - done}`;
    return `<li><b>${escapeHtml(game.label)}</b> : ${done} / ${keys.length} ${mark}</li>`;
  });
  return `<ul class="games">${rows.join('')}</ul>`;
}

/** Liste des changements faits sur cet appareil à un personnage de la banque. */
function changesHtml(char: Character): string {
  if (!hasRepoLayer(char.id)) {
    const count = pendingChanges(char.id).length;
    return count
      ? `<div class="changes"><b>✎ Nouveau personnage, pas encore dans la banque</b> : ${count} image${count > 1 ? 's' : ''} à envoyer. Utilise « Exporter » en haut de l’écran.</div>`
      : '<div class="changes">Nouveau personnage : importe au moins sa garde, puis « Exporter » en haut de l’écran.</div>';
  }
  const changes = pendingChanges(char.id);
  if (!changes.length)
    return '<div class="changes">Aucun changement par rapport à la version de la banque.</div>';
  const items = changes
    .map(
      (c) =>
        `<li>${escapeHtml(SPRITE_BY_KEY[c.key].label)} — ${c.kind === 'image' ? 'image remplacée' : 'taille / position'}</li>`,
    )
    .join('');
  return `<div class="changes"><b>✎ ${changes.length} changement${changes.length > 1 ? 's' : ''} à envoyer</b> avec « Exporter », en haut de l’écran :<ul>${items}</ul></div>`;
}

/** Ce que permet le style choisi, et un avertissement s'il est déjà celui d'un autre personnage. */
function styleNote(char: Character): string {
  const { style } = char;
  const tags = (style.tags ?? []).map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('');
  const others = styleUsers(char.styleId, char).map((c) => c.name);
  const warning = others.length
    ? `<div class="warn">⚠ Ce style est aussi celui de ${escapeHtml(others.join(', '))}. Un style libre rendra les combats plus variés.</div>`
    : '';
  return `<div class="styleInfo"><b>${escapeHtml(style.archetype ?? style.label)}</b> ${tags}<div class="moves">${escapeHtml(style.hint ?? '')}</div>${warning}</div>`;
}

/** La taille proposée la plus proche (pour afficher une taille venue d'un fichier). */
const sizeChoice = (size: number): number =>
  SIZES.reduce((best, s) => (Math.abs(s.value - size) < Math.abs(best - size) ? s.value : best), 1 as number);

let char: Character | null = null;

function render(c: Character): void {
  $('#hsName').textContent = c.name;
  fillStyleSelect($<HTMLSelectElement>('#edStyle'), c.styleId, c);
  $('#styleNote').innerHTML = styleNote(c);
  $<HTMLInputElement>('#edCol').value = c.color;
  $<HTMLSelectElement>('#edSize').value = String(sizeChoice(c.size));
  $('#hsGames').innerHTML = gamesHtml(c) + changesHtml(c);
  $('#hsChanges').classList.toggle('hidden', !hasRepoLayer(c.id));
  // seul un personnage créé sur cet appareil se supprime
  $('#edDel').classList.toggle('hidden', !(c.custom && !c.repo));
}

export function openSettings(c: Character): void {
  char = c;
  render(c);
  openSheet($('#hsSheet'));
}

async function download(c: Character, what: 'zip' | 'changes'): Promise<void> {
  if (what === 'zip' && !spriteCount(c.id)) return toast('Aucune image à exporter pour ce personnage');
  if (what === 'changes' && !pendingChanges(c.id).length && !settingsChanges(c).length)
    return toast('Aucun changement à envoyer pour ce personnage');
  toast('Préparation du fichier…');
  await ensureSprites(c.id, 'all');
  await (what === 'zip' ? exportCharacterZip(c) : exportChanges(c));
}

/** L'image de garde du héros, à joindre aux prompts. */
export function shareGarde(c: Character): void {
  const garde = spriteEntry(c.id, 'idle');
  if (!garde) return toast('Ce personnage n’a pas encore d’image de garde');
  void shareOrDownloadImage(garde.img, `${c.id}-garde.png`);
}

/** Ce que la fiche fait quand un réglage change ou qu'une action est choisie. */
export interface SettingsActions {
  refresh: () => void;
  start: (c: Character) => void;
  tenue: () => void;
  remove: () => void;
}

export function initSettings(actions: SettingsActions): void {
  const change = (selector: string, apply: (c: Character, value: string) => void) =>
    on(
      selector,
      (event) => {
        if (!char) return;
        apply(char, (event.target as HTMLInputElement | HTMLSelectElement).value);
        saveCharacterSettings(char);
        render(char);
        actions.refresh();
      },
      'change',
    );
  // les images déjà fournies sont conservées : celles du nouveau style apparaissent comme manquantes
  change('#edStyle', (c, value) => restyleCharacter(c, value as StyleId));
  change('#edSize', (c, value) => (c.size = Number(value)));
  change('#edCol', (c, value) => {
    c.color = value;
    restyleCharacter(c, c.styleId);
  });
  on('#hsSheet', (event) => {
    const act = (event.target as HTMLElement).closest<HTMLElement>('[data-hs]')?.dataset.hs;
    if (!char || !act) return;
    if (act === 'garde') return shareGarde(char);
    if (act === 'zip' || act === 'changes') return void download(char, act);
    if (act === 'sheets') return void exportSheets(char);
    closeSheet();
    if (act === 'start') actions.start(char);
    if (act === 'tenue') actions.tenue();
    if (act === 'delete') actions.remove();
  });
}
