/* Images d'origine jointes à l'export quand l'import d'une planche a des alertes. */
import { describe, expect, it } from 'vitest';
import { underDir } from '../src/assets/export-sources';
import { ALERTS_FILE, keepsSource, sheetFiles, withImportSources } from '../src/assets/import-sources';
import type { ImportedSheet } from '../src/assets/sheet-import';
import type { ZipFile } from '../src/assets/zip';

const png = (n: number) => new Blob([new Uint8Array(n)], { type: 'image/png' });
const sheet = (file: string, warnings: string[], source?: Blob): ImportedSheet => ({
  blob: png(4),
  entry: { file } as ImportedSheet['entry'],
  warnings,
  ...(source ? { source } : {}),
});

describe('images d’origine à l’export', () => {
  it('gardées seulement si l’import a signalé quelque chose ou gardé l’original', () => {
    expect(keepsSource([])).toBe(false);
    expect(keepsSource(['Ligne 2 : …'])).toBe(true);
    expect(keepsSource([], true)).toBe(true);
  });

  it('rangées à part avec la liste des alertes, une seule fois pour un panier', async () => {
    const source = png(10);
    const seen = new Map<string, ZipFile>();
    const files = [
      ...(await sheetFiles('mat/', 'p8_a', sheet('p8_a.png', ['Ligne 1 : trop grand'], source), seen)),
      ...(await sheetFiles('mat/', 'p8_b', sheet('p8_b.png', ['Ligne 1 : trop grand'], source), seen)),
      ...(await sheetFiles('mat/', 'p8_c', sheet('p8_c.png', []), seen)),
    ];
    const out = withImportSources(underDir('animations/', files));
    const names = out.map((f) => f.name);
    expect(names).toContain('sources-import/animations/mat/p8_a.source.png');
    expect(names.filter((n) => n.includes('.source.'))).toHaveLength(1);
    expect(names).toContain('animations/mat/p8_c.png');
    const report = JSON.parse(new TextDecoder().decode(out.find((f) => f.name === ALERTS_FILE)!.data));
    expect(Object.keys(report).sort()).toEqual(['animations/mat/p8_a.png', 'animations/mat/p8_b.png']);
    expect(report['animations/mat/p8_b.png'].source).toBe('sources-import/animations/mat/p8_a.source.png');
  });

  it('rien de plus quand tout s’est bien passé', async () => {
    const files = await sheetFiles('mat/', 'p8_c', sheet('p8_c.png', []), new Map());
    expect(withImportSources(files).map((f) => f.name)).toEqual(['mat/p8_c.png']);
  });
});
