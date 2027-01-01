/* Les personnages qui ont quelque chose à envoyer : images importées, réglages changés ou nouveau héros. */
import { roster } from '../catalog/roster';
import type { Character } from '../catalog/types';
import { hasRepoLayer, pendingChanges, settingsChanges } from './local-changes';
import { spriteCount } from './sprite-store';

/** Personnage créé sur cet appareil (pas encore dans la banque) : on exporte son dossier complet. */
export const isNew = (c: Character): boolean => c.custom && !hasRepoLayer(c.id) && spriteCount(c.id) > 0;

/** Les personnages qui ont quelque chose à exporter. */
export function candidates(): Character[] {
  return roster.filter((c) => isNew(c) || pendingChanges(c.id).length > 0 || settingsChanges(c).length > 0);
}
