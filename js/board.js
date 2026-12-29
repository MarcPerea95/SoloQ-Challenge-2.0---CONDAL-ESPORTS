// Clasificación oficial y tablas de estadísticas ordenables.
import { $, el, box, action, selector, rankCell, diffBadge, picks } from './ui.js';
import { format, day, short } from './format.js';
import { motionEnabled, play } from './motion.js';
import { champions } from './catalog.js';
import { groups, metric } from './metrics.js';
let category = 'Resumen',
  mode = 'total';
// La categoría determina qué unidades se pueden seleccionar.
export function statFilters(change) {
  const choices = (obj) => Object.entries(obj);
  const unit = selector(
    'Mostrar',
    choices({ total: 'Totales', game: 'Por partida', minute: 'Por minuto' }),
    mode,
    (v) => {
      mode = v;
      change();
    }
  );
  const group = selector(
    'Categoría',
    Object.keys(groups).map((k) => [k, k]),
    category,
    (v) => {
      category = v;
      unit.hidden = v === 'Resumen';
      change();
    }
  );
  unit.hidden = category === 'Resumen';
  return box('filters', group, unit);
}
// La secuencia representa las últimas cinco participaciones válidas.
function recentForm(p) {
  if (!p.recent.length) return el('span', p.games ? 'Sin detalle' : 'Sin partidas', 'hint');
  const row = box('form');
  const last = p.gamesList.slice(-5);
  p.recent.forEach((value, i) => {
    const g = last[i],
      badge = el('b', value, value.toLowerCase());
    badge.title = [day(g), champions[g.champion], g.win ? 'Victoria' : 'Derrota']
      .filter(Boolean)
      .join(' · ');
    badge.setAttribute('aria-label', badge.title);
    row.append(badge);
  });
  return row;
}
// Cada categoría conserva su propia elección. Ordenamos solo las filas visibles,
// para que el podio y los puestos oficiales sigan usando la clasificación original.
const statOrders = new Map();

