/* Taille habituelle d'un mouvement : aussi lue dans la planche combinée du panier et dans le look 16 bits. */
import { describe, expect, it } from 'vitest';
import { combinedSpec } from '../src/catalog/anim-basket';
import { animHeight } from '../src/catalog/anim-heights';
import { PIXEL8_SHEETS } from '../src/catalog/anim-pixel8';

describe('animHeight', () => {
  it('reconnaît un mouvement couché dans la planche combinée du panier', () => {
    const eau = PIXEL8_SHEETS.find((s) => s.id === 'p8_eau')!;
    const combined = combinedSpec([eau]);
    const nage = combined.rows.flat().find((g) => g.anim.endsWith('p8_nage'))!;
    expect(nage.anim).not.toBe('p8_nage');
    expect(animHeight(nage.anim)).toBe(0);
  });

  it('lit un mouvement 16 bits comme son équivalent 8 bits', () => {
    expect(animHeight('p16_dort')).toBe(animHeight('p8_dort'));
    expect(animHeight('p16_assis')).toBe(0.6);
  });

  it('vaut 1 pour un mouvement debout inconnu de la table', () => {
    expect(animHeight('p16_parle')).toBe(1);
  });
});
