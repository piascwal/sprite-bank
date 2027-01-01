/* Adresse de l'atelier (#heros, #heros/mat, #multix…) : le bouton Retour du téléphone ramène à l'écran
   précédent, et une page rechargée (retour de l'appli d'IA) rouvre le héros sur lequel on travaillait. */

/** Ferme ce qui est ouvert par-dessus l'écran ; vrai si quelque chose l'était. */
type Dismiss = () => boolean;

let apply: (route: string) => void = () => {};
const overlays: Dismiss[] = [];
let shown = '';

const currentRoute = (): string => location.hash.replace(/^#/, '');

/** Va à cette adresse (rien si on y est déjà). */
export function navigate(route: string): void {
  if (route === shown) return;
  history.pushState({ inside: true }, '', `#${route}`);
  shown = route;
  apply(route);
}

/** Bouton Retour de l'atelier : l'entrée précédente si on en vient, sinon l'adresse donnée. */
export function goBack(fallback: string): void {
  if ((history.state as { inside?: boolean } | null)?.inside) history.back();
  else navigate(fallback);
}

/** Déclare un volet ou une fenêtre que le Retour du téléphone doit fermer avant de changer d'écran. */
export const onBack = (dismiss: Dismiss): void => void overlays.push(dismiss);

/** @param handler affiche l'écran d'une adresse (vide : l'accueil) */
export function initRouter(handler: (route: string) => void): void {
  apply = handler;
  window.addEventListener('popstate', () => {
    if (currentRoute() !== shown && overlays.some((dismiss) => dismiss())) {
      // le Retour a fermé le volet : on reste sur le même écran
      history.pushState({ inside: true }, '', `#${shown}`);
      return;
    }
    shown = currentRoute();
    apply(shown);
  });
  shown = currentRoute();
  apply(shown);
}
