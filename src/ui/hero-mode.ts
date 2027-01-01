/* Les deux usages de la fiche d'un héros : « Voir » (ce que la banque a déjà) et « À créer » (ce qui manque,
   avec les prompts et l'import). Gardé d'une visite à l'autre : on retrouve la fiche comme on l'a laissée en
   revenant de l'appli d'IA. */

export type HeroMode = 'voir' | 'creer';

const KEY = 'sb-hero-mode';

function read(): HeroMode {
  try {
    return localStorage.getItem(KEY) === 'creer' ? 'creer' : 'voir';
  } catch {
    return 'voir';
  }
}

let mode: HeroMode = read();

export const heroMode = (): HeroMode => mode;
export const creating = (): boolean => mode === 'creer';

export function setHeroMode(next: HeroMode): void {
  mode = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // stockage indisponible : le choix vaut pour cette visite
  }
}
