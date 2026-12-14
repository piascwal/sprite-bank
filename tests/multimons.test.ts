/* Multimon : un prompt complet pour la 1re évolution, puis des prompts courts qui ne disent que les ajouts. */
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { copyMondeForNeeds, copyMultimonsForNeeds } from '../scripts/copy-for-game.mjs';
import { buildElementPrompt, type MondeElement } from '../src/catalog/monde';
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

  it.each(all.map((m) => [m.id, m] as const))('%s : prompt complet puis prompts courts', (_id, m) => {
    m.stages.forEach((stage, i) => {
      const prompt = buildMultimonPrompt(m, i);
      expect(prompt).toContain(stage.name);
      expect(prompt).toContain(stage.look);
      // PNG à fond transparent demandé à chaque évolution
      expect(prompt).toMatch(/fond transparent/i);
      expect(prompt).not.toMatch(/magenta|#FF00FF/i);
      // seule la 1re évolution redonne l'identité ; les suivantes partent de l'image précédente
      expect(prompt.includes(m.identity), stage.name).toBe(i === 0);
      if (i > 0) {
        expect(prompt).toContain(`« ${m.stages[i - 1]!.name} » (image jointe)`);
        expect(prompt.length, stage.name).toBeLessThan(600);
      }
    });
  });

  it.each(all.map((m) => [m.id, m] as const))(
    '%s : la puissance vient du personnage, pas de ce qui l’entoure',
    (_id, m) => {
      for (const stage of m.stages)
        expect(stage.look, stage.name).not.toMatch(
          /aura|halo|orbite|autour de lui|particule|tempête|tourbillon/i,
        );
    },
  );

  it('du bébé à la forme ultime, la créature grandit dans l’image', () => {
    expect(stageFraming(0, 12)).toBe(45);
    expect(stageFraming(11, 12)).toBe(95);
    expect(stageTier(0, 12)).toBe('bébé');
    expect(stageTier(11, 12)).toBe('dieu');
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

describe('monde des multimon', () => {
  const mondeIds = read<string[]>('monde-multimon/index.json');
  const elements = mondeIds.map((id) => read<MondeElement>(join('monde-multimon', id, 'element.json')));

  it('a un dresseur, six gardiens, six badges, un œuf et un coffre', () => {
    expect(mondeIds).toContain('dresseur');
    expect(mondeIds.filter((id) => id.startsWith('gardien-'))).toHaveLength(6);
    expect(elements.find((e) => e.id === 'badges')?.variants).toHaveLength(6);
    expect(mondeIds).toEqual(expect.arrayContaining(['oeuf', 'coffre']));
  });

  it('donne un prompt complet pour la 1re variante, court ensuite', () => {
    const dresseur = elements.find((e) => e.id === 'dresseur')!;
    const first = buildElementPrompt(dresseur, 0);
    expect(first).toContain('FOND TRANSPARENT');
    expect(first).not.toMatch(/magenta|#FF00FF/i);
    expect(first).toContain('1024×1024');
    expect(first).toContain('Uniquement le sujet');
    const next = buildElementPrompt(dresseur, 1);
    expect(next).toContain('image jointe');
    expect(next.length).toBeLessThan(first.length / 2);
    expect(() => buildElementPrompt(dresseur, 9)).toThrow();
  });

  it('se copie pour un jeu qui le demande', () => {
    const dest = mkdtempSync(join(tmpdir(), 'monde-'));
    const { elements: count } = copyMondeForNeeds({ monde: ['personnage'] }, dest);
    expect(count).toBe(7);
    expect(read<string[]>(join(dest, 'index.json'))).toContain('gardien-cosmos');
  });
});
