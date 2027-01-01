import { afterEach, describe, expect, it, vi } from 'vitest';

// le rendu des sprites interroge l'écran dès son chargement
vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener: () => {} })) as never;
});

import { initStart } from '../src/ui/hero-start';

type Listener = (event: { target: unknown }) => void;

/** Branche le départ du héros sur un faux volet, et rend son écouteur « change ». */
function changeListener(): Listener {
  const listeners = new Map<string, Listener>();
  const pane = { addEventListener: (type: string, listener: Listener) => listeners.set(type, listener) };
  vi.stubGlobal('document', { querySelector: () => pane });
  initStart(() => {});
  return listeners.get('change')!;
}

afterEach(() => vi.unstubAllGlobals());

describe('champs du départ d’un héros', () => {
  it('garde le héros modèle choisi et la description tapée', () => {
    const change = changeListener();
    const model = { value: 'mat', dataset: {}, closest: () => null };
    const description = { value: 'sweat gris', dataset: {}, closest: () => null };
    change({ target: model });
    change({ target: description });
    expect(model.value).toBe('mat');
    expect(description.value).toBe('sweat gris');
  });

  it('vide un champ d’import, pour pouvoir reprendre le même fichier', () => {
    const field = { value: 'image.png', files: [], dataset: { startFile: 'garde' }, closest: () => null };
    changeListener()({ target: field });
    expect(field.value).toBe('');
  });
});
