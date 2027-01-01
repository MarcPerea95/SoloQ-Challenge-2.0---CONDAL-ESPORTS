// Cada lado se ordena de forma independiente, tanto en filas como en columnas.
import { players, refreshMs } from './config.js';
import { champions } from './catalog.js';
import { csv, matrix } from './io.js';
import { normalizedName, signed, format } from './format.js';
import { action, art, box, champ, el, grid, selector } from './ui.js';

export function readMatchups(text, edition) {
  const [header, totals, ...rows] = matrix(text);
  const names = new Map(edition.accounts.map(({ playerId }) =>
    [normalizedName(players[playerId]), playerId]));
  const starts = header.flatMap((h, i) => h === '#' ? [i] : []);
  if (starts.length !== 2) throw Error('Se esperaban dos clasificaciones');

  function block(start, end) {
    const labels = header.slice(start, end).map(normalizedName);
    const code = labels.indexOf('códigos');
    const total = labels.indexOf('total');
    if (code < 0 || total < 0) throw Error('Faltan códigos o totales');
    const columns = new Map();
    for (let i = code + 1; i < total; i++) {
      if (!labels[i] || labels[i] === 'campeones') continue;
      const id = names.get(labels[i]);
      if (!id || columns.has(id)) throw Error('Jugador ambiguo');
      columns.set(id, start + i);
    }
    if (!columns.size) throw Error('Faltan participantes');
    const result = new Map();
    const counts = new Map([...columns.keys()].map(id => [id, 0]));
    for (const row of rows) {
      const key = row[start + code];
      if (!key && !row[start] && !Number(row[start + total])) continue;
      if (!/^\d+$/.test(key) || result.has(key)) throw Error('Código ausente o repetido');
      const values = new Map();
      for (const [id, col] of columns) {
        if (!/^\d+$/.test(row[col])) throw Error('Recuento incompleto');
        values.set(id, Number(row[col]));
        counts.set(id, counts.get(id) + values.get(id));
      }
      const sum = [...values.values()].reduce((a,b) => a+b, 0);
      if (sum !== Number(row[start + total])) throw Error('Total de campeón incoherente');
      values.set('', sum);
      result.set(key, values);
    }
    // Evita presentar como global un Top parcial o una publicación a medio actualizar.
    for (const [id, col] of columns) {
      if (counts.get(id) !== Number(totals[col].replaceAll('.', ''))) throw Error('Total incompleto');
    }
    return { result, columns };
  }

  const kills = block(starts[0], starts[1]);
  const deaths = block(starts[1], header.length);
  const ids = [...kills.columns.keys()];
  if (ids.length !== deaths.columns.size || ids.some(id => !deaths.columns.has(id)) ||
      kills.result.size !== deaths.result.size ||
      [...kills.result.keys()].some(key => !deaths.result.has(key))) throw Error('Cobertura desigual');
  return {
    ids,
    forPlayer(id = '') {
      if (id && !kills.columns.has(id)) return [];
      return [...kills.result].map(([key, values]) => {
        const k = values.get(id), d = deaths.result.get(key).get(id);
        return { name: champions[key] ?? 'ID ' + key, kills: k, deaths: d, balance: k - d };
      }).filter(row => row.kills || row.deaths);
    }
  };
}

// Las fichas y la vista general comparten una lectura. Un fallo permite reintentar.
const cache = new Map();
function load(edition) {
  const last = cache.get(edition);
  if (last && (edition.status === 'closed' || Date.now() - last.at < refreshMs)) return last.request;
  const request = csv(edition.matchups, text => readMatchups(text, edition)).catch(error => {
    cache.delete(edition);
    throw error;
  });
  cache.set(edition, { at: Date.now(), request });
  return request;
}

