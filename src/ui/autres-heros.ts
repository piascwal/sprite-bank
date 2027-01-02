/* Écran « Autres héros » de l'atelier (univers Héros) : des personnages gardés à part, avec leur propre
   direction artistique (autres-heros/). Ils n'ont ni style de combat ni planches au gabarit commun, et aucun jeu
   ne les reçoit sans les demander. Le détail montre chaque pose, fait jouer ses animations, puis les scènes où
   le héros apparaît. Consultation seulement. */
import { escapeHtml } from '../core/text';
import { closeSheet, openSheet } from './bottom-sheet';
import { $, on } from './dom';
import { icon } from './icons';
import { animate, fetchJson, type SheetAnimation } from './npcs';

interface Pose {
  name: string;
  images: string[];
  animation?: SheetAnimation;
}
/** Fiche d'un autre héros (autres-heros/<id>/heros.json). */
interface AutreHeros {
  id: string;
  name: string;
  description: string;
  color: string;
  poses: Pose[];
  /** Images où il apparaît avec d'autres (référence : jamais copiées dans un jeu). */
  scenes?: string[];
  source?: string;
}

const DIR = 'autres-heros/';
const PREVIEW = 132;

export const AUTRES_HTML = `
  <div class="screen" id="s-autres">
    <div class="scroll">
      <div class="pageHead"><h1>Autres héros</h1></div>
      <p class="note">Des héros gardés à part, chacun avec sa propre direction artistique. Un jeu les demande dans
        ses besoins (<code>autresHeros</code> : identifiants ou « * ») ; les autres jeux ne les reçoivent pas.</p>
      <div id="autreDetail" class="hidden"></div>
      <div id="autreList">Chargement…</div>
    </div>
  </div>`;

let heroes: AutreHeros[] = [];
let stopAnimations: (() => void) | null = null;

const url = (h: AutreHeros, file: string) => `${DIR}${h.id}/${file}`;

function card(h: AutreHeros): string {
  const count = h.poses.reduce((n, p) => n + (p.animation?.animations.length ?? 0), 0);
  return `<button class="card" data-autre="${escapeHtml(h.id)}">
      <img src="${url(h, h.poses[0]!.images[0]!)}" alt="" loading="lazy" />
      <span class="cl">${escapeHtml(h.name)}</span>
      <small>${h.poses.length} séries · ${count} animations</small>
    </button>`;
}

const figure = (h: AutreHeros, file: string) =>
  `<figure><img src="${url(h, file)}" alt="" loading="lazy" /><figcaption>${escapeHtml(file.replace(/\.\w+$/, ''))}</figcaption></figure>`;

function poseBlock(h: AutreHeros, p: Pose, i: number): string {
  const canvases = (p.animation?.animations ?? []).map(
    (a) =>
      `<figure><canvas width="${PREVIEW}" height="${PREVIEW}"></canvas><figcaption>${escapeHtml(a.name)}</figcaption></figure>`,
  );
  return `<h4>${escapeHtml(p.name)}</h4><div class="propVariants" data-pose="${i}">${p.images.map((f) => figure(h, f)).join('')}${canvases.join('')}</div>`;
}

function showDetail(h: AutreHeros): void {
  stopAnimations?.();
  let open = true;
  const stops: (() => void)[] = [];
  const scenes = h.scenes?.length
    ? `<h4>Scènes où il apparaît</h4><div class="propVariants">${h.scenes.map((f) => figure(h, f)).join('')}</div>`
    : '';
  $('#autreDetail').innerHTML =
    `<div class="sheetHead"><h3>${escapeHtml(h.name)}<small>${escapeHtml(h.id)}</small></h3><button class="iconBtn" id="autreClose" aria-label="Fermer">${icon('close')}</button></div>` +
    `<p>${escapeHtml(h.description)}</p>${h.poses.map((p, i) => poseBlock(h, p, i)).join('')}${scenes}` +
    (h.source ? `<p>Origine : <code>${escapeHtml(h.source)}</code></p>` : '');
  h.poses.forEach((p, i) => {
    const animation = p.animation;
    if (!animation) return;
    const canvases = [...$(`#autreDetail [data-pose="${i}"]`).querySelectorAll('canvas')];
    const sheet = new Image();
    sheet.onload = () => {
      // le volet a pu être fermé pendant le chargement
      if (open) stops.push(animate(canvases, sheet, animation));
    };
    sheet.src = url(h, animation.sheet);
  });
  stopAnimations = () => {
    open = false;
    stops.forEach((stop) => stop());
  };
  openSheet($('#autreDetail'), () => stopAnimations?.());
}

export function initAutresHeros(): void {
  on('#autreList', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLElement>('[data-autre]');
    const hero = heroes.find((h) => h.id === button?.dataset.autre);
    if (hero) showDetail(hero);
  });
  on('#autreDetail', (event) => {
    if ((event.target as HTMLElement).closest('#autreClose')) closeSheet();
  });
}

/** Ouvre l'écran (les fiches ne sont lues qu'à la première ouverture). */
export async function openAutresHeros(): Promise<void> {
  if (heroes.length) return;
  const ids = (await fetchJson<string[]>(`${DIR}index.json`)) ?? [];
  const all = await Promise.all(ids.map((id) => fetchJson<AutreHeros>(`${DIR}${id}/heros.json`)));
  heroes = all.filter((h): h is AutreHeros => !!h);
  $('#autreList').innerHTML = heroes.length
    ? `<div class="grid">${heroes.map(card).join('')}</div>`
    : 'Aucun autre héros dans la banque.';
}
