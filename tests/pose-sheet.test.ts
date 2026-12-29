/* Planche de poses : regroupement par 6, genres séparés, prompt complet et sur fond transparent. */
import { describe, expect, it } from 'vitest';
import { buildPoseSheetPrompt, poseSheets, rowCounts } from '../src/catalog/pose-sheet';
import { makeCharacter } from '../src/catalog/roster';
import type { SpriteKey } from '../src/catalog/sprite-poses';

const mat = makeCharacter({ id: 'mat', name: 'MAT', style: 'boxe', color: '#fff' });

describe('planche de poses', () => {
  it('par 6 au plus, corps et têtes à part, sans décor ni portrait', () => {
    const keys = [
      'idle',
      'walk1',
      'walk2',
      'crouch',
      'jump',
      'block',
      'hit',
      'stage',
      'portrait',
      'head_ready',
    ] as SpriteKey[];
    const sheets = poseSheets(keys);
    expect(sheets.map((s) => [s.kind, s.keys.length])).toEqual([
      ['corps', 6],
      ['corps', 1],
      ['tete', 1],
    ]);
    expect(rowCounts(5)).toEqual([3, 2]);
  });

  it('prompt : chaque pose à sa place, fond transparent, jamais de magenta', () => {
    const prompt = buildPoseSheetPrompt(mat, 'corps', ['idle', 'crouch', 'jump', 'hit'] as SpriteKey[]);
    expect(prompt).toContain('exactement 2 lignes (3 puis 1 images)');
    expect(prompt).toContain('Ligne 2, image 1');
    expect(prompt).toContain('TRANSPARENT');
    expect(prompt).not.toMatch(/magenta/i);
  });
});
