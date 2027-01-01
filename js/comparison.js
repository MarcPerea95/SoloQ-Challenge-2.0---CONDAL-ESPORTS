// Una instancia por página. Las selecciones sobreviven a los refrescos de datos.
import { el, box, selector } from './ui.js';
import { shareTools } from './share.js?v=3.8.0';
import { format, short, signed } from './format.js';
import { groups, metric } from './metrics.js';

const unitsAvailable = [
  ['game', 'Por partida'],
  ['minute', 'Por minuto'],
  ['total', 'Totales'],
];

export function comparisonState() {
  const state = { group: 'Resumen', unit: 'game' };
  return {
    select(left, right, params) {
      state.left = left;
      state.right = right;
      if (!params) return;
      const group = params.get('grupo'),
        unit = params.get('unidad');
      state.group = Object.hasOwn(groups, group) ? group : 'Resumen';
      state.unit = unitsAvailable.some(([key]) => key === unit) ? unit : 'game';
    },
    show(context) {
      paintComparison(state, context);
    },
  };
}

function paintComparison(state, { standings, content, edition, useDiff, identity, render }) {
  if (standings.length < 2) return content.append(el('p', 'Se necesitan dos participantes.'));
  const a = standings.find((p) => p.id === state.left) ?? standings[0];
  const b = standings.find((p) => p.id === state.right && p !== a) ?? standings.find((p) => p !== a);
  const choose = (p, other, isLeft) =>
    selector(
      isLeft ? 'Primer jugador' : 'Segundo jugador',
      standings.filter((q) => q !== other).map((q) => [q.id, q.name]),
      p.id,
      (id) => {
        state.left = isLeft ? id : a.id;
        state.right = isLeft ? b.id : id;
        render();
      }
    );
  const matrix = box(
    'versus',
    box('duelHead', choose(a, b, true), el('b', 'VS'), choose(b, a, false)),
    box('duelHead', identity(a), '', identity(b))
  );
  const players = [a, b];
  const result = box('comparisonResult');
  const units = selector('Unidad de comparación', unitsAvailable, state.unit, (value) => {
    state.unit = value;
    paint();
  });
  const categories = selector(
    'Categoría de comparación',
    Object.keys(groups).map((name) => [name, name]),
    state.group,
    (value) => {
      state.group = value;
      paint();
    }
  );
  matrix.append(
    shareTools(players, edition, () => ({
      a: a.id,
      b: b.id,
      grupo: state.group,
      unidad: state.unit,
    }))
  );
  matrix.append(box('comparisonControls', categories, units), result);

  function row(title, values, showBars = true) {
    const line = box(
      'duelRow',
      box('duelHead', el('b', format(values[0])), el('span', title), el('b', format(values[1])))
    );
    // No equiparar valores ausentes con cero ni dibujar barras negativas para los LP.
    if (showBars && values.every(Number.isFinite)) {
      const max = Math.max(...values) || 1;
      line.append(
        box(
          'bars',
          ...values.map((value) => {
            const bar = el('i');
            bar.style.width = (value / max) * 100 + '%';
            return box('track', bar);
          })
        )
      );
    }
    result.append(line);
  }

  function paint() {
    result.replaceChildren();
    units.hidden = state.group === 'Resumen';
    if (units.hidden) {
      if (useDiff)
        row(
          'Puntuación',
          players.map((p) => signed(p.diff)),
          false
        );
      for (const [key, label] of [
        ['games', 'Partidas'],
        ['w', 'Victorias'],
        ['l', 'Derrotas'],
        ['wr', 'Winrate (%)'],
        ['kda', 'KDA'],
        ['dpm', 'Daño/min'],
        ['csm', 'CS/min'],
        ['avgVision', 'Visión/partida'],
        ['kills', 'Asesinatos'],
        ['deaths', 'Muertes'],
        ['assists', 'Asistencias'],
      ])
        row(
          label,
          players.map((p) => p[key])
        );
      row(
        'Oro/min',
        players.map((p) => metric(p, 'gold', 'Economía', 'minute'))
      );
      row(
        'Campeones distintos',
        players.map((p) => (p.games ? p.picks.length : null))
      );
      row(
        'Uso del principal (%)',
        players.map((p) => (p.games && p.picks.length ? (100 * p.picks[0].games) / p.games : null))
      );
      // El motor descarta las secuencias cuya cronología no es fiable.
      row(
        'Partidas < 20 min (%)',
        players.map((p) =>
          p.games && p.games === p.gamesList.length
            ? (100 * p.gamesList.filter((g) => g.seconds < 1200).length) / p.games
            : null
        )
      );
      row(
        'Racha de victorias',
        players.map((p) => {
          if (!p.hasStreakData || p.games !== p.gamesList.length) return null;
          return p.records.length
            ? p.records[0].best + ' · ' + p.records.map((r) => short(r.edition)).join(' / ')
            : 0;
        }),
        false
      );
      row(
        'Más jugado',
        players.map((p) => p.pool[0] ?? null),
        false
      );
      return;
    }
    for (const [label, key] of Object.entries(groups[state.group])) {
      row(
        label,
        players.map((p) => metric(p, key, state.group, state.unit))
      );
    }
    result.append(el('p', 'Las barras muestran cantidades. N/D indica cobertura insuficiente.', 'hint'));
  }
  paint();
  content.append(matrix);
}
