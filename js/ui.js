// Elementos visuales reutilizables para las dos páginas.
import { imageSources } from './images.js';
import { divisions } from './score.js';
import { format, signed } from './format.js';
export const $ = (q) => document.querySelector(q);

export function el(tag, text = '', className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}
// Las imágenes disponibles localmente tienen respaldo en Data Dragon y una salida de texto.
export function art(kind, id, caption, backup = null) {
  if (id == null || id === '') return el('span', caption.slice(0, 2), 'fallback');
  const img = new Image();
  const isSplash = kind === 'splash';
  img.decoding = 'async';
  if (!isSplash) {
    img.loading = 'lazy';
    img.width = img.height = 36;
  }
  img.alt = isSplash ? '' : caption;
  img.title = caption;
  const sources = imageSources(kind, id, backup);
  img.onerror = () => {
    if (sources.length) img.src = sources.shift();
    else if (isSplash) img.replaceWith(art('champion', id, caption));
    else img.replaceWith(el('span', caption.slice(0, 2), 'fallback'));
  };
  img.src = sources.shift();
  return img;
}
export function picks(p) {
  const group = el('div', '', 'icons');
  for (const champion of p.pool) group.append(art('champion', champion, champion));
  if (!p.pool.length) group.textContent = 'N/D';
  return group;
}
// El signo y el color expresan la ganancia o pérdida respecto a la base.
export function diffBadge(p) {
  const tone = p.diff == null ? 'missing' : p.diff > 0 ? 'gain' : p.diff < 0 ? 'loss' : 'even';
  const badge = el('b', signed(p.diff), 'eloDiff ' + tone);
  badge.title = p.diff == null ? 'Puntuación pendiente' : 'Puntuación · ' + signed(p.diff);
  return badge;
}
// El orden coincide con los niveles de Riot.
export const leagueNames = [
  'Hierro',
  'Bronce',
  'Plata',
  'Oro',
  'Platino',
  'Esmeralda',
  'Diamante',
  'Maestro',
  'Gran Maestro',
  'Aspirante',
];
export function rankCell(rank) {
  if (!rank || !leagueNames[rank.level]) return el('span', 'Sin rango confirmado', 'unranked');
  const group = el('span', '', 'league');
  group.dataset.tier = rank.level;
  if (rank.starting) group.title = 'Rango de salida del torneo';
  const division = rank.level < 7 ? ' ' + divisions[rank.div] : '';
  group.append(el('strong', leagueNames[rank.level] + division), el('span', ' · ' + rank.lp + ' LP'));
  return group;
}
export function rankLabel(rank) {
  if (!rank) return 'Sin rango confirmado';
  return rankCell(rank).textContent;
}
export function box(cls, ...children) {
  const node = el('div', '', cls);
  node.append(...children);
  return node;
}
export function action(label, fn, cls = 'action') {
  const button = el('button', label, cls);
  button.onclick = fn;
  return button;
}
export function selector(label, options, initial, change) {
  const select = el('select');
  select.setAttribute('aria-label', label);
  for (const [key, value] of options) select.add(new Option(value, key));
  select.value = String(initial);
  select.onchange = () => change(select.value);
  return select;
}
export function cards(pairs, cls = 'metrics') {
  return box(
    cls,
    ...pairs.map(([label, value]) => box('metric', el('small', label), el('b', format(value))))
  );
}
// Las tablas auxiliares se desplazan dentro de su contenedor en móviles.
export function grid(headers, rows) {
  if (!rows.length) return el('p', 'Sin datos para esta selección.', 'empty');
  const table = el('table'),
    h = table.createTHead().insertRow();
  for (const label of headers) h.append(el('th', label));
  const body = table.createTBody();
  for (const values of rows) {
    const row = body.insertRow();
    for (const val of values) row.insertCell().append(val ?? 'N/D');
  }
  return box('scroll', table);
}
export function champ(key) {
  return box('champ', art('champion', key, key), key);
}
