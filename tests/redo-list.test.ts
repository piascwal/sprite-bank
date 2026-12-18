/* Planches à régénérer : un import raté sur l'appareil est signalé comme une planche de la liste de la banque. */
import { describe, expect, it } from 'vitest';
import { importFailure, redoCountWith, sheetRedo } from '../src/assets/redo-list';

describe('import raté', () => {
  it('images manquantes, coupées ou abaissées de 32 px ou plus : à régénérer', () => {
    expect(importFailure(['Ligne 2 : 3 image(s) trouvée(s) au lieu de 4'])).toMatch(/Import raté/);
    expect(importFailure(['« Dormir » image 1 : dépasse de la case de 88 px, coupée'])).toMatch(/88 px/);
    expect(
      importFailure(['« S’endormir » image 1 : trop haute pour la case, abaissée de 167 px']),
    ).not.toBeNull();
    expect(importFailure(['« Bâiller » : aucune image trouvée'])).not.toBeNull();
  });

  it('une petite retouche ne compte pas comme un échec', () => {
    expect(importFailure([])).toBeNull();
    expect(importFailure(['« Se faufiler » image 1 : trop haute pour la case, abaissée de 2 px'])).toBeNull();
    expect(
      importFailure(['Ligne 1 : personnage dessiné 23 % plus petit que sur le reste de la planche']),
    ).toBeNull();
    expect(importFailure(['Ligne 3 : image 2 retournée, remise à l’endroit'])).toBeNull();
  });

  it('l’import de l’appareil remplace la liste de la banque, et compte dans le total', () => {
    const failed = { warnings: ['« Dormir » image 1 : dépasse de la case de 88 px, coupée'] };
    expect(sheetRedo('x', 'p8_sommeil', failed)).toMatch(/Import raté/);
    expect(sheetRedo('x', 'p8_sommeil', { warnings: [] })).toBeNull();
    expect(
      redoCountWith(
        'x',
        new Map([
          ['p8_sommeil', failed],
          ['p8_eau', { warnings: [] }],
        ]),
      ),
    ).toBe(1);
  });
});
