/* Section « À créer » de l'onglet des objets de décor : les objets qu'un jeu attend, chacun avec son
   prompt à copier et une image de référence de style (des objets existants, sur fond magenta). */
import {
  PROP_REQUESTS,
  STYLE_REFERENCES,
  propRequestPrompt,
  type PropRequest,
} from '../catalog/prop-requests';
import { escapeHtml } from '../core/text';
import { copyImage, copyText, newCanvas, shareOrDownloadImage, toast } from './dom';

const REF_SIZE = 1024;

/** Les demandes dont l'objet n'est pas encore dans la banque. */
export const pendingRequests = (existing: Set<string>): PropRequest[] =>
  PROP_REQUESTS.filter((r) => !existing.has(r.id));

function requestCard(r: PropRequest): string {
  return `<div class="card req propReq">
      <span class="cl">${escapeHtml(r.name)}</span>
      <span class="badge">pour ${escapeHtml(r.games.join(', '))} · largeur ${r.width} · <code>${escapeHtml(r.id)}</code></span>
      <p class="note">${escapeHtml(r.desc)}</p>
      <div class="row">
        <button class="nav sm" data-req-prompt="${escapeHtml(r.id)}">COPIER LE PROMPT</button>
        <button class="nav sm alt" data-req-ref="${escapeHtml(r.id)}">IMAGE DE RÉFÉRENCE</button>
      </div>
    </div>`;
}

export function requestsHtml(existing: Set<string>): string {
  const list = pendingRequests(existing);
  if (!list.length) return '';
  return `<h3 class="gridTitle">À CRÉER (${list.length})</h3>
    <p class="note">Objets attendus par un jeu. Joins à ton IA d'images l'image de référence (le style à suivre),
      colle le prompt, puis envoie l'image obtenue (fond magenta) pour qu'elle rejoigne la banque.</p>
    <div class="propGrid">${list.map(requestCard).join('')}</div>`;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Objets existants côte à côte sur fond magenta, au format des images générées. */
async function referenceImage(urls: string[]): Promise<HTMLCanvasElement> {
  const [canvas, ctx] = newCanvas(REF_SIZE);
  ctx.fillStyle = '#ff00ff';
  ctx.fillRect(0, 0, REF_SIZE, REF_SIZE);
  const imgs = (await Promise.all(urls.map(loadImage))).filter((i): i is HTMLImageElement => !!i);
  const slot = REF_SIZE / Math.max(1, imgs.length);
  ctx.imageSmoothingEnabled = false;
  imgs.forEach((img, i) => {
    const k = Math.min((slot * 0.8) / img.width, (REF_SIZE * 0.6) / img.height);
    const w = img.width * k;
    const h = img.height * k;
    ctx.drawImage(img, i * slot + (slot - w) / 2, (REF_SIZE - h) / 2, w, h);
  });
  return canvas;
}

/** Réagit aux boutons d'une demande ; `imageUrl` donne la première image d'un objet de la banque. */
export async function onRequestClick(
  target: HTMLElement,
  imageUrl: (id: string) => string | null,
): Promise<void> {
  const promptId = target.closest<HTMLElement>('[data-req-prompt]')?.dataset.reqPrompt;
  const refId = target.closest<HTMLElement>('[data-req-ref]')?.dataset.reqRef;
  const req = PROP_REQUESTS.find((r) => r.id === (promptId ?? refId));
  if (!req) return;
  if (promptId) return copyText(propRequestPrompt(req), 'Prompt copié');
  const urls = STYLE_REFERENCES.map(imageUrl).filter((u): u is string => !!u);
  const canvas = await referenceImage(urls);
  if (await copyImage(canvas)) toast('Image de référence copiée');
  else await shareOrDownloadImage(canvas, `reference-${req.id}.png`);
}
