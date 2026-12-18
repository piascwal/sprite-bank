/* Planches à refaire (animations/a-refaire.json) : à l'intégration d'un export, une planche abîmée (taille
   fausse, pixels en pâtés, dessin irrégulier) y est listée avec la raison, par personnage. L'atelier la marque
   « à régénérer » jusqu'à ce qu'une nouvelle version soit importée puis intégrée (Claude retire alors la ligne).
   Un import fait sur l'appareil aux alertes graves (images manquantes, coupées ou déplacées) est marqué
   « à vérifier » : Mathieu choisit de le régénérer ou de l'exporter pour avis. */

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
  return `Import douteux (${bad.length} alerte${bad.length > 1 ? 's' : ''} grave${bad.length > 1 ? 's' : ''}, par exemple ${bad[0]}). Regarde l'aperçu : si c'est bien, exporte-la et Claude donnera son avis ; sinon régénère-la`;
}

type Local = { warnings: readonly string[] };

/**
 * Pourquoi la planche est à régénérer (liste de la banque), ou null. Un import fait sur cet appareil la
 * remplace : il est jugé à part (importFailure, « à vérifier »).
 */
export const sheetRedo = (charId: string, sheetId: string, local?: Local): string | null =>
  local ? null : redoReason(charId, sheetId);

/** Ce qu'il faut regarder : à régénérer (banque) ou import douteux (appareil). */
export const sheetTodo = (charId: string, sheetId: string, local?: Local): string | null =>
  sheetRedo(charId, sheetId, local) ?? (local ? importFailure(local.warnings) : null);

/** Planches à régénérer et imports à vérifier d'un personnage. */
export function redoCountWith(
  charId: string,
  local: ReadonlyMap<string, Local>,
): { redo: number; check: number } {
  const redo = Object.keys(list[charId] ?? {}).filter((id) => !local.has(id)).length;
  const check = [...local.values()].filter((l) => importFailure(l.warnings)).length;
  return { redo, check };
}