function leader(rows, key, label, compact = false) {
  const best = Math.max(0, ...rows.map(row => row[key]));
  const names = rows.filter(row => row[key] === best).map(row => row.name);
  const card = box('duelCard ' + key);
  if (best) card.append(art('splash', names[0], names[0]));
  card.append(box('duelCopy', el('small', label), el('strong', best ? (compact ? names[0] : names.join(' · ')) : 'Sin datos'),
    el('span', best ? format(best) + (best === 1 ? ' vez' : ' veces') : '—')));
  if (compact && names.length > 1) {
    const tie = el('span', '+' + (names.length - 1) + ' en empate', 'tieNote');
    tie.title = names.join(' · ');
    card.querySelector('.duelCopy').append(tie);
  }
  return card;
}

export function championPanel(edition, original, playerId = '') {
  if (!edition?.matchups) return original;
  const panel = box('duelPanel');
  const normal = action('Más jugados', () => switchView(false), 'tab');
  const rivals = action(playerId ? 'Némesis y presas' : 'Enfrentamientos', () => switchView(true), 'tab');
  const root = box('duelRoot', box('duelNav', normal, rivals), original, panel);
  let player = playerId, sort = 'deaths';

  async function switchView(show) {
    original.hidden = show;
    panel.hidden = !show;
    normal.setAttribute('aria-pressed', String(!show));
    rivals.setAttribute('aria-pressed', String(show));
    if (!show) return;
    if (Date.now() < Date.parse(edition.start)) {
      panel.textContent = 'Pendiente de inicio · Los enfrentamientos se mostrarán al comenzar el torneo.';
      return;
    }
    panel.textContent = 'Consultando enfrentamientos…';
    try {
      const data = await load(edition);
      const output = box('duelOutput');
      const controls = box('filters');
      if (!playerId) controls.append(selector('Jugador', [['', 'Todos los jugadores'],
        ...data.ids.map(id => [id, players[id]])], player, id => { player = id; draw(); }));
      controls.append(selector('Orden de enfrentamientos', [
        ['deaths', 'Más letales'], ['kills', 'Más asesinados'],
        ['balance', 'Mejor balance'], ['worst', 'Peor balance']
      ], sort, key => { sort = key; draw(); }));
      panel.replaceChildren(controls, output);
      function draw() {
        const rows = data.forPlayer(player);
        if (!rows.length) {
          output.textContent = 'Sin enfrentamientos registrados para esta selección.';
          return;
        }
        const value = r => sort === 'worst' ? -r.balance : r[sort];
        rows.sort((a,b) => value(b) - value(a) || a.name.localeCompare(b.name, 'es'));
        output.replaceChildren(box('duelPair',
          leader(rows, 'deaths', player ? 'Némesis' : 'Más letal'),
          leader(rows, 'kills', player ? 'Presa favorita' : 'Más asesinado')),
          el('p', 'A = asesinatos contra ese campeón · M = muertes a sus manos. Solo se incluyen eventos con campeón identificado.', 'hint'),
          grid(['#', 'Campeón', 'A', 'M', 'Balance'], rows.map(r => [
            1 + rows.findIndex(other => value(other) === value(r)), champ(r.name), r.kills, r.deaths,
            el('b', signed(r.balance), r.balance > 0 ? 'positive' : r.balance < 0 ? 'negative' : '')
          ])));
      }
      draw();
    } catch {
      panel.replaceChildren(el('p', 'Enfrentamientos no disponibles. Revisa la publicación y los códigos de campeón.', 'hint'),
        action('Reintentar', () => switchView(true)));
    }
  }
  switchView(false);
  return root;
}

// Solo se muestra una imagen por categoría. El detalle conserva todos los empates.
export function quickRivals(edition, player) {
  if (!edition?.matchups || !player.games || Date.now() < Date.parse(edition.start)) return null;
  const pair = box('quickRivals');
  pair.setAttribute('aria-label', 'Enfrentamientos destacados');
  load(edition).then(data => {
    const rows = data.forPlayer(player.id);
    if (!rows.length) return pair.remove();
    pair.append(leader(rows, 'deaths', 'Némesis', true),
      leader(rows, 'kills', 'Presa favorita', true));
  }).catch(() => pair.remove());
  return pair;
}
