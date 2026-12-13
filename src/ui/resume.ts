/* « Reprendre » : le dernier prompt copié pour chaque personnage (pose ou planche d'animation), gardé sur
   l'appareil. En revenant de l'appli d'IA, le bandeau en haut de la fiche du personnage permet d'importer
   l'image tout de suite, sans chercher la pose ou la planche dans la liste. */

export interface CopiedPrompt {
  kind: 'pose' | 'anim';
  /** Clé de la pose ou identifiant de la planche. */
  id: string;
  label: string;
  /** Moment de la copie (ms) : une image importée après fait disparaître le bandeau. */
  at: number;
}

const KEY = 'sb-last-prompt';

function readAll(): Record<string, CopiedPrompt> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, CopiedPrompt>;
  } catch {
    return {};
  }
}

export const lastCopied = (charId: string): CopiedPrompt | undefined => readAll()[charId];

export function rememberCopied(charId: string, copied: Omit<CopiedPrompt, 'at'>): void {
  const all = readAll();
  all[charId] = { ...copied, at: Date.now() };
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // stockage indisponible : pas de bandeau « Reprendre »
  }
}

export function forgetCopied(charId: string): void {
  const all = readAll();
  delete all[charId];
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // rien à faire
  }
}
