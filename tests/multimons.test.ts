/* Multimon : chaque évolution a un prompt complet, qui grandit du bébé à la forme ultime. */
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { copyMultimonsForNeeds } from '../scripts/copy-for-game.mjs';
import {
  TIERS,
  buildMultimonPrompt,
  stageFileName,
  stageFraming,
  stageTier,
  type Multimon,
} from '../src/catalog/multimons';

const read = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;
const ids = read<string[]>('multimons/index.json');
const all = ids.map((id) => read<Multimon>(join('multimons', id, 'multimon.json')));

describe('multimon', () => {
  it('chaque multimon a 12 évolutions aux noms uniques', () => {
    const names = all.flatMap((m) => m.stages.map((s) => s.name));
    expect(new Set(names).size).toBe(names.length);
    for (const m of all) expect(m.stages, m.id).toHaveLength(12);
  });

  it('chaque type n’apparaît qu’une fois', () => {
    expect(new Set(all.map((m) => m.type)).size).toBe(all.length);
  });

  it.each(all.map((m) => [m.id, m] as const))('%s : un prompt complet par évolution', (_id, m) => {
    m.stages.forEach((stage, i) => {
      const prompt = buildMultimonPrompt(m, i);
      expect(prompt).toContain(stage.name);
      expect(prompt).toContain(m.identity);
      expect(prompt).toContain('#FF00FF');
      // à partir de la 2e évolution, l'image précédente sert de référence
      expect(prompt.includes('évolution précédente'), stage.name).toBe(i > 0);
    });
  });

  it('du bébé à la forme ultime, la créature grandit dans l’image', () => {
    expect(stageFraming(0, 12)).toBe(45);
    expect(stageFraming(11, 12)).toBe(95);
    expect(stageTier(0, 12)).toBe(TIERS[0]);
    expect(stageTier(11, 12)).toBe(TIERS[TIERS.length - 1]);
    expect(stageTier(4, 6)).toBe(TIERS[9]);
  });

  it('les images se nomment 01.webp, 02.webp…', () => {
    expect(stageFileName(0)).toBe('01.webp');
    expect(stageFileName(11, 'png')).toBe('12.png');
  });

  it('un jeu peut demander les multimon par type', () => {
    const dest = mkdtempSync(join(tmpdir(), 'multimon-'));
    const { multimons } = copyMultimonsForNeeds(
      { game: 'g', label: 'G', common: [], multimons: ['feu'] },
      dest,
    );
    expect(multimons).toBe(1);
    expect(read<string[]>(join(dest, 'index.json'))).toEqual(['braizou']);
    expect(read<Multimon>(join(dest, 'braizou', 'multimon.json')).stages).toHaveLength(12);
  });
});
