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

describe('alertes du panier, planche par planche', () => {
  it('une planche ne reçoit que les alertes de ses lignes et de ses animations', async () => {
    const { warningsFor } = await import('../src/catalog/anim-basket');
    const { sheetsFor } = await import('../src/catalog/anim-sheets');
    const { makeCharacter } = await import('../src/catalog/roster');
    const c = makeCharacter({ id: 't', name: 'T', style: 'boxe', color: '#fff' });
    const [a, b] = sheetsFor(c).filter((s) => s.family === 'pixel8');
    const labelB = b!.rows[0]![0]!.label;
    const lineB = a!.rows.length + 1;
    const warnings = [
      'Ligne 1 : 3 image(s) trouvée(s) au lieu de 4',
      `Ligne ${lineB} : image 1 retournée, remise à l'endroit`,
      `« ${labelB} » image 1 : dépasse de la case de 88 px, coupée`,
      'Véhicule trop grand pour la case',
    ];
    const sheets = [a!, b!];
    expect(warningsFor(warnings, sheets, a!)).toEqual([warnings[0], warnings[3]]);
    expect(warningsFor(warnings, sheets, b!)).toEqual([warnings[1], warnings[2], warnings[3]]);
  });
});
