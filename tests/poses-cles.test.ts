import { describe, expect, it } from 'vitest';
import { findKeyPoses, keyPoseRows } from '../src/assets/sheet-slicer';

/** Image RGBA transparente avec des carrés pleins (une « pose » par carré). */
function image(w: number, h: number, carres: [number, number][], cote = 20): Uint8ClampedArray {
  const d = new Uint8ClampedArray(w * h * 4);
  for (const [x0, y0] of carres)
    for (let y = y0; y < y0 + cote; y++) for (let x = x0; x < x0 + cote; x++) d[(y * w + x) * 4 + 3] = 255;
  return d;
}

describe('poses clés (une image par figure, disposition libre)', () => {
  const seg = (anim: string) => ({ anim, label: anim, frames: 3, fps: 8 });
  const rows = [
    [seg('a'), seg('b')],
    [seg('c'), seg('d')],
    [seg('e'), seg('f')],
  ];

  it('3 lignes de 2 ou 2 lignes de 3 : les 6 poses dans l’ordre de lecture', () => {
    const trois = findKeyPoses(
      image(100, 120, [
        [10, 10],
        [60, 10],
        [10, 50],
        [60, 50],
        [10, 90],
        [60, 90],
      ]),
      100,
      120,
      6,
    );
    expect(trois.map((f) => [f.x0, f.y0])).toEqual([
      [10, 10],
      [60, 10],
      [10, 50],
      [60, 50],
      [10, 90],
      [60, 90],
    ]);
    const deux = findKeyPoses(
      image(140, 80, [
        [10, 10],
        [60, 10],
        [110, 10],
        [10, 50],
        [60, 50],
        [110, 50],
      ]),
      140,
      80,
      6,
    );
    expect(deux.map((f) => [f.x0, f.y0])).toEqual([
      [10, 10],
      [60, 10],
      [110, 10],
      [10, 50],
      [60, 50],
      [110, 50],
    ]);
  });

  it('chaque animation répète sa pose sur toutes ses images', () => {
    const poses = findKeyPoses(
      image(100, 120, [
        [10, 10],
        [60, 10],
        [10, 50],
        [60, 50],
        [10, 90],
        [60, 90],
      ]),
      100,
      120,
      6,
    );
    const r = keyPoseRows(poses, rows);
    expect(r.map((l) => l.length)).toEqual([6, 6, 6]);
    expect(r[0]![2]).toBe(poses[0]);
    expect(r[0]![3]).toBe(poses[1]);
    expect(r[2]![5]).toBe(poses[5]);
  });

  it('il en manque une : erreur claire', () => {
    expect(() =>
      findKeyPoses(
        image(100, 80, [
          [10, 10],
          [60, 10],
          [10, 50],
        ]),
        100,
        80,
        6,
      ),
    ).toThrow(/3 pose/);
  });
});
