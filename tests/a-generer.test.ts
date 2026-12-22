/* Images à générer (references/a-generer.json) : chaque prompt est complet, a sa référence et respecte la
   règle du fond (transparent sauf image opaque, jamais de magenta) ; une image déjà rangée n'y figure plus. */
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

interface AGenerer {
  lots: {
    id: string;
    name: string;
    reference: string;
    images: { id: string; name: string; opaque: boolean; prompt: string; reference?: string }[];
  }[];
}

const lire = <T>(chemin: string): T => JSON.parse(readFileSync(chemin, 'utf8')) as T;
const { lots } = lire<AGenerer>('references/a-generer.json');
const dejaLa = [...lire<string[]>('props/index.json'), ...lire<string[]>('npcs/index.json')];

describe('images à générer', () => {
  for (const lot of lots) {
    it(`${lot.name} : la référence existe`, () => expect(existsSync(lot.reference)).toBe(true));
    it.each(lot.images.map((i) => [i.id, i] as const))(`${lot.id} : %s`, (id, image) => {
      expect(dejaLa).not.toContain(id);
      expect(image.name).toBeTruthy();
      expect(image.prompt).toMatch(/l'image jointe/i);
      expect(existsSync(image.reference ?? lot.reference)).toBe(true);
      expect(image.prompt).toMatch(image.opaque ? /Image opaque/ : /FOND TRANSPARENT/);
      expect(image.prompt).not.toMatch(/magenta|#FF00FF/i);
    });
  }
});
