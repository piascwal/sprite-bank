/* Un jeu ne reçoit que les images qu'il demande : les autres restent dans la banque. */
import { existsSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  autreHerosFiles,
  copyAutresHerosForNeeds,
  copyForGame,
  copyForNeeds,
  copyIconesForNeeds,
  copyCartesForNeeds,
  copyMonde3dForNeeds,
  copyNpcsForNeeds,
  copyPropsForNeeds,
  npcFiles,
} from '../scripts/copy-for-game.mjs';

const tmp = () => mkdtempSync(join(tmpdir(), 'copie-'));
const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'));

describe('copie pour un jeu', () => {
  it('un jeu qui ne demande que les portraits ne reçoit que les portraits', () => {
    const dest = tmp();
    const result = copyForNeeds({ game: 'quiz', label: 'Quiz', common: ['portrait'] }, dest);
    expect(result.characters).toBeGreaterThan(0);
    for (const id of read(join(dest, 'index.json')) as string[]) {
      const images = readdirSync(join(dest, id)).filter((n) => n !== 'character.json');
      expect(
        images.every((n) => n.startsWith('portrait')),
        id,
      ).toBe(true);
      expect(Object.keys(read(join(dest, id, 'character.json')).files)).toEqual(
        images.length ? ['portrait'] : [],
      );
    }
  });

  it('les images propres à un style ne vont qu’aux personnages de ce style', () => {
    const dest = tmp();
    copyForNeeds(
      { game: 't', label: 'T', common: ['idle'], styles: { hockey: { label: 'H', poses: ['sp_slapshot'] } } },
      dest,
    );
    const mar1 = read(join(dest, 'mar-1', 'character.json'));
    expect(Object.keys(mar1.files).sort()).toEqual(['idle', 'sp_slapshot']);
    expect(existsSync(join(dest, 'lolo', mar1.files.sp_slapshot))).toBe(false);
  });

  it('Fighting Friends reçoit toutes les images de ses personnages', () => {
    const dest = tmp();
    const { copied } = copyForGame('fighting-friends', dest);
    expect(copied).toBeGreaterThan(300);
  });

  it('un jeu qui demande une catégorie d’objets de décor ne reçoit que ceux-là', () => {
    const dest = tmp();
    const { props } = copyPropsForNeeds(
      { game: 'g', label: 'G', common: [], props: ['nature', 'vache'] },
      dest,
    );
    const ids = read(join(dest, 'index.json')) as string[];
    expect(props).toBe(ids.length);
    expect(ids).toContain('sapin');
    expect(ids).toContain('vache');
    expect(ids).not.toContain('voiture');
    for (const id of ids) {
      const prop = read(join(dest, id, 'prop.json'));
      for (const name of prop.files) expect(existsSync(join(dest, id, name)), `${id}/${name}`).toBe(true);
    }
  });

  it('sans objets demandés, aucun objet de décor', () => {
    const dest = tmp();
    expect(copyPropsForNeeds({ game: 'g', label: 'G', common: [] }, dest).props).toBe(0);
  });

  it('un jeu qui demande les boss reçoit leurs images et planches d’animation, et rien d’autre', () => {
    const dest = tmp();
    const { npcs } = copyNpcsForNeeds({ game: 'g', label: 'G', common: [], npcs: ['boss', 'fetard'] }, dest);
    const ids = read(join(dest, 'index.json')) as string[];
    expect(npcs).toBe(ids.length);
    expect(ids).toContain('dj');
    expect(ids).toContain('fetard');
    expect(ids).not.toContain('pigeon');
    for (const id of ids) {
      for (const name of npcFiles(read(join(dest, id, 'npc.json')))) {
        expect(existsSync(join(dest, id, name)), `${id}/${name}`).toBe(true);
      }
    }
  });

  it('un jeu qui demande une catégorie d’icônes ne reçoit que celles-là, à plat', () => {
    const dest = tmp();
    const { icones } = copyIconesForNeeds({ game: 'g', label: 'G', common: [], icones: ['ressource'] }, dest);
    const keys = read(join(dest, 'index.json')) as string[];
    const sheet = read(join(dest, 'icones.json'));
    expect(icones).toBe(keys.length);
    expect(keys.length).toBeGreaterThan(0);
    expect(Object.keys(sheet.icones)).toEqual(keys);
    expect(sheet.license).toBeTruthy();
    for (const key of keys) {
      expect(sheet.icones[key].category).toBe('ressource');
      expect(existsSync(join(dest, `${key}.png`)), key).toBe(true);
    }
    expect(readdirSync(dest)).toHaveLength(keys.length + 2);
  });

  it('sans icônes demandées, aucune icône', () => {
    const dest = tmp();
    expect(copyIconesForNeeds({ game: 'g', label: 'G', common: [] }, dest).icones).toBe(0);
    expect(read(join(dest, 'index.json'))).toEqual([]);
  });
});

describe('copie des matières et modèles 3D', () => {
  it('un jeu en 3D reçoit les matières et modèles demandés, à plat, avec leur licence', () => {
    const dest = tmp();
    const besoins = { game: 'g', label: 'G', common: [], monde3d: ['matiere'] };
    const { elements, copied } = copyMonde3dForNeeds(besoins, dest);
    const sheet = read(join(dest, 'monde3d.json'));
    expect(elements).toBeGreaterThan(0);
    expect(copied).toBe(elements * 2);
    expect(sheet.license).toBeTruthy();
    expect(existsSync(join(dest, 'herbe-c.webp'))).toBe(true);
    expect(existsSync(join(dest, 'nature.glb'))).toBe(false);
  });

  it('une carte peinte arrive entière dans son dossier, avec sa fiche', () => {
    const dest = tmp();
    const besoins = { game: 'g', label: 'G', common: [], cartes: ['twr-dfs-friend'] };
    expect(copyCartesForNeeds(besoins, dest).cartes).toBe(1);
    expect(read(join(dest, 'carte.json')).jeu).toBe('twr-dfs-friend');
    expect(existsSync(join(dest, 'vue-0', 'loin.webp'))).toBe(true);
    expect(copyCartesForNeeds({ ...besoins, cartes: [] }, tmp()).cartes).toBe(0);
  });
});

describe('autres héros', () => {
  it('un autre héros ne va qu’au jeu qui le demande, sans ses scènes de référence', () => {
    const none = tmp();
    expect(copyAutresHerosForNeeds({ game: 'g', label: 'G', common: [] }, none).heros).toBe(0);
    const dest = tmp();
    const needs = { game: 'g', label: 'G', common: [], autresHeros: ['tom-dkk'] };
    expect(copyAutresHerosForNeeds(needs, dest).heros).toBe(1);
    const card = read(join(dest, 'tom-dkk', 'heros.json'));
    expect(card.scenes).toBeUndefined();
    const images = readdirSync(join(dest, 'tom-dkk')).filter((n) => n !== 'heros.json');
    expect(images.sort()).toEqual(autreHerosFiles(card).sort());
    // le Tom de DKK n'est pas un personnage commun : aucun jeu de combat ne le reçoit
    const common = tmp();
    copyForNeeds({ game: 'g', label: 'G', common: ['idle'] }, common);
    expect(read(join(common, 'index.json'))).not.toContain('tom-dkk');
  });
});
