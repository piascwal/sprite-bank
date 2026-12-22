/* Rangement des planches par type de jeu : chaque planche a son groupe, et un groupe ne mélange jamais
   deux points de vue (une planche vue de côté ne sert pas à un jeu vu de dessus). */
import { describe, expect, it } from 'vitest';
import { GENRE_ORDER, genreOf, sheetsByGenre } from '../src/catalog/anim-groups';
import { sheetsFor } from '../src/catalog/anim-sheets';
import { STYLE_IDS } from '../src/catalog/needs';
import { makeCharacter } from '../src/catalog/roster';

describe('groupes de planches', () => {
  it.each(STYLE_IDS.map((s) => [s]))('style %s : chaque planche dans un seul groupe', (style) => {
    const sheets = sheetsFor(makeCharacter({ id: 't', name: 'TEST', style, color: '#fff' }));
    const grouped = sheetsByGenre(sheets);
    expect(grouped.flatMap(([, list]) => list)).toHaveLength(sheets.length);
    expect(grouped.map(([g]) => g)).toEqual(GENRE_ORDER.filter((g) => grouped.some(([h]) => h === g)));
    for (const [, list] of grouped) expect(new Set(list.map((s) => s.view)).size).toBe(1);
  });

  it('combat et plateforme vus de côté, aventure de dessus', () => {
    const sheets = sheetsFor(makeCharacter({ id: 't', name: 'TEST', style: STYLE_IDS[0]!, color: '#fff' }));
    const genre = (id: string) => genreOf(sheets.find((s) => s.id === id)!);
    expect(genre('combat_garde')).toBe('combat');
    expect(genre('combo_rafale')).toBe('combat');
    expect(genre('vie_base')).toBe('plateforme');
    expect(genre('vie_emotions')).toBe('scenes');
    expect(genre('zelda_marche')).toBe('aventure');
    expect(genre('iso_marche')).toBe('iso');
    expect(genre('p8_skate_grabs')).toBe('skate8');
    expect(genre('p8_base')).toBe('pixel8');
  });
});

describe('replis du banc d’essai', () => {
  it('chaque groupe a sa place (sinon la liste des animations ne se redessine plus)', async () => {
    const { GENRES, VIEW_GROUPS } = await import('../src/catalog/anim-groups');
    const placed = new Set(VIEW_GROUPS.flatMap((v) => v.genres.map((g) => g.genre)));
    for (const genre of Object.keys(GENRES)) expect(placed.has(genre as never), genre).toBe(true);
  });
});
