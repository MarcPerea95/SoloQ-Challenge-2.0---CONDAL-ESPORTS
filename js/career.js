import { readHash, viewHash, profileURL } from './navigation.js';
// Cada muestra se calcula con el registro individual de esa edición y su propio reglamento.
import { editions, players, backupIcon } from './config.js';
import { roster } from './seasons.js';
import { phase, applyHistory } from './history.js';
import { box, el, selector, art, rankLabel } from './ui.js';
import { format, pct, signed, code } from './format.js';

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

export function median(values) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) return null;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function change(key, start, end) {
  if (![start, end].every(Number.isFinite)) return null;
  const delta = Math.round((end - start) * 100) / 100;
  return { delta, direction: Math.sign(key === 'deaths' ? -delta : delta) || 0 };
}

const valueLabel = (key, n) => (key === 'wr' ? pct(n) : format(n));
const deltaLabel = (key, d) =>
  !d ? 'N/D' : d.delta === 0 ? '=' : signed(d.delta) + (key === 'wr' ? ' pp' : '');
const tone = (d) => (d?.direction === 1 ? 'positive' : d?.direction === -1 ? 'negative' : '');
const options = Object.entries(measures).map(([key, [name]]) => [key, name]);

// Las posiciones vienen de cada torneo. Los valores estadísticos siguen la misma fuente que el Histórico.
export function samples(sets, aggregate) {
  return sets
    .filter((s) => phase(s.edition) !== 'Pendiente de inicio')
    .map((set) => {
      const people = roster([set]);
      if (aggregate)
        applyHistory(
          people,
          aggregate.filter((r) => r.edition === set.edition.id)
        );
      return { e: set.edition, people: people.filter((p) => p.games > 0) };
    });
}

function seasonCard({ e, p }) {
  const main = p.picks[0];
  const artBox = box('duelCard pathArt');
  if (main) {
    const img = art('splash', main.name, main.name);
    img.loading = 'lazy';
    artBox.append(img);
  }
  artBox.append(
    box(
      'duelCopy',
      el('small', phase(e)),
      el('strong', code(e)),
      el(
        'span',
        p.place === '—'
          ? 'Puesto pendiente'
          : '#' + Number(p.place) + (p.diff == null ? '' : ' · ' + signed(p.diff) + ' pts')
      )
    )
  );
  const link = el('a', 'Ver perfil de la edición ↗');
  link.href = profileURL(e.id, p.id, false).href;
  const body = box(
    'pathBody',
    el('b', rankLabel(p.rank)),
    el('span', p.w + ' V · ' + p.l + ' D · ' + pct(p.wr))
  );
  if (main) body.append(el('span', main.name + ' · ' + main.games + ' PJ · ' + pct(main.wr) + ' V'));
  body.append(el('small', 'Campeones distintos · ' + p.picks.length), link);
  return box('pathCard', artBox, body);
}

// El marcador de referencia excluye al jugador seleccionado. Nunca se promedian porcentajes.
function trend(rows, key) {
  const plot = box('pathChart');
  const points = rows.map(({ e, p, people }) => ({
    e,
    p,
    value: reading(p, key),
    ref: median(people.filter((q) => q.id !== p.id).map((q) => reading(q, key))),
  }));
  const max =
    key === 'wr' ? 100 : Math.max(1, ...points.flatMap((r) => [r.value, r.ref]).filter(Number.isFinite));
  for (const { e, p, value, ref } of points) {
    const track = box('pathTrack');
    if (Number.isFinite(value)) {
      const fill = el('i');
      fill.style.setProperty('--value', value / max);
      track.append(fill);
    }
    if (ref != null) {
      const mark = el('b');
      mark.style.left = (100 * ref) / max + '%';
      track.append(mark);
    }
    plot.append(
      box(
        'pathRow',
        el('b', code(e)),
        el('span', p.games + ' PJ'),
        track,
        el('strong', valueLabel(key, value)),
        el('span', 'Mediana · ' + valueLabel(key, ref))
      )
    );
  }
  return plot;
}

