/* Départ d'un héros : chaque look de base existe au catalogue, et son prompt cite le héros et le modèle. */
import { describe, expect, it } from 'vitest';
import { sheetById } from '../src/catalog/anim-sheets';
import { START_SHEETS, buildStartPrompt } from '../src/catalog/hero-start';
import { makeCharacter } from '../src/catalog/roster';

const zoe = makeCharacter({ id: 'zoe', name: 'ZOÉ', style: 'boxe', color: '#fff' });

describe('départ d’un héros', () => {
  it.each(START_SHEETS.map((s) => [s.id]))('%s : planche du catalogue, prompt complet', (id) => {
    const sheet = sheetById(zoe, id)!;
    expect(sheet, id).toBeDefined();
    const prompt = buildStartPrompt(zoe, sheet, 'MAT', 'sweat jaune, baskets rouges');
    expect(prompt).toContain('« ZOÉ »');
    expect(prompt).toContain('« MAT », qui sert UNIQUEMENT de modèle');
    expect(prompt).toContain('Tenue : sweat jaune, baskets rouges.');
    expect(prompt).toContain('TRANSPARENT');
    expect(prompt).not.toMatch(/magenta/i);
  });
});
