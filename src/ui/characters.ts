/* Univers « Héros » : l'accueil en grille de têtes (heroes-home.ts), puis la fiche d'un héros. La fiche a deux
   usages, VOIR ce qui existe et À CRÉER ce qui manque (char-panes.ts), et ses réglages sont dans un volet à
   part (hero-settings.ts). */
import { saveCustomCharacters } from '../assets/character-files';
import { ensureSprites, isLoaded, repoImageUrl } from '../assets/repo-characters';
import { hasSprite, removeCharacterSprites, spriteCount } from '../assets/sprite-store';
import { pick } from '../core/math';
import { escapeHtml, slug } from '../core/text';
import { addCharacter, characterById, removeCharacter, roster } from '../catalog/roster';
import type { Character, StyleId } from '../catalog/types';
import { ANIMS_HTML, hideAnimations, initAnimations } from './animations';
import { PANES_HTML, initPanes, showPane, updatePanes } from './char-panes';
import { initCreation, refreshCreation } from './creation-prompt';
import { $, on, toast } from './dom';
import { SETTINGS_HTML, SIZE_OPTIONS, fillStyleSelect, initSettings, openSettings } from './hero-settings';
import { START_HTML, initStart, openStart, renderStart } from './hero-start';
import { HOME_HTML, initHome, renderHome } from './heroes-home';
import { icon } from './icons';
import { POSE_MODAL_HTML, closePoseModal, initPoseModal } from './pose-modal';
import { initPoseSheets } from './pose-sheet';
import { POSES_HTML, initPoses, posesLoading, renderPoses } from './poses-pane';
import { HERO_ATTAQUES, HERO_QUARTIER } from './quartiers';
import { goBack, navigate } from './router';
import { TENUES_HTML, chosenTenue, initTenues, newTenue, showTenues } from './tenues';

export const CHARACTERS_HTML = `
  <div class="screen" id="s-chars">
    <div class="scroll">
      ${HOME_HTML}
      <!-- hors de la fiche : en création, seul ce formulaire reste affiché -->
      <div class="hidden" id="chNew">
        <h2>Nouveau héros</h2>
        <p class="note">Ensuite, le départ guidé te donne le prompt de son image de garde, d'après une photo et un héros existant.</p>
        <div class="fields">
          <label class="wide">Nom <input id="newName" maxlength="16" placeholder="Nom du personnage"></label>
          <label class="wide">Style de combat <select id="newStyle"></select></label>
          <label class="wide">Taille <select id="newSize">${SIZE_OPTIONS}</select></label>
        </div>
        <div class="row">
          <button class="nav sm" id="newOk">Créer</button>
          <button class="nav sm alt" id="newCancel">Annuler</button>
        </div>
      </div>
      <div id="chSheetView" class="hidden">
        <div id="chTop"><button class="iconBtn" id="chHomeBtn" aria-label="Retour aux héros">${icon('back')}</button>
          <span id="chFace"></span><div id="chTitle"></div>
          <button class="nav sm alt" id="chSettings">${icon('settings')}<span>Réglages</span></button></div>
        ${TENUES_HTML}
        ${START_HTML}
        ${PANES_HTML}
        ${POSES_HTML}
        ${ANIMS_HTML}
        ${HERO_QUARTIER.html}
        ${HERO_ATTAQUES.html}
      </div>
    </div>
    ${SETTINGS_HTML}
    ${POSE_MODAL_HTML}
  </div>`;

const NEW_COLORS = ['#ff3d7f', '#3d9bff', '#7dff6a', '#ff9d2e', '#c56bff', '#2ee6c8'];

let selectedId: string | null = null;
const selected = (): Character => characterById(selectedId ?? '') ?? roster[0]!;

function renderTitle(char: Character): void {
  $('#chTitle').innerHTML =
    `<b>${escapeHtml(char.name)}</b><small>${escapeHtml(char.style.archetype ?? char.style.label)}</small>`;
  const face = repoImageUrl(char.id, 'head_ready') ?? repoImageUrl(char.id, 'portrait');
  $('#chFace').innerHTML = face
    ? `<img src="${face}" alt="" />`
    : `<span class="heroInitial" style="--c:${char.color}">${escapeHtml(char.name.slice(0, 1))}</span>`;
}

