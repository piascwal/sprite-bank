import { describe, expect, it } from 'vitest';
import { basketImages, buildBasketPrompt, combinedSpec, splitAnimations } from '../src/catalog/anim-basket';
import { sheetAnimations } from '../src/catalog/anim-types';
import { sheetsFor } from '../src/catalog/anim-sheets';
import { BACKGROUND } from '../src/catalog/prompts';
import { addCharacter, roster } from '../src/catalog/roster';

const char =
  roster[0] ?? addCharacter({ id: 'test', name: 'TEST', style: 'boxe', color: '#fff', custom: true });
const sheets = sheetsFor(char)
  .filter((s) => s.view === 'iso')
  .slice(0, 3);

describe('panier de génération', () => {
  it('le prompt numérote toutes les lignes, bloc par bloc, sur fond transparent', () => {
    const prompt = buildBasketPrompt(char, sheets);
    const rows = sheets.reduce((n, s) => n + s.rows.length, 0);
    expect(prompt).toContain(`Ligne ${rows} `);
    expect(prompt).toContain('Bloc 3');
    expect(prompt).toContain(BACKGROUND);
    expect(prompt.toLowerCase()).not.toContain('magenta');
  });

  it('rend à chaque planche ses animations, lignes renumérotées', () => {
    const combined = sheetAnimations(combinedSpec(sheets));
    const split = splitAnimations(combined, sheets);
    for (const s of sheets) {
      const mine = split.get(s.id)!;
      expect(mine.map((m) => m.animation.name)).toEqual(sheetAnimations(s).map((a) => a.name));
      expect(mine.map((m) => m.animation.row)).toEqual(mine.map((_, i) => i));
    }
    expect(basketImages(sheets)).toBeGreaterThan(0);
  });
});
