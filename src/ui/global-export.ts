/* Export global : un bouton toujours visible (en haut) compte les images importées sur cet appareil et pas
   encore exportées, tous onglets confondus. Il ouvre la liste de tout ce qui est à envoyer, cochée par défaut
   (ce qui est déjà parti dans un .zip est décoché) ; la sélection part dans un seul .zip rangé comme la
   banque, à déposer à sa racine. Fermer la page avec des images en attente demande confirmation. */
import { downloadZip } from '../assets/character-files';
import {
  exportSources,
  pendingCount,
  underDir,
  type ExportItem,
  type ExportSource,
} from '../assets/export-sources';
import { withImportSources } from '../assets/import-sources';
import type { ZipFile } from '../assets/zip';
import { protectStorage } from '../core/persist';
import { escapeHtml } from '../core/text';
import { $, $$, on, toast } from './dom';
import { icon } from './icons';
import { onBack } from './router';

export const GLOBAL_EXPORT_BUTTON = `<button class="nav sm alt" id="gxOpen">${icon('export')}<span id="gxCount">Exporter</span></button>`;

export const GLOBAL_EXPORT_HTML = `
  <div class="hidden" id="gx">
    <div class="gxBox">
      <div class="sheetHead"><h3>Exporter vers la banque</h3><button class="iconBtn" id="gxClose" aria-label="Fermer">${icon('close')}</button></div>
      <p class="note">Tout ce qui est importé sur cet appareil et pas encore exporté, tous onglets confondus.
        Décoche une image ratée pour la garder ici. Le .zip est rangé comme la banque : donne-le à Claude
        dans le projet sprite-bank, les jeux seront reconstruits tout seuls.</p>
      <p class="note" id="gxStore"></p>
      <label class="chk"><input type="checkbox" id="gxAll" /> <b>Tout sélectionner</b></label>
      <div id="gxList">Chargement…</div>
      <div class="row">
        <button class="nav sm" id="gxGo">Exporter la sélection</button>
      </div>
    </div>
  </div>`;

/** Les originaux gardés à l'import (« garder l'original »), que Claude retravaillera à l'intégration. */
const REWORK_FILE = 'a-retravailler.json';

let pending = 0;
let protectedStore = false;

async function collect(): Promise<[ExportSource, ExportItem[]][]> {
  return Promise.all(
    exportSources().map(async (s): Promise<[ExportSource, ExportItem[]]> => {
      try {
        return [s, await s.items()];
      } catch {
        return [s, []];
      }
    }),
  );
}

/** Recompte ce qui attend un export et met le bouton à jour. */
export async function refreshGlobalExport(): Promise<void> {
  const all = await collect();
  pending = all.reduce((n, [, items]) => n + pendingCount(items), 0);
  const button = $('#gxOpen');
  $('#gxCount').textContent = pending ? `Exporter ${pending}` : 'Exporter';
  button.classList.toggle('alt', pending === 0);
}

function row(source: number, item: ExportItem): string {
  const done = item.exported ? ' <b class="gxDone">déjà exporté</b>' : '';
  return `<label class="chk gxRow"><input type="checkbox" data-src="${source}" data-id="${escapeHtml(item.id)}"${item.exported ? '' : ' checked'} />
    <span><b>${escapeHtml(item.label)}</b> · ${item.count}${done}<small>${escapeHtml(item.detail)}</small></span></label>`;
}

async function render(): Promise<void> {
  $('#gxList').textContent = 'Chargement…';
  const all = await collect();
  const groups = all
    .map(([s, items], i) =>
      items.length ? `<h3>${escapeHtml(s.title)}</h3>${items.map((item) => row(i, item)).join('')}` : '',
    )
    .join('');
  $('#gxList').innerHTML = groups || '<p class="note">Rien à exporter sur cet appareil.</p>';
  syncAll();
}

function syncAll(): void {
  const boxes = $$<HTMLInputElement>('#gxList input');
  const all = $<HTMLInputElement>('#gxAll');
  all.checked = boxes.length > 0 && boxes.every((b) => b.checked);
  all.indeterminate = !all.checked && boxes.some((b) => b.checked);
}

/** Les identifiants cochés, source par source. */
function selection(): Map<number, string[]> {
  const picked = new Map<number, string[]>();
  for (const box of $$<HTMLInputElement>('#gxList input:checked')) {
    const i = Number(box.dataset.src);
    picked.set(i, [...(picked.get(i) ?? []), box.dataset.id!]);
  }
  return picked;
}

async function exportSelection(): Promise<void> {
  const picked = selection();
  if (!picked.size) return toast('Rien de coché');
  toast('Préparation du fichier…');
  const sources = exportSources();
  const files: ZipFile[] = [];
  const reminders: string[] = [];
  for (const [i, ids] of picked) {
    const s = sources[i]!;
    files.push(...underDir(s.dir, await s.files(ids)));
    const added = s.newIds?.(ids) ?? [];
    if (added.length) reminders.push(`${s.dir}index.json : ${added.map((id) => `"${id}"`).join(', ')}`);
  }
  files.splice(0, files.length, ...withImportSources(files));
  const rework = files.filter((f) => f.rework).map((f) => f.name);
  if (rework.length)
    files.push({ name: REWORK_FILE, data: new TextEncoder().encode(`${JSON.stringify(rework, null, 2)}\n`) });
  if (reminders.length) {
    const note = `Nouveaux identifiants à ajouter :\n${reminders.join('\n')}\n`;
    files.push({ name: 'A-AJOUTER-DANS-index.json.txt', data: new TextEncoder().encode(note) });
  }
  downloadZip(files, `sprite-bank-export-${new Date().toISOString().slice(0, 10)}.zip`);
  for (const [i, ids] of picked) sources[i]!.markExported(ids);
  toast('Zip prêt : donne-le à Claude dans sprite-bank');
  await Promise.all([render(), refreshGlobalExport()]);
}

function showStore(): void {
  $('#gxStore').textContent = protectedStore
    ? 'Stockage protégé : le navigateur ne les effacera pas de lui-même.'
    : 'Attention : ce navigateur n’a pas accepté de protéger le stockage. Il peut effacer les images en attente s’il manque de place : exporte sans trop attendre (ou installe l’atelier sur l’écran d’accueil).';
}

function open(show: boolean): void {
  $('#gx').classList.toggle('hidden', !show);
  if (show) {
    showStore();
    void render();
  }
}

export function initGlobalExport(): void {
  // par-dessus tout l'atelier, hors des écrans des onglets
  document.body.appendChild($('#gx'));
  void protectStorage().then((ok) => (protectedStore = ok));
  onBack(() => !$('#gx').classList.contains('hidden') && (open(false), true));
  on('#gxOpen', () => open(true));
  on('#gxClose', () => open(false));
  on('#gxGo', () => void exportSelection());
  on(
    '#gxAll',
    (event) => {
      const checked = (event.target as HTMLInputElement).checked;
      for (const box of $$<HTMLInputElement>('#gxList input')) box.checked = checked;
    },
    'change',
  );
  on('#gxList', syncAll, 'change');
  // les imports passent par des champs de fichier : on recompte peu après chacun
  document.addEventListener('change', () => setTimeout(() => void refreshGlobalExport(), 2500));
  setInterval(() => void refreshGlobalExport(), 15000);
  void refreshGlobalExport();
  // fermer la page (ou la recharger) avec des images en attente : le navigateur demande confirmation
  window.addEventListener('beforeunload', (event) => {
    if (pending > 0) event.preventDefault();
  });
}
