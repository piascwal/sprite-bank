/* Tenues : prompts (fond transparent, tenue rappelée) et fiche tenues.json fusionnée pour l'export. */
import { describe, expect, it } from 'vitest';
import { saveTenue, mergedTenues, tenueSlug } from '../src/assets/tenue-store';
import { sheetsFor } from '../src/catalog/anim-sheets';
import { buildTenueGardePrompt, buildTenueSheetPrompt } from '../src/catalog/tenue-prompts';
import { makeCharacter } from '../src/catalog/roster';
import type { SheetEntry } from '../src/catalog/anim-types';

const char = makeCharacter({ id: 'mat', name: 'MAT', style: 'boxe', color: '#fff' });
const tenue = { nom: 'Plage', description: 'short à fleurs, tongs' };

describe('tenues', () => {
  it('prompts : la tenue, le fond transparent, jamais de magenta', () => {
    const sheet = sheetsFor(char)[0]!;
    for (const prompt of [buildTenueGardePrompt(char, tenue), buildTenueSheetPrompt(char, sheet, tenue)]) {
      expect(prompt).toContain('« Plage » : short à fleurs, tongs');
      expect(prompt).toContain('TRANSPARENT');
      expect(prompt).not.toMatch(/magenta|#FF00FF/i);
    }
    expect(buildTenueSheetPrompt(char, sheet, tenue).split('\n')[1]).toMatch(/^Tenue :/);
  });

  it('identifiant de dossier tiré du nom', () => {
    expect(tenueSlug('Tenue d’hiver !')).toBe('tenue-d-hiver');
    expect(tenueSlug('Été')).toBe('ete');
  });

  it('fiche fusionnée : chemins rangés dans le dossier de la tenue', async () => {
    const blob = new Blob(['x'], { type: 'image/webp' });
    const entry = { file: 'vie_base.webp', animations: [] } as unknown as SheetEntry;
    await saveTenue('mat', 'plage', {
      ...tenue,
      garde: blob,
      sheets: { vie_base: { blob, entry, warnings: [] } },
      updated: 1,
    });
    const file = mergedTenues('mat', () => 'webp');
    expect(file.id).toBe('mat');
    expect(file.tenues.plage).toMatchObject({ nom: 'Plage', garde: 'plage/garde.webp' });
    expect(file.tenues.plage!.sheets.vie_base!.file).toBe('plage/vie_base.webp');
  });
});

describe('tenue d’après une photo', () => {
  it('demande la photo et l’image de garde actuelle, fond transparent', () => {
    const prompt = buildTenueGardePrompt(char, { ...tenue, reference: 'photo' });
    expect(prompt).toContain('photo de la vraie personne');
    expect(prompt).toContain('« Plage » : short à fleurs, tongs');
    expect(prompt).toContain('TRANSPARENT');
    expect(prompt).not.toMatch(/magenta/i);
  });
});
