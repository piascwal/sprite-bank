/* Planches véhicules et look 8 bits : noms d'animation à part, 4 images au plus en 8 bits, prompts. */
import { describe, expect, it } from 'vitest';
import { genreOf } from '../src/catalog/anim-groups';
import { buildSheetPrompt, sheetsFor } from '../src/catalog/anim-sheets';
import { PIXEL8_MAX_FRAMES, PIXEL8_SHEETS } from '../src/catalog/anim-pixel8';
import { sheetAnimations } from '../src/catalog/anim-types';
import { VEHICLE_SHEETS } from '../src/catalog/anim-vehicules';
import { makeCharacter } from '../src/catalog/roster';

const char = makeCharacter({ id: 't', name: 'TEST', style: 'boxe', color: '#fff' });
const others = sheetsFor(char).filter((s) => s.family !== 'vehicule' && s.family !== 'pixel8');
const otherNames = new Set(others.flatMap((s) => sheetAnimations(s).map((a) => a.name)));

describe('véhicules et look 8 bits', () => {
  it('rangés dans leur groupe, au catalogue de chaque héros', () => {
    const ids = sheetsFor(char).map((s) => s.id);
    for (const [sheets, genre] of [
      [VEHICLE_SHEETS, 'vehicules'],
      [PIXEL8_SHEETS, 'pixel8'],
    ] as const)
      for (const s of sheets) {
        expect(ids).toContain(s.id);
        expect(genreOf(s)).toBe(genre);
      }
  });

  it('des noms d’animation qui ne se confondent pas avec les autres planches', () => {
    for (const [sheets, prefix] of [
      [VEHICLE_SHEETS, /^v_/],
      [PIXEL8_SHEETS, /^p8_/],
    ] as const)
      for (const s of sheets)
        for (const a of sheetAnimations(s)) {
          expect(a.name, s.id).toMatch(prefix);
          expect(otherNames.has(a.name)).toBe(false);
        }
  });

  it('8 bits : 4 images au plus par animation, style 8 bits dans le prompt', () => {
    for (const s of PIXEL8_SHEETS) {
      for (const a of sheetAnimations(s)) expect(a.frames, a.name).toBeLessThanOrEqual(PIXEL8_MAX_FRAMES);
      const prompt = buildSheetPrompt(char, s);
      expect(prompt).toContain('8 bits');
      expect(prompt).not.toContain('32 bits');
    }
  });

  it('véhicules : le véhicule n’est pas dessiné', () => {
    for (const s of VEHICLE_SHEETS) expect(buildSheetPrompt(char, s)).toMatch(/invisible/);
  });
});