function refresh(): void {
  const char = selected();
  selectedId = char.id;
  renderTitle(char);
  void showTenues(char);
  // une autre tenue que l'actuelle a son propre volet : la fiche habituelle se met en veille
  if (chosenTenue(char)) hideAnimations();
  else showPane(char);

  // les images du personnage affiché ne sont chargées qu'à ce moment-là (pas celles des autres)
  if (!isLoaded(char.id, 'all')) {
    posesLoading();
    void ensureSprites(char.id, 'all').then(() => {
      if (selected() === char) refresh();
    });
    return;
  }
  // tout nouveau héros : rien d'autre à faire que son départ guidé
  const blank = !hasSprite(char.id, 'idle') && !spriteCount(char.id);
  $('#chSheetView').classList.toggle('blank', blank);
  refreshCreation(char);
  renderStart(char);
  renderPoses(char);
  updatePanes(char);
}

/** Mode création : seul le formulaire du nouveau personnage reste affiché. */
function setCreating(creating: boolean): void {
  $('#chNew').classList.toggle('hidden', !creating);
  $('#chHome').classList.toggle('hidden', creating);
}

/** L'accueil (grille des têtes) ou la fiche d'un héros. */
function showView(sheet: boolean): void {
  $('#chNew').classList.add('hidden');
  $('#chHome').classList.toggle('hidden', sheet);
  $('#chSheetView').classList.toggle('hidden', !sheet);
  closePoseModal();
  if (sheet) refresh();
  else {
    hideAnimations();
    void renderHome();
  }
  $('#s-chars .scroll').scrollTop = 0;
}

/** Affiche la fiche d'un héros (adresse heros/<id>) ; l'accueil s'il n'existe pas. */
export function openHero(id: string): void {
  if (!characterById(id)) return;
  selectedId = id;
  showView(true);
}

const heroRoute = (id: string): string => `heros/${encodeURIComponent(id)}`;

function createCharacter(): void {
  const field = $<HTMLInputElement>('#newName');
  const name = field.value.trim();
  if (!name) return toast('Donne un nom au personnage');
  // identifiant unique dérivé du nom
  const base = slug(name);
  let id = base;
  for (let n = 2; characterById(id); n++) id = `${base}-${n}`;
  const char = addCharacter({
    id,
    name: name.toUpperCase(),
    style: $<HTMLSelectElement>('#newStyle').value as StyleId,
    color: pick(NEW_COLORS),
    size: Number($<HTMLSelectElement>('#newSize').value),
    custom: true,
  });
  saveCustomCharacters();
  field.value = '';
  navigate(heroRoute(char.id));
  toast(`${char.name} créé ! Commence par son image de garde.`);
}

async function deleteCharacter(): Promise<void> {
  const char = selected();
  if (!confirm(`Supprimer ${char.name} et toutes ses images de cet appareil ?`)) return;
  await removeCharacterSprites(char.id);
  removeCharacter(char);
  saveCustomCharacters();
  selectedId = null;
  navigate('heros');
}

/** Ouvre l'accueil des héros. */
export function openCharacters(): void {
  showView(false);
}

export function initCharacters(): void {
  initPoseModal();
  initHome((id) => navigate(heroRoute(id)));
  on('#chHomeBtn', () => goBack('heros'));
  on('#chNewBtn', () => {
    fillStyleSelect($<HTMLSelectElement>('#newStyle'));
    $<HTMLSelectElement>('#newSize').value = '1';
    setCreating(true);
    $('#newName').focus();
  });
  on('#newOk', createCharacter);
  on('#newCancel', () => setCreating(false));
  on('#chSettings', () => openSettings(selected()));
  initSettings({ refresh, start: openStart, tenue: newTenue, remove: () => void deleteCharacter() });
  initCreation();
  initStart(refresh);
  initPoses(refresh);
  initPoseSheets(refresh);
  initPanes(refresh);
  initTenues(refresh);
  initAnimations(() => updatePanes(selected()));
}
