import { describe, expect, it } from 'vitest';
import { ExportMarks, pendingCount, underDir, type KeyValue } from '../src/assets/export-sources';

const memory = (): KeyValue => {
  const map = new Map<string, string>();
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, v) };
};

describe('export global', () => {
  it('range les fichiers dans le dossier de la banque', () => {
    const files = underDir('characters/', [{ name: 'mat/idle.webp', data: new Uint8Array() }]);
    expect(files[0]!.name).toBe('characters/mat/idle.webp');
  });

  it('ne compte que ce qui n’est pas encore exporté', () => {
    const items = [
      { id: 'a', label: 'A', detail: '', count: 3, exported: false },
      { id: 'b', label: 'B', detail: '', count: 5, exported: true },
    ];
    expect(pendingCount(items)).toBe(3);
  });

  it('une nouvelle image rend l’élément de nouveau à exporter', () => {
    const store = memory();
    const marks = new ExportMarks('test', () => store);
    marks.mark('mat', 'idle:1');
    expect(marks.isExported('mat', 'idle:1')).toBe(true);
    expect(marks.isExported('mat', 'idle:1,walk:2')).toBe(false);
  });

  it('oublie les marques des éléments intégrés à la banque', () => {
    const store = memory();
    const marks = new ExportMarks('test', () => store);
    marks.mark('mat', 'x');
    marks.mark('lolo', 'y');
    marks.keepOnly(['lolo']);
    expect(marks.isExported('mat', 'x')).toBe(false);
    expect(marks.isExported('lolo', 'y')).toBe(true);
  });
});
