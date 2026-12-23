/* Bibliothèque 8 bits : émotions, mouvements, relations et véhicules, et leurs prompts (seuls ou au panier). */
import { describe, expect, it } from 'vitest';
import { buildBasketPrompt } from '../src/catalog/anim-basket';
import { PIXEL8_SHEETS, PIXEL8_STYLE } from '../src/catalog/anim-pixel8';
import { buildSheetPrompt, sheetsFor } from '../src/catalog/anim-sheets';
import { sheetAnimations } from '../src/catalog/anim-types';
import { makeCharacter } from '../src/catalog/roster';
import { ART_DIRECTION } from '../src/catalog/prompts';

const char = makeCharacter({ id: 't', name: 'TEST', style: 'boxe', color: '#fff' });
const byId = (id: string) => PIXEL8_SHEETS.find((s) => s.id === id)!;
const names = PIXEL8_SHEETS.flatMap((s) => sheetAnimations(s).map((a) => a.name));

describe('bibliothèque 8 bits', () => {
  it('couvre émotions, acrobaties, eau, sommeil, relations et véhicules', () => {
    for (const anim of [
      'p8_joie',
      'p8_tristesse',
      'p8_colere',
      'p8_peur',
      'p8_salto_avant',
      'p8_plongeon',
      'p8_nage',
      'p8_dort',
      'p8_tope',
      'p8_calin',
      'p8_v_velo',
      'p8_v_moto',
      'p8_v_conduire',
    ])
      expect(names).toContain(anim);
  });

  it('chaque planche et chaque animation n’a qu’un nom', () => {
    const ids = sheetsFor(char).map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(names).size).toBe(names.length);
  });

  it('les symboles permis sont écrits dans le prompt, les autres effets restent interdits', () => {
    const emotions = buildSheetPrompt(char, byId('p8_emotions'));
    expect(emotions).toContain('Aucun autre effet spécial que ceux-ci');
    expect(emotions).toContain('symboles');
    expect(buildSheetPrompt(char, byId('p8_base'))).toContain('Aucun effet spécial (ni flammes');
  });

  it('skate : flips, grabs et grinds, la planche dessinée', () => {
    for (const anim of ['p8_sk_ollie', 'p8_sk_kickflip', 'p8_sk_treflip', 'p8_sk_indy', 'p8_sk_5050'])
      expect(names).toContain(anim);
    // les « corps » du duo sont tirés d'une autre planche, exprès sans leur skate
    const avecPlanche = PIXEL8_SHEETS.filter((x) => x.id.startsWith('p8_skate') && !x.id.endsWith('_corps'));
    for (const s of avecPlanche)
      expect(buildSheetPrompt(char, s)).toContain('la planche de skate est dessinée');
  });

  it('relations : l’autre personnage n’est jamais dessiné', () => {
    for (const id of ['p8_ensemble', 'p8_ensemble_2'])
      expect(buildSheetPrompt(char, byId(id))).toContain('n’est pas dessiné');
  });

  it('panier : le style 8 bits suit les planches 8 bits, même mélangées', () => {
    const only8 = buildBasketPrompt(char, [byId('p8_emotions'), byId('p8_eau')]);
    expect(only8).toContain(PIXEL8_STYLE);
    expect(only8).not.toContain(ART_DIRECTION);
    const other = sheetsFor(char).find((s) => s.family === 'vie')!;
    const mixed = buildBasketPrompt(char, [other, byId('p8_base')]);
    expect(mixed).toContain(PIXEL8_STYLE);
    expect(mixed).toContain(ART_DIRECTION);
    expect(mixed).toContain('Look 8 bits.');
  });
});
