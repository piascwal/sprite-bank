import { describe, expect, it } from 'vitest';
import { wantedPoses, wantsElement, wantsSheet } from '../src/catalog/game-needs';
import { GAMES } from '../src/catalog/needs';

const td = GAMES.find((g) => g.game === 'twr-dfs-friend')!;
const multix = GAMES.find((g) => g.game === 'multix')!;

describe('besoins d’un jeu pour la grille des héros', () => {
  it('Tower Defense demande les planches iso et tout le quartier', () => {
    expect(wantsSheet({ id: 'iso_marche', family: 'vues' }, td)).toBe(true);
    expect(wantsSheet({ id: 'combat_garde', family: 'combat' }, td)).toBe(false);
    expect(wantsElement({ id: 'mat-qg', category: 'batiment', hero: 'mat' }, td)).toBe(true);
  });

  it('Multix ne demande rien aux héros', () => {
    expect(wantsElement({ id: 'mat-qg', category: 'batiment', hero: 'mat' }, multix)).toBe(false);
    expect(wantedPoses('boxe', multix)).toEqual([]);
  });

  it('sans jeu choisi : ce qu’au moins un jeu demande', () => {
    expect(wantsSheet({ id: 'iso_marche', family: 'vues' })).toBe(true);
    expect(wantedPoses('boxe')).toContain('idle');
  });
});
