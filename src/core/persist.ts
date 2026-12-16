/* Sur téléphone, le navigateur peut effacer les données d'un site (manque de place, site peu visité) : les
   images importées et pas encore exportées seraient perdues. On lui demande de garder celles de l'atelier. */

/** Demande un stockage protégé ; renvoie vrai si le navigateur s'engage à ne pas l'effacer de lui-même. */
export async function protectStorage(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist) return false;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}
