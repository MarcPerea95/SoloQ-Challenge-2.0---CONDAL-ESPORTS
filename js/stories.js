// Cada edición conserva su identidad al navegar por las distintas pestañas.
import { el, box, art, rankLabel } from './ui.js';
import { format, pct, signed } from './format.js';
import { championsOf } from './highlights.js';
import { phase } from './history.js';

const themes = {
  c1: ['Origins', 'I'],
  c2: ['Ascension', 'II'],
  c3: ['Rebirth', 'III'],
  global: ['Legacy', '✦'],
};

export function brand(edition) {
  const key = edition?.id ?? 'global';
  document.body.dataset.season = key;
  const [name, mark] = themes[key] ?? ['SoloQ', edition?.numeral ?? key];
  const badge = box('seasonMark', el('b', mark), el('span', name));
  if (edition?.status === 'closed') badge.append(el('small', 'Archivado'));
  const heading = document.querySelector('h1');
  if (edition) heading.before(badge);
  else heading.after(badge);
}

// Clasificar con el valor original. Redondear únicamente al dibujar la cifra.
export function leaders(players, measure, minimum = 10) {
  const rows = players.filter(p => p.games >= minimum)
    .map(p => ({ p, value: measure(p) }))
    .filter(row => Number.isFinite(row.value))
    .sort((a, b) => b.value - a.value);
  rows.forEach((row, i) => {
    row.place = i && row.value === rows[i - 1].value ? rows[i - 1].place : i + 1;
  });
  return rows;
}

// No mezclar divisores de Sheets y partidas locales cuando hay distinta cobertura.
function share(p, predicate) {
  if (!p.games || p.games !== p.gamesList.length) return null;
  return 100 * p.gamesList.filter(predicate).length / p.games;
}
function poolShare(p) {
  if (!p.games || p.picks.reduce((n, c) => n + c.games, 0) !== p.games) return null;
  return p.picks[0].games / p.games;
}
export const stories = [
  ['El especialista', 'Partidas con el campeón más jugado', p => {
    const ratio = poolShare(p);
    return ratio == null ? null : ratio * 100;
  }, pct],
  ['El camaleón', 'Campeones con al menos tres partidas', p =>
    poolShare(p) == null ? null : p.picks.filter(c => c.games >= 3).length, format],
  ['Carry silencioso', 'Asistencias por partida', p =>
    p.coverage.assists === p.games ? p.assists / p.games : null, format],
  ['A contrarreloj', 'Victorias antes del minuto 20 sobre todas las partidas', p =>
    share(p, g => g.win && g.seconds < 1200), pct],
  ['Ni un rasguño', 'Partidas con cero muertes', p =>
    p.gamesList.every(g => g.deaths != null) ? share(p, g => g.deaths === 0) : null, pct],
  ['Hasta el final', 'Victorias desde el minuto 35 sobre todas las partidas', p =>
    share(p, g => g.win && g.seconds >= 2100), pct],
];

function heading(content, eyebrow, title, caption) {
  content.append(box('storyHeading', el('small', eyebrow), el('h2', title), el('p', caption)));
}

function splash(p, label, title, detail) {
  const card = box('duelCard storyArt');
  if (p.pool[0]) {
    const img = art('splash', p.pool[0], p.pool[0]);
    img.loading = 'lazy';
    card.append(img);
  }
  card.append(box('duelCopy', el('small', label), el('strong', title), el('span', detail)));
  return card;
}

