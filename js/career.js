// Cada muestra se calcula con el registro individual de esa edición y su propio reglamento.
import { editions, players } from './config.js';
import { dataset, roster } from './seasons.js';
import { phase } from './history.js';
import { box, el, selector, art, rankLabel } from './ui.js';
import { format, pct, signed, code } from './format.js';

const archive = new Map();
const measures = {
  wr: ['Winrate', null],
  kda: ['KDA', 'kda'],
  dpm: ['Daño por minuto', 'damage'],
  csm: ['CS por minuto', 'cs'],
  avgVision: ['Visión por partida', 'vision'],
  kills: ['Asesinatos por partida', 'kills'],
  deaths: ['Muertes por partida', 'deaths'],
  assists: ['Asistencias por partida', 'assists'],
};

export function reading(p, key) {
  const field = measures[key][1];
  if (!p.games || (field && p.coverage[field] !== p.games)) return null;
  return ['kills', 'deaths', 'assists'].includes(key) ? p[key] / p.games : p[key];
}

// La caché solo guarda archivos cerrados. No consultar el SC3 antes de que empiece.
async function loadEdition(edition, sets) {
  const existing = sets.find(s => s.edition.id === edition.id);
  if (existing?.games.length) return existing;
  if (edition.status !== 'closed') return dataset(edition);
  if (!archive.has(edition.id)) {
    archive.set(edition.id, dataset(edition).catch(error => {
      archive.delete(edition.id);
      throw error;
    }));
  }
  return archive.get(edition.id);
}

export async function career(panel, id, sets) {
  const entries = editions.filter(e => e.accounts.some(a => a.playerId === id));
  const results = await Promise.allSettled(entries.map(async e => {
    if (phase(e) === 'Pendiente de inicio') return null;
    const set = await loadEdition(e, sets);
    return roster([set]).find(p => p.id === id);
  }));
  if (!panel.isConnected) return;
  const rows = [], notes = [];
  results.forEach((result, i) => {
    const e = entries[i], p = result.value;
    if (p?.games) rows.push({ e, p });
    else notes.push(code(e) + ' · ' + (result.status === 'rejected' ? 'Datos no disponibles' :
      phase(e) === 'Pendiente de inicio' ? 'Pendiente de inicio' : 'Sin partidas registradas'));
  });
  const title = el('h3', 'Trayectoria de ' + players[id]);
  panel.replaceChildren(title);
  if (rows.length) {
    const graph = box('careerPlot');
    const select = selector('Métrica de trayectoria', Object.entries(measures).map(([key, [label]]) =>
      [key, label]), 'wr', paint);
    panel.append(select, graph);
    function paint(key) {
      graph.replaceChildren();
      const values = rows.map(({ p }) => reading(p, key));
      const ceiling = key === 'wr' ? 100 : Math.max(1, ...values.filter(Number.isFinite));
      rows.forEach(({ e, p }, i) => {
        const value = values[i], prev = values[i - 1];
        const diff = Number.isFinite(value) && Number.isFinite(prev) ? value - prev : null;
        const change = diff == null ? '—' : signed(diff) + (key === 'wr' ? ' pp' : '');
        const tone = diff && (key === 'deaths' ? -diff : diff);
        const bar = el('i');
        bar.style.setProperty('--ratio', Number.isFinite(value) ? value / ceiling : 0);
        graph.append(box('careerRow', el('b', code(e)), box('careerTrack', bar),
          el('b', key === 'wr' ? pct(value) : format(value)),
          el('span', change, tone > 0 ? 'positive' : tone < 0 ? 'negative' : ''),
          el('small', p.games + ' PJ')));
      });
    }
    paint('wr');
    panel.append(el('p', rows.length < 2 ? 'La evolución se mostrará tras la segunda participación.' :
      'Cambio frente a la participación anterior. El winrate se compara en puntos porcentuales (pp). Las ediciones en curso son provisionales.', 'hint'));
    const cards = box('careerCards');
    for (const { e, p } of rows) {
      const link = el('a', 'SoloQ ' + e.name + ' ↗');
      link.href = 'index.html?sc=' + encodeURIComponent(e.id) + '#perfiles?' + new URLSearchParams({ jugador:id });
      const main = p.picks[0];
      const result = (p.place === '—' ? 'Puesto pendiente' : '#' + Number(p.place)) +
        (p.diff == null ? '' : ' · ' + signed(p.diff) + ' pts');
      const card = box('careerCard', link, el('small', phase(e)), el('strong', result),
        el('span', rankLabel(p.rank)), el('span', p.w + ' V · ' + p.l + ' D · ' + pct(p.wr)));
      if (main) card.append(box('storyPick', art('champion', main.name, main.name), el('b', main.name + ' · ' + main.games + ' PJ')));
      cards.append(card);
    }
    panel.append(cards, el('p', 'Los puestos y puntos corresponden a las reglas de cada torneo. El gráfico usa partidas individuales válidas.', 'hint'));
  } else panel.append(el('p', 'Todavía no hay partidas disponibles para comparar.', 'hint'));
  for (const note of notes) panel.append(el('p', note, 'hint'));
}
