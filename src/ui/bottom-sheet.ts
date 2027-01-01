/* Volet du bas : le détail d'une planche ou d'un élément (prompt, import, aperçu) s'ouvre par-dessus la
   liste, au pouce. La liste derrière ne bouge pas : en le fermant, on retrouve exactement sa place. */

let backdrop: HTMLElement | null = null;
let current: HTMLElement | null = null;
let onClose: (() => void) | undefined;

function ensureBackdrop(): HTMLElement {
  if (backdrop) return backdrop;
  backdrop = document.createElement('div');
  backdrop.className = 'bsBack hidden';
  backdrop.addEventListener('click', () => closeSheet());
  document.body.appendChild(backdrop);
  return backdrop;
}

/**
 * Ouvre un volet (l'élément est déplacé hors des écrans, par-dessus tout l'atelier).
 * @param closed appelé à la fermeture (bouton, fond ou ouverture d'un autre volet)
 */
export function openSheet(el: HTMLElement, closed?: () => void): void {
  if (current && current !== el) closeSheet();
  ensureBackdrop().classList.remove('hidden');
  if (el.parentElement !== document.body) document.body.appendChild(el);
  el.classList.add('bsheet');
  el.classList.remove('hidden');
  current = el;
  onClose = closed;
}

/** Ferme le volet ouvert ; faux s'il n'y en avait pas. */
export function closeSheet(): boolean {
  if (!current) return false;
  current.classList.add('hidden');
  backdrop?.classList.add('hidden');
  const done = onClose;
  current = null;
  onClose = undefined;
  done?.();
  return true;
}

export const sheetOpen = (el: HTMLElement): boolean => current === el;
