/* Planches à refaire (animations/a-refaire.json) : à l'intégration d'un export, une planche abîmée (taille
   fausse, pixels en pâtés, dessin irrégulier) y est listée avec la raison, par personnage. L'atelier la marque
   « à refaire » jusqu'à ce qu'une nouvelle version soit importée puis intégrée (Claude retire alors la ligne). */

/** Par personnage, puis par planche : la raison. */
export type RedoList = Record<string, Record<string, string>>;

const FILE = 'animations/a-refaire.json';
let list: RedoList = {};
let loading: Promise<void> | null = null;

/** Lit la liste une fois (banque injoignable : rien à refaire). */
export function loadRedoList(): Promise<void> {
  loading ??= fetch(FILE, { cache: 'no-cache' })
    .then((r) => (r.ok ? (r.json() as Promise<RedoList>) : {}))
    .then((file) => {
      list = file;
    })
    .catch(() => undefined);
  return loading;
}

/** Pourquoi la planche est à refaire, ou null. */
export const redoReason = (charId: string, sheetId: string): string | null => list[charId]?.[sheetId] ?? null;

/** Nombre de planches à refaire d'un personnage. */
export const redoCount = (charId: string): number => Object.keys(list[charId] ?? {}).length;
