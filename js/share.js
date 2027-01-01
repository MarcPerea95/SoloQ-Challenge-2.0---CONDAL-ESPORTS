// Los enlaces públicos solo llevan el playerId estable y opciones de la vista.
import { action, box, el } from './ui.js';
import { pct, format } from './format.js';

export function shareTools(people, edition, options) {
  const panel = box('shareTools');
  const status = el('span', '');
  status.setAttribute('role', 'status');
  const manual = el('textarea', '');
  manual.readOnly = true;
  manual.hidden = true;
  manual.setAttribute('aria-label', 'Contenido para copiar');
  async function copy(discord) {
    const url = new URL(location.href);
    if (edition) url.searchParams.set('sc', edition.id);
    const route = people.length === 2 ? 'comparar' : edition ? 'clasificacion' : 'resumen';
    url.hash = route + '?' + new URLSearchParams(options());
    const title = edition ? 'SoloQ ' + edition.name + (edition.status === 'closed' ? ' · Archivado' : '') : 'Histórico global';
    const lines = people.map(p => {
      const main = p.picks[0];
      const pick = main ? ' · ' + main.name + ' (' + main.games + ' PJ)' : '';
      return '**' + p.name + '** · ' + p.games + ' PJ · ' + pct(p.wr) + ' victorias · KDA ' + format(p.kda) + pick;
    });
    const text = discord ? ['🏆 **' + title + '**', ...lines, '<' + url.href + '>'].join('\n') : url.href;
    manual.hidden = true;
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = discord ? 'Resumen copiado' : 'Enlace copiado';
    } catch {
      manual.value = text;
      manual.hidden = false;
      manual.focus();
      manual.select();
      status.textContent = 'Copia el texto seleccionado';
    }
  }
  panel.append(action('Copiar enlace', () => copy(false)), action('Copiar para Discord', () => copy(true)), status, manual);
  return panel;
}