export function editionHall({ current, sets, standings, identity, content }) {
  const closed = current.status === 'closed';
  const confirmed = closed && !sets[0]?.rankError && championsOf(standings, true).length > 0;
  const pending = phase(current) === 'Pendiente de inicio';
  heading(content, 'SoloQ ' + current.name, 'Salón de la Fama',
    confirmed ? 'Podio oficial · Clasificación final' : pending ? 'El podio se abrirá al comenzar el torneo.' :
      closed ? 'Clasificación final pendiente de verificación.' : 'Podio provisional · Los puestos se confirman al cierre oficial.');
  if (pending) {
    const slots = box('seasonPodium');
    for (const [i, label] of ['Oro', 'Plata', 'Bronce'].entries()) {
      const slot = box('seasonMedal vacant', el('small', 'Puesto 0' + (i + 1)), el('strong', label), el('span', 'Por decidir'));
      slot.dataset.place = i + 1;
      slots.append(slot);
    }
    content.append(slots);
    return;
  }
  if (closed && !confirmed) return;
  const podium = box('seasonPodium');
  for (const p of standings.filter(p => Number(p.place) <= 3 && p.games)) {
    const main = p.picks[0];
    const pos = Number(p.place);
    const label = pos === 1 ? (confirmed ? 'Campeón' : 'Líder') : pos === 2 ? 'Plata' : 'Bronce';
    const result = (p.diff == null ? '' : signed(p.diff) + ' pts · ') + rankLabel(p.rank);
    const card = box('seasonMedal', splash(p, p.place + '  /  ' + label, p.name, result));
    card.dataset.place = pos;
    const foot = box('medalFoot', identity(p), el('span', p.w + ' V · ' + p.l + ' D · ' + pct(p.wr)));
    if (main) {
      const picks = p.picks.filter(c => c.games === main.games);
      foot.append(el('span', picks.map(c => c.name + ' · ' + c.games + ' PJ · ' + pct(c.wr) + ' V').join(' / ')));
    }
    card.append(foot);
    podium.append(card);
  }
  if (podium.childElementCount) content.append(podium);
  else content.append(el('p', 'Esperando partidas y posiciones confirmadas.', 'hint'));
  const grid = box('storyGrid');
  const distinctions = [
    ['La firma', 'Victorias con un mismo campeón', p => Math.max(...p.picks.map(c => c.wins)), format],
    ['Regularidad', 'Partidas con tres muertes o menos', p =>
      p.gamesList.every(g => g.deaths != null) ? share(p, g => g.deaths <= 3) : null, pct],
  ];
  for (const rule of distinctions) grid.append(recognition(standings, identity, rule, true));
  content.append(el('h2', 'Huellas de la edición'), el('p', 'Desde 10 partidas por jugador · Sin efecto en la clasificación.', 'hint'), grid);
}

function recognition(players, identity, [title, description, measure, print], honor = false) {
  const rows = leaders(players, measure);
  const card = box('storyTile', el('h3', title), el('p', description));
  const top = rows[0];
  if (!top || top.value === 0) {
    card.append(el('span', top ? 'Nadie ha registrado esta marca.' : 'Sin datos suficientes', 'hint'));
    return card;
  }
  card.append(el('strong', print(top.value)));
  for (const { p, value } of rows.filter(r => r.place === 1)) {
    const line = box('storyWinner', identity(p));
    if (title === 'La firma' || title === 'El especialista') {
      const best = p.picks.filter(c => title === 'La firma' ? c.wins === value : c.games === p.picks[0].games);
      for (const c of best) line.append(box('storyPick', art('champion', c.name, c.name), el('span', c.name)));
    }
    card.append(line);
  }
  if (honor) return card;
  const details = el('details');
  const list = el('ol');
  for (const { p, value, place } of rows) {
    const item = el('li');
    item.append(el('span', String(place)), identity(p), el('b', print(value)));
    list.append(item);
  }
  details.append(el('summary', 'Clasificación · ' + rows.length), list);
  card.append(details);
  return card;
}

export function curiosities({ standings, content, current, globalPage, identity }) {
  const pending = !globalPage && phase(current) === 'Pendiente de inicio';
  heading(content, globalPage ? 'Histórico global' : 'SoloQ ' + current.name, 'Curiosidades',
    pending ? 'Estas marcas se activarán al comenzar la competición.' :
      'Desde 10 partidas por jugador. Se excluyen remakes y registros sin datos suficientes para cada cálculo. Los empates comparten puesto.');
  const grid = box('storyGrid');
  for (const rule of stories) {
    if (pending) grid.append(box('storyTile', el('h3', rule[0]), el('p', rule[1]), el('small', 'Desde 10 partidas')));
    else grid.append(recognition(standings, identity, rule));
  }
  content.append(grid);
}
