/* Planches à régénérer (banque) et imports douteux sur l'appareil (à vérifier). */
import { describe, expect, it } from 'vitest';
import { importFailure, redoCountWith, sheetRedo, sheetTodo } from '../src/assets/redo-list';

describe('import raté', () => {
  it('images manquantes, coupées ou abaissées de 32 px ou plus : à régénérer', () => {
    expect(importFailure(['Ligne 2 : 3 image(s) trouvée(s) au lieu de 4'])).toMatch(/Import douteux/);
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

  it('l’import douteux de l’appareil est « à vérifier », pas « à régénérer »', () => {
    const failed = { warnings: ['« Dormir » image 1 : dépasse de la case de 88 px, coupée'] };
    expect(sheetRedo('x', 'p8_sommeil', failed)).toBeNull();
    expect(sheetTodo('x', 'p8_sommeil', failed)).toMatch(/Import douteux/);
    expect(sheetTodo('x', 'p8_sommeil', { warnings: [] })).toBeNull();
    const counts = redoCountWith(
      'x',
      new Map([
        ['p8_sommeil', failed],
        ['p8_eau', { warnings: [] }],
      ]),
    );
    expect(counts).toEqual({ redo: 0, check: 1 });
  });
});
