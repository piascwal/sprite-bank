/* Le prompt d'une planche, affiché en entier dans son volet : on le lit, on le retouche, on le copie.
   Une retouche est gardée sur l'appareil pour cette planche (donc pour ce look : 8, 16 ou 32 bits ont des
   planches à part), écrite avec « {nom} » à la place du nom du héros pour servir à tous les héros.
   Le texte copié accompagne l'import suivant de la planche (champ « prompt » de sa fiche) : à
   l'intégration, celui qui a donné une bonne planche peut devenir le prompt éprouvé de la banque. */
import { escapeHtml } from '../core/text';
import { buildSheetPrompt } from '../catalog/anim-sheets';
import type { SheetSpec } from '../catalog/anim-types';
import type { Character } from '../catalog/types';

const KEY = 'sb-prompt:';
/** Le dernier texte copié pour chaque planche (personnage:planche), joint à son import. */
const copied = new Map<string, string>();

function read(sheetId: string): string | null {
  try {
    return localStorage.getItem(KEY + sheetId);
  } catch {
    return null;
  }
}

function write(sheetId: string, text: string | null): void {
  try {
    if (text === null) localStorage.removeItem(KEY + sheetId);
    else localStorage.setItem(KEY + sheetId, text);
  } catch {
    // stockage indisponible : la retouche vaut pour cette visite
  }
}

const generic = (c: Character, text: string) => text.replaceAll(c.name, '{nom}');
const forHero = (c: Character, text: string) => text.replaceAll('{nom}', c.name);

/** Le prompt de cette planche pour ce héros : la retouche gardée, sinon le prompt de la banque. */
export const sheetPrompt = (c: Character, sheet: SheetSpec): string => {
  const edited = read(sheet.id);
  return edited ? forHero(c, edited) : buildSheetPrompt(c, sheet);
};

export const promptEdited = (sheetId: string): boolean => read(sheetId) !== null;

/** Le bloc du volet : le texte modifiable, et de quoi revenir au prompt de la banque. */
export function promptHtml(c: Character, sheet: SheetSpec): string {
  const edited = promptEdited(sheet.id);
  const tag = edited ? 'Prompt retouché (gardé sur cet appareil)' : 'Lire ou modifier le prompt';
  const reset = edited
    ? '<button class="nav sm alt" data-act="prompt-reset">Revenir à la référence</button>'
    : '';
  return `<details class="fold"${edited ? ' open' : ''}><summary>${tag}</summary>
    <textarea data-prompt="${sheet.id}" rows="10">${escapeHtml(sheetPrompt(c, sheet))}</textarea>${reset}</details>`;
}

/** Retouche tapée dans le volet : gardée telle quelle (le nom du héros devient « {nom} »). */
export function savePromptEdit(c: Character, sheet: SheetSpec, text: string): void {
  const reference = buildSheetPrompt(c, sheet);
  write(sheet.id, text.trim() && text.trim() !== reference.trim() ? generic(c, text) : null);
}

export const resetPrompt = (sheetId: string): void => write(sheetId, null);

/** Le texte à copier pour cette planche, retenu pour être joint à son import. */
export function promptToCopy(c: Character, sheet: SheetSpec): string {
  const text = sheetPrompt(c, sheet);
  copied.set(`${c.id}:${sheet.id}`, text);
  return text;
}

/** Le prompt copié avant cet import (rien si aucune copie pendant cette visite). */
export const promptUsed = (c: Character, sheetId: string): string | undefined =>
  copied.get(`${c.id}:${sheetId}`);
