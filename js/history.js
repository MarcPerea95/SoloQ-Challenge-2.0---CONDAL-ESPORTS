// Agregados del histórico. Cada fila resume una persona, un campeón y una edición.
import { sheetNumber, normalizedName } from './format.js';
import { parse } from './io.js';
import { players } from './config.js';

// El final del plazo deja la edición en revisión hasta confirmar el cierre.
export function phase(e, now = Date.now()) {
  if (e.status === 'closed') return 'Finalizado';
  if (now < Date.parse(e.start)) return 'Pendiente de inicio';
  return now < Date.parse(e.endExclusive) ? 'En curso' : 'Pendiente de cierre';
}

const columns = {
  games: 'Total Games',
  wins: 'Wins',
  losses: 'Losses',
  kills: 'Kills',
  deaths: 'Deaths',
  assists: 'Assists',
  cs: 'CS',
  damage: 'Dmg',
  gold: 'Gold',
  minutes: 'Time',
  doubles: 'DoubleKills',
  triples: 'TripleKills',
  quadras: 'QuadraKills',
  pentas: 'PentaKills',
  towers: 'Turrets',
  inhibitors: 'Inhibitors',
  dragons: 'Drake',
  barons: 'Nashors',
  wards: 'Wards placed',
  cleared: 'Wards destroyed',
  vision: 'Vision score',
};
const keys = Object.keys(columns);

const ids = new Map(
  Object.entries(players).flatMap(([id, name]) => [
    [normalizedName(name), id],
    [id, id],
  ])
);
// Una fila resume un campeón de una persona en una edición. Nunca es una partida.
export function readHistory(text, editions, now = Date.now()) {
  const enabled = editions.filter((e) => phase(e, now) !== 'Pendiente de inicio');
  // La publicación contiene columnas separadoras sin título. El lector general
  // sigue exigiendo encabezados únicos en los CSV de partidas individuales.
  const clean = text.replace(/^\uFEFF/, '').replace(/^[^\r\n]+/, (header) =>
    header
      .split(',')
      .map((h, i) => h.trim() || '__gap' + i)
      .join(',')
  );
  const unique = new Map();
  for (const raw of parse(clean)) {
    const pair = raw['Champ - Player'],
      tag = raw.SOLOQChallenge;
    if (!pair || pair === '#N/A') continue;
    const edition = 'c' + (tag?.match(/^S(?:Q)?C\s*(\d+)$/i)?.[1] || '');
    if (!editions.some((e) => e.id === edition)) throw Error('Edición sin identificar');
    if (!enabled.some((e) => e.id === edition)) continue;
    const split = pair.lastIndexOf('-');
    const player = ids.get(normalizedName(pair.slice(split + 1))),
      name = pair.slice(0, split).trim();
    if (split < 1 || !player) throw Error('Jugador sin correspondencia');
    const row = { edition, player, name };
    for (const key of keys) row[key] = sheetNumber(raw[columns[key]]);
    if (
      ![row.games, row.wins, row.losses].every(Number.isInteger) ||
      row.games !== row.wins + row.losses
    )
      throw Error('Balance incompleto');
    if (!row.games) continue;
    if (!row.minutes) row.minutes = null;
    const key = [edition, player, normalizedName(name)].join('|');
    if (unique.has(key) && JSON.stringify(unique.get(key)) !== JSON.stringify(row))
      throw Error('Agregados duplicados');
    unique.set(key, row);
  }
  // La edición ya forma parte de la clave. Tras el inicio, dos resultados
  // idénticos de ediciones diferentes son participaciones independientes.
  const rows = [...unique.values()];
  for (const e of enabled.filter((e) => e.status === 'closed')) {
    if (!rows.some((r) => r.edition === e.id)) throw Error('Falta una edición cerrada');
  }
  if (!rows.length) throw Error('Sin filas históricas');
  return rows;
}

// Se recalculan las tasas a partir de sus numeradores y denominadores.
export function totals(rows) {
  const sum = (k) => rows.reduce((n, r) => n + r[k], 0);
  const fields = Object.fromEntries(
    keys.map((k) => [k, rows.length && rows.every((r) => r[k] != null) ? sum(k) : null])
  );
  const { games, wins, losses, minutes, kills, deaths, assists, vision } = fields;
  const rate = (n) => (minutes && n != null ? n / minutes : null);
  const kda = [kills, deaths, assists].includes(null)
    ? null
    : deaths
      ? (kills + assists) / deaths
      : 'Perfecto';
  const coverage = Object.fromEntries(
    ['kills', 'deaths', 'assists', 'damage', 'cs', 'vision', 'kda'].map((k) => [
      k,
      rows.reduce(
        (n, r) =>
          n +
          ((k === 'kda' ? [r.kills, r.deaths, r.assists].every(Number.isFinite) : r[k] != null)
            ? r.games
            : 0),
        0
      ),
    ])
  );
  return {
    ...fields,
    coverage,
    kda,
    w: wins,
    l: losses,
    wr: games ? (wins * 100) / games : null,
    csm: rate(fields.cs),
    dpm: rate(fields.damage),
    avgVision: games && vision != null ? vision / games : null,
  };
}
export function historyPicks(rows) {
  return Object.entries(Object.groupBy(rows, (r) => r.name))
    .map(([name, group]) => ({ name, ...totals(group) }))
    .sort((a, b) => b.games - a.games || b.wins - a.wins);
}
// Se actualizan los totales sin destruir la lista individual que usan los gráficos.
export function applyHistory(list, rows) {
  for (const p of list) {
    const group = rows.filter((r) => r.player === p.id);
    // Si Sheets aún no recoge a un inscrito, no mezclar su DATA con el acumulado.
    if (!group.length) {
      const summary = { ...totals([]), games: 0, w: 0, l: 0, wins: 0, losses: 0 };
      Object.assign(p, summary, { summary, picks: [], pool: [], percent: 'N/D' });
      continue;
    }
    const picks = historyPicks(group),
      summary = totals(group);
    // Se mantienen las partidas reales para rachas, cronología y forma reciente.
    Object.assign(p, summary, {
      summary,
      picks,
      pool: picks.slice(0, 3).map((c) => c.name),
      percent: Math.round(summary.wr) + '%',
    });
  }
  return list;
}
