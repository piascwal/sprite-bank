/* Prompt d'une planche retouché dans l'atelier : gardé pour tous les héros, joint à l'import suivant. */
import { beforeEach, describe, expect, it } from 'vitest';
import { buildSheetPrompt, sheetById } from '../src/catalog/anim-sheets';
import { makeCharacter } from '../src/catalog/roster';
import {
  promptEdited,
  promptToCopy,
  promptUsed,
  resetPrompt,
  savePromptEdit,
  sheetPrompt,
} from '../src/ui/anim-prompt';

const store = new Map<string, string>();
globalThis.localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
} as Storage;

const mat = makeCharacter({ id: 'mat', name: 'MAT', style: 'boxe', color: '#fff' });
const lolo = makeCharacter({ id: 'lolo', name: 'LOLO', style: 'boxe', color: '#fff' });
const sheet = sheetById(mat, 'p8_base')!;

describe('prompt retouché', () => {
  beforeEach(() => store.clear());

  it('par défaut, le prompt de référence', () => {
    expect(sheetPrompt(mat, sheet)).toBe(buildSheetPrompt(mat, sheet));
    expect(promptEdited(sheet.id)).toBe(false);
  });

  it('une retouche vaut pour tous les héros, et se défait', () => {
    savePromptEdit(mat, sheet, 'Planche de MAT en 8 bits, fond transparent.');
    expect(sheetPrompt(lolo, sheet)).toBe('Planche de LOLO en 8 bits, fond transparent.');
    resetPrompt(sheet.id);
    expect(sheetPrompt(lolo, sheet)).toBe(buildSheetPrompt(lolo, sheet));
  });

  it('le texte copié est retenu pour l’import', () => {
    expect(promptUsed(mat, sheet.id)).toBeUndefined();
    const text = promptToCopy(mat, sheet);
    expect(promptUsed(mat, sheet.id)).toBe(text);
  });
});