export function career(host, sets, aggregate) {
  const seasons = samples(sets, aggregate);
  const { params } = readHash(location.hash);
  const ids = [...new Set(editions.flatMap((e) => e.accounts.map((a) => a.playerId)))];
  const count = (id) => seasons.filter((s) => s.people.some((p) => p.id === id)).length;
  ids.sort((a, b) => count(b) - count(a) || players[a].localeCompare(players[b], 'es'));
  let id = ids.includes(params.get('jugador')) ? params.get('jugador') : ids[0];
  let metric = Object.hasOwn(measures, params.get('metrica')) ? params.get('metrica') : 'wr';
  let from = params.get('desde'),
    to = params.get('hasta');
  const person = selector(
    'Jugador de la trayectoria',
    ids.map((k) => [k, players[k]]),
    id,
    (k) => {
      id = k;
      from = to = null;
      paint();
    }
  );
  const result = box('pathResult');
  host.append(
    box('pathHeader', box('', el('small', 'Histórico global'), el('h2', 'Trayectoria')), person),
    result
  );
  function paint(focus) {
    const rows = seasons.map((s) => ({ ...s, p: s.people.find((p) => p.id === id) })).filter((s) => s.p);
    const notes = editions
      .filter((e) => e.accounts.some((a) => a.playerId === id) && !rows.some((r) => r.e.id === e.id))
      .map(
        (e) =>
          code(e) +
          ' · ' +
          (phase(e) === 'Pendiente de inicio'
            ? 'Pendiente de inicio'
            : sets.some((s) => s.edition.id === e.id && s.games.length)
              ? 'Sin partidas registradas'
              : 'Sin datos disponibles')
      );
    const last = rows.at(-1);
    let b = rows.findIndex((r) => r.e.id === to);
    if (b < 1) b = rows.length - 1;
    let a = rows.findIndex((r) => r.e.id === from);
    if (a < 0 || a >= b) a = 0;
    from = rows[a]?.e.id;
    to = rows[b]?.e.id;
    const url = new URLSearchParams({ jugador: id, metrica: metric });
    if (rows.length >= 2) {
      url.set('desde', from);
      url.set('hasta', to);
    }
    if (host.isConnected) history.replaceState(history.state, '', viewHash('trayectoria', url));
    result.replaceChildren();
    if (!last) {
      result.append(
        el('p', players[id] + ' todavía no tiene partidas disponibles para comparar.', 'hint'),
        el('p', notes.join(' · '))
      );
      return;
    }
    const header = box(
      'pathPlayer',
      art('profileicon', last.p.icon, players[id], backupIcon(id)),
      el('h3', players[id]),
      el(
        'span',
        rows.length +
          ' ' +
          (rows.length === 1 ? 'edición' : 'ediciones') +
          ' · ' +
          rows.reduce((n, r) => n + r.p.games, 0) +
          ' partidas'
      )
    );
    result.append(header);
    if (rows.length > 1) {
      const choices = rows.map((r) => [r.e.id, code(r.e) + ' · ' + r.p.games + ' PJ']);
      const controls = box(
        'pathControls',
        el('b', 'Comparar'),
        selector('Desde', choices.slice(0, -1), from, (k) => {
          from = k;
          if (rows.findIndex((r) => r.e.id === k) >= b) to = null;
          paint('Desde');
        }),
        el('span', '→'),
        selector('Hasta', choices.slice(a + 1), to, (k) => {
          to = k;
          paint('Hasta');
        })
      );
      const compare = box('pathMatrix');
      const differences = [];
      for (const [k, name] of options) {
        const first = reading(rows[a].p, k),
          end = reading(rows[b].p, k),
          d = change(k, first, end);
        if (d) differences.push(d.direction);
        const item = el('button', '', 'pathMetric');
        item.dataset.key = k;
        item.setAttribute('aria-pressed', String(metric === k));
        item.append(
          el('span', name),
          el('b', valueLabel(k, first)),
          el('b', valueLabel(k, end)),
          el('strong', deltaLabel(k, d), tone(d))
        );
        item.onclick = () => {
          metric = k;
          paint(k);
        };
        compare.append(item);
      }
      const wins = differences.filter((d) => d > 0).length,
        drops = differences.filter((d) => d < 0).length;
      const title = box(
        'pathOverview',
        controls,
        el(
          'strong',
          wins +
            ' mejoran · ' +
            drops +
            ' empeoran · ' +
            (differences.length - wins - drops) +
            ' sin cambio' +
            (differences.length < options.length
              ? ' · ' + (options.length - differences.length) + ' N/D'
              : '')
        )
      );
      result.append(
        title,
        el(
          'p',
          'Pulsa una métrica para ver su evolución. Menos muertes cuenta como mejora. El winrate cambia en puntos porcentuales (pp).',
          'hint'
        ),
        box(
          'pathLabels',
          ...['Métrica', code(rows[a].e), code(rows[b].e), 'Cambio'].map((s) => el('span', s))
        ),
        compare
      );
      if (Math.min(rows[a].p.games, rows[b].p.games) < 10)
        result.append(
          el('p', 'Muestra pequeña. Una de las ediciones tiene menos de 10 partidas.', 'hint')
        );
    } else
      result.append(
        el('p', 'Una participación con partidas. La comparación se activará en la siguiente.', 'hint')
      );
    const chart = box(
      'pathPanel',
      box(
        'pathControls',
        el('h3', 'Evolución por edición'),
        selector('Métrica de evolución', options, metric, (k) => {
          metric = k;
          paint('Métrica de evolución');
        })
      ),
      trend(rows, metric),
      el(
        'p',
        'La barra muestra el valor del jugador. La marca vertical indica la mediana de los demás participantes con datos.',
        'hint'
      )
    );
    // El contexto del grupo permite distinguir una subida propia de una subida general.
    const reference = (row) =>
      median(row.people.filter((p) => p.id !== id).map((p) => reading(p, metric)));
    const ref = reference(rows[b]);
    const gap = change(metric, ref, reading(rows[b].p, metric));
    if (gap) {
      const phrase =
        gap.delta === 0
          ? 'igual a la mediana'
          : format(Math.abs(gap.delta)) +
            (metric === 'wr' ? ' pp' : '') +
            (gap.delta > 0 ? ' por encima de la mediana' : ' por debajo de la mediana');
      chart.append(el('b', code(rows[b].e) + ' · ' + measures[metric][0] + ' · ' + phrase, tone(gap)));
    }
    result.append(
      chart,
      el('h3', 'Resultados por edición'),
      box('pathCards', ...rows.map(seasonCard)),
      el(
        'p',
        'Cada puesto y puntuación sigue las reglas de su edición. Los datos en curso son provisionales. N/D indica cobertura insuficiente.',
        'hint'
      )
    );
    if (notes.length) result.append(el('p', notes.join(' · '), 'hint'));
    if (focus)
      result
        .querySelector('[aria-label="' + focus + '"],[data-key="' + focus + '"]')
        ?.focus({ preventScroll: true });
  }
  paint();
}
