/* Planches à refaire (animations/a-refaire.json) : à l'intégration d'un export, une planche abîmée (taille
   fausse, pixels en pâtés, dessin irrégulier) y est listée avec la raison, par personnage. L'atelier la marque
   « à régénérer » jusqu'à ce qu'une nouvelle version soit importée puis intégrée (Claude retire alors la ligne).
   Un import fait sur l'appareil qui a raté (images manquantes, coupées ou déplacées) est marqué de même. */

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

/** Au-delà de ce décalage (8 pixels du dessin 8 bits), une image coupée ou abaissée est ratée. */
const GRAVE_PX = 32;

/** Une alerte d'import qui veut dire que la planche a raté (et pas seulement qu'elle a été retouchée). */
function grave(warning: string): boolean {
  if (/au lieu de|aucune image/.test(warning)) return true;
  const px = /(?:abaissée|dépasse de la case) de (\d+) px/.exec(warning);
  return !!px && Number(px[1]) >= GRAVE_PX;
}

/**
 * Ce qu'un import a signalé de grave (images manquantes, image coupée ou abaissée de 32 px ou plus) : la planche
 * a raté et doit être régénérée. Null si l'import est utilisable.
 */
export function importFailure(warnings: readonly string[]): string | null {
  const bad = warnings.filter(grave);
  if (!bad.length) return null;
  return `Import raté (${bad.length} alerte${bad.length > 1 ? 's' : ''} grave${bad.length > 1 ? 's' : ''}, par exemple ${bad[0]}) : régénérer la planche, ou la réimporter si l'atelier a été corrigé depuis`;
}

/**
 * Pourquoi la planche est à régénérer : l'import fait sur cet appareil s'il a raté (il remplace la version
 * de la banque), sinon la liste de la banque. Null si rien à refaire.
 */
export function sheetRedo(
  charId: string,
  sheetId: string,
  local?: { warnings: readonly string[] },
): string | null {
  return local ? importFailure(local.warnings) : redoReason(charId, sheetId);
}

/** Nombre de planches à régénérer d'un personnage, imports de cet appareil compris. */
export function redoCountWith(
  charId: string,
  local: ReadonlyMap<string, { warnings: readonly string[] }>,
): number {
  const ids = new Set([...Object.keys(list[charId] ?? {}), ...local.keys()]);
  return [...ids].filter((id) => sheetRedo(charId, id, local.get(id))).length;
}
