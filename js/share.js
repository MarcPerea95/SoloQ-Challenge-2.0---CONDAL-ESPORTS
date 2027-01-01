import { viewURL } from './navigation.js';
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
    const route = people.length === 2 ? 'comparar' : edition ? 'clasificacion' : 'resumen';
    const url = viewURL(edition?.id, route, options());
    const title = edition
      ? 'SoloQ ' + edition.name + (edition.status === 'closed' ? ' · Archivado' : '')
      : 'Histórico global';
    const lines = people.map((p) => {
      const main = p.picks[0];
      const pick = main ? ' · ' + main.name + ' (' + main.games + ' PJ)' : '';
      return (
        '**' +
        p.name +
        '** · ' +
        p.games +
        ' PJ · ' +
        pct(p.wr) +
        ' victorias · KDA ' +
        format(p.kda) +
        pick
      );
    });
    const text = discord
      ? ['🏆 **' + title + '**', ...lines, '<' + url.href + '>'].join('\n')
      : url.href;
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
  const download = action(
    people.length === 2 ? 'Descargar VS · PNG' : 'Descargar ficha · PNG',
    async () => {
      download.disabled = true;
      status.textContent = 'Preparando imagen…';
      try {
        const { makeCard } = await import('./broadcast.js?v=3.8.0');
        const blob = await makeCard(people, edition);
        if (!panel.isConnected) return;
        const link = el('a');
        link.href = URL.createObjectURL(blob);
        link.download =
          ['condal', edition?.id ?? 'global', ...people.map((p) => p.id)].join('-') + '.png';
        panel.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(link.href), 60000);
        status.textContent = 'PNG preparado · 1200 × 630';
      } catch {
        status.textContent = 'No se pudo crear el PNG. Puedes copiar el resumen para Discord.';
      } finally {
        download.disabled = false;
      }
    }
  );
  panel.append(
    download,
    action('Copiar enlace', () => copy(false)),
    action('Copiar para Discord', () => copy(true)),
    status,
    manual
  );
  return panel;
}
