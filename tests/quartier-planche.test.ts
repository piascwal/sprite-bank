/* Planche du quartier entier : une ligne par bâtiment du personnage, une colonne par niveau. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  buildQuarterSheetPrompt,
  estParDefaut,
  quarterCell,
  quarterLayout,
  quarterMembers,
} from '../src/catalog/quartier-planche';
import {
  buildQuartierPrompt,
  buildQuartierSheetPrompt,
  type QuartierElement,
} from '../src/catalog/quartiers';
import {
  buildGroupSheetPrompt,
  groupLayout,
  groupSheets,
  MAX_LIGNES,
} from '../src/catalog/categorie-planche';

const ids = JSON.parse(readFileSync('quartiers/index.json', 'utf8')) as string[];
const all = ids.map(
  (id) => JSON.parse(readFileSync(`quartiers/${id}/element.json`, 'utf8')) as QuartierElement,
);

describe('planche du quartier', () => {
  it.each(['lolo', 'mat', 'bubu', 'roulie', 'mar-1'])('%s : 8 bâtiments, 5 colonnes', (hero) => {
    const members = quarterMembers(all.filter((e) => e.hero === hero));
    expect(members.map((e) => e.id)).not.toContain(`${hero}-recrue`);
    expect(members).toHaveLength(8);
    expect(quarterLayout(members)).toEqual({ cols: 5, rows: 8 });
    expect(quarterCell(members, 1, 2)).toBe(7);
    const prompt = buildQuarterSheetPrompt(members);
    expect(prompt).toContain('5 colonnes sur 8 lignes');
    expect(prompt).toContain('Format portrait 1024×1536');
    expect(prompt).toMatch(/fond transparent/i);
    expect(prompt).not.toMatch(/magenta|#FF00FF/i);
    for (const e of members) expect(prompt).toContain(e.name);
    expect(prompt.length).toBeLessThan(8000);
  });

  it('aucun prompt de quartier ne parle de fond magenta : PNG transparent seulement', () => {
    for (const e of all) {
      const prompts = [buildQuartierSheetPrompt(e), ...e.variants.map((_, i) => buildQuartierPrompt(e, i))];
      for (const prompt of prompts) expect(prompt, e.id).not.toMatch(/magenta|#FF00FF/i);
      // une texture de sol remplit toute son image ; sa planche garde des bandes transparentes
      if (e.texture) expect(buildQuartierSheetPrompt(e)).toContain('FOND TRANSPARENT');
      else expect(buildQuartierPrompt(e, 0)).toContain('FOND TRANSPARENT');
    }
  });

  it('ignore les éléments communs', () => {
    expect(quarterMembers(all.filter((e) => !e.hero && !estParDefaut(e)))).toHaveLength(0);
  });

  it('les éléments par défaut forment un quartier à eux, avec la couleur d’équipe en blanc pur', () => {
    const defaut = quarterMembers(all.filter(estParDefaut));
    expect(defaut.map((e) => e.id).sort()).toEqual(
      [
        'atelier',
        'caserne',
        'commerce',
        'laboratoire',
        'monument',
        'qg',
        'stand-de-tir',
        'tour-avenue',
        'tour-de-garde',
      ].map((t) => `defaut-${t}`),
    );
    for (const e of defaut) expect(e.look).toContain('BLANC PUR');
    expect(buildQuarterSheetPrompt(defaut)).toContain('par défaut');
  });
});

describe('planche de toute une catégorie', () => {
  it.each(['terrain', 'decor', 'effet', 'neutre', 'tour'])(
    '%s : planches lisibles, PNG transparent',
    (category) => {
      const list = all.filter((e) => !e.hero && e.category === category);
      const sheets = groupSheets(list);
      expect(sheets.flat().map((e) => e.id)).toEqual(
        list.filter((e) => !e.rows?.length && !e.texture).map((e) => e.id),
      );
      for (const members of sheets) {
        expect(members.length).toBeLessThanOrEqual(MAX_LIGNES);
        const prompt = buildGroupSheetPrompt(members);
        const { cols, rows } = groupLayout(members);
        expect(prompt).toContain(`${cols} colonnes sur ${rows} lignes`);
        expect(prompt).toContain('FOND TRANSPARENT');
        expect(prompt).not.toMatch(/magenta|#FF00FF/i);
        for (const e of members) expect(prompt).toContain(e.name);
      }
    },
  );

  it('un quartier reste sur une seule planche, avec son prompt de quartier', () => {
    const sheets = groupSheets(all.filter((e) => e.hero === 'lolo'));
    expect(sheets).toHaveLength(1);
    expect(buildGroupSheetPrompt(sheets[0]!)).toContain('quartier de LOLO');
  });
});

describe('textures de sol', () => {
  const tuiles = all.find((e) => e.id === 'tuiles')!;

  it('peintes, vues de dessus, raccordables, jamais en pixel art', () => {
    for (const prompt of [
      buildQuartierSheetPrompt(tuiles),
      ...tuiles.variants.map((_, i) => buildQuartierPrompt(tuiles, i)),
    ]) {
      expect(prompt).toMatch(/raccordable/i);
      expect(prompt).toMatch(/PAS de pixel art|peint/i);
      expect(prompt).not.toMatch(/32 bits|isométrique classique/);
      expect(prompt).toContain('PNG');
    }
  });
});
