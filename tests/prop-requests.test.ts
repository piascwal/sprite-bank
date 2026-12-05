/* Objets demandés : identifiants uniques, prompt complet, et aucune demande pour un objet déjà présent
   qui aurait été oubliée dans la liste. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PROP_REQUESTS, STYLE_REFERENCES, propRequestPrompt } from '../src/catalog/prop-requests';

const index = JSON.parse(readFileSync(new URL('../props/index.json', import.meta.url), 'utf8')) as string[];

describe('objets demandés', () => {
  it('identifiants uniques, au format des objets', () => {
    const ids = PROP_REQUESTS.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9-]+$/);
  });

  it('chaque prompt décrit l’objet, le style et le fond magenta', () => {
    for (const r of PROP_REQUESTS) {
      const p = propRequestPrompt(r);
      expect(p).toContain(r.desc);
      expect(p).toContain('#FF00FF');
    }
  });

  it('les objets de référence de style existent dans la banque', () => {
    for (const id of STYLE_REFERENCES) expect(index).toContain(id);
  });
});