// Conservamos la posición visual previa al ordenar. Las filas ya están en el
// orden definitivo en el DOM mientras se desplazan a su nueva posición.
function reorderStats(rows) {
  const body = $('#board tbody');
  if (!motionEnabled() || !body.animate) {
    body.replaceChildren(...rows);
    return;
  }
  const old = rows.map((row) => row.getBoundingClientRect().top);
  for (const row of rows) for (const effect of row.getAnimations()) effect.cancel();
  body.replaceChildren(...rows);
  const shifts = rows.map((row, i) => old[i] - row.getBoundingClientRect().top);
  const narrow = innerWidth <= 760;
  rows.forEach((row, i) => {
    if (Math.abs(shifts[i]) < 1) return;
    if (narrow) {
      // La columna de nombres debe seguir fija incluso al ordenar con desplazamiento lateral.
      if (i < 4) play(row, [{ opacity: 0.4 }, { opacity: 1 }]);
      return;
    }
    const dy = Math.sign(shifts[i]) * Math.min(48, Math.abs(shifts[i]));
    play(row, [
      { transform: 'translateY(' + dy + 'px)', opacity: 0.35 },
      { transform: 'none', opacity: 1 },
    ]);
  });
}
const byName = new Intl.Collator('es', { sensitivity: 'base', numeric: true });
// El orden elegido se guarda por categoría sin modificar los puestos oficiales.
function sortableStats(header, rows) {
  const keys = ['place', 'name', ...Object.values(groups[category])];
  const buttons = [...header.cells].map((th, i) => {
    const label = th.textContent,
      button = action(
        label,
        () => {
          const prev = statOrders.get(category);
          const ascending = prev?.index === i ? !prev.ascending : i < 2;
          statOrders.set(category, { index: i, ascending });
          applyOrder(true);
        },
        'sortColumn'
      );
    th.scope = 'col';
    button.dataset.label = i === 0 ? 'Puesto oficial' : label;
    th.replaceChildren(button);
    return button;
  });
  function applyOrder(animate = false) {
    const { index, ascending } = statOrders.get(category) ?? { index: 0, ascending: true };
    buttons.forEach((button, i) => {
      const th = button.parentElement;
      if (i === index) th.setAttribute('aria-sort', ascending ? 'ascending' : 'descending');
      else th.removeAttribute('aria-sort');
      const next = i === index ? !ascending : i < 2;
      button.title =
        button.dataset.label + ' · Ordenar ' + (next ? 'de menor a mayor' : 'de mayor a menor');
      button.setAttribute('aria-label', button.title);
    });
    const key = keys[index];
    const value = (r) => {
      if (key === 'name') return r.p.name;
      if (key === 'place') return r.p.place === '—' ? null : Number(r.p.place);
      const v = r.values[index - 2];
      return v === 'Perfecto' ? Infinity : v;
    };
    const sorted = rows.slice().sort((a, b) => {
      const x = value(a),
        y = value(b);
      // N/D va al final en ambas direcciones. Los empates conservan el orden oficial.
      if (x == null || y == null) return Number(x == null) - Number(y == null);
      const result = key === 'name' ? byName.compare(x, y) : x === y ? 0 : x - y;
      return ascending ? result : -result;
    });
    for (const { row } of sorted) {
      for (const cell of row.cells) cell.classList.toggle('sortValue', cell.cellIndex === index);
    }
    const ordered = sorted.map((r) => r.row);
    if (animate) reorderStats(ordered);
    else $('#board tbody').replaceChildren(...ordered);
  }
  applyOrder();
}
// La misma tabla usa las columnas de cada edición y las del histórico.
export function draw({ analytics, globalPage, standings, useDiff, rankCaption, identity }) {
  $('#board').classList.toggle('cardBoard', !analytics);
  const labels = analytics
    ? ['#', 'Jugador', ...Object.keys(groups[category])]
    : ['#', 'Jugador', 'Rango', 'V / D', 'Winrate', 'Últimas 5', 'Campeones'];
  if (useDiff && !analytics) labels.splice(2, 1, 'Puntuación', rankCaption);
  if (globalPage) labels[2] = 'Mejor cierre';
  const header = el('tr');
  labels.forEach((label) => header.append(el('th', label)));
  $('#board thead').replaceChildren(header);
  $('#board tbody').replaceChildren();
  const rows = [];
  for (const p of standings) {
    const row = $('#board tbody').insertRow();
    row.style.setProperty('--order', Math.min(8, row.sectionRowIndex));
    const cell = (...items) => row.insertCell().append(...items);
    row.dataset.player = p.id;
    cell(p.place);
    cell(identity(p));
    if (analytics) {
      const values = Object.values(groups[category]).map((key) => metric(p, key, category, mode));
      for (const value of values) cell(format(value));
      rows.push({ p, row, values });
      continue;
    }
    if (useDiff) cell(diffBadge(p));
    cell(rankCell(p.rank), globalPage && p.rank ? el('div', short(p.rank.edition), 'hint') : '');
    const wins = el('b', p.w),
      losses = el('b', p.l);
    wins.style.color = 'var(--win)';
    losses.style.color = 'var(--loss)';
    cell(wins, ' / ', losses);
    const rate = el('div', '', 'pct'),
      bar = el('i');
    bar.style.setProperty('--p', p.percent === 'N/D' ? '0%' : p.percent);
    rate.append(bar, p.percent);
    cell(rate);
    cell(recentForm(p));
    cell(picks(p));
    // Mismas celdas en ambas vistas: no duplicamos ni el contenido ni los botones.
    const areas = [
      'place',
      'player',
      ...(useDiff ? ['score'] : []),
      'rank',
      'balance',
      'rate',
      'recent',
      'pool',
    ];
    [...row.cells].forEach((td, i) => {
      td.dataset.area = areas[i];
      td.dataset.label = labels[i];
    });
  }
  if (analytics) sortableStats(header, rows);
}
