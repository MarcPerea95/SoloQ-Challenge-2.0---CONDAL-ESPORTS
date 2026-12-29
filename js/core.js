// Reglas puras para identificar cuentas, validar partidas y calcular estadísticas.
import { tiers, divisions } from './score.js';
// La hora debe incluir zona horaria o venir en milisegundos desde 1970.
export function instant(raw) {
  const s = String(raw ?? '').trim();
  if (/^\d{13}$/.test(s)) return Number(s);
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:\d\d)$/.test(s)) return NaN;
  const day = Date.parse(s.slice(0, 10));
  if (!Number.isFinite(day) || new Date(day).toISOString().slice(0, 10) !== s.slice(0, 10)) return NaN;
  return Date.parse(s);
}

export function eligible(time, edition) {
  // El intervalo semiabierto incluye hasta el último milisegundo del día 31.
  return (
    Number.isFinite(time) &&
    (!edition.start || time >= instant(edition.start)) &&
    (!edition.endExclusive || time < instant(edition.endExclusive))
  );
}

// Rechaza los alias ambiguos antes de procesar las filas.
export function registry(edition, players) {
  const accounts = new Map(),
    aliases = new Map(),
    people = new Set();
  for (const a of edition.accounts) {
    if (!Object.hasOwn(players, a.playerId) || !a.accountId || accounts.has(a.accountId))
      throw Error('Cuenta duplicada o identidad sin registrar');
    if (edition.singleAccount && people.has(a.playerId))
      throw Error('Solo se permite una cuenta por jugador en esta edición');
    accounts.set(a.accountId, a);
    people.add(a.playerId);
    for (const name of a.aliases ?? []) {
      if (aliases.has(name)) throw Error('Alias ambiguo en ' + edition.name);
      aliases.set(name, a);
    }
  }
  // Una cuenta explícita desconocida nunca se rescata por coincidencia de nombre.
  return (row) => (row.accountId ? accounts.get(row.accountId) : aliases.get(row.Player));
}

function number(value) {
  const s = String(value ?? '')
    .trim()
    .replace(',', '.');
  return /^\d+(\.\d+)?$/.test(s) && Number.isFinite(+s) ? +s : null;
}

// Sheets exporta el daño entero como «14.030» y el tiempo decimal como «25,55».
function integer(raw) {
  return number(String(raw ?? '').replace(/\.(?=\d{3}(?:\.|$))/g, ''));
}
const flag = (v) => (/^true$/i.test(v) ? 1 : /^false$/i.test(v) ? 0 : null);
const columns = {
  physical: 'PHY Dmg',
  magic: 'MAG Dmg',
  trueDamage: 'TR Dmg',
  lane: 'CS',
  jungle: 'Neutral CS',
  spent: 'Gold spent',
  wards: 'Wards colocados',
  cleared: 'Wards destruidos',
  doubles: 'DoubleKills',
  triples: 'TripleKills',
  quadras: 'QuadraKills',
  q: 'CastsQ',
  w: 'CastsW',
  e: 'CastsE',
  r: 'CastsR',
  summ1: 'Casts Summ1',
  summ2: 'Casts Summ2',
  structures: 'Structure Dmg',
};
// Una participación única queda identificada por la cuenta y la partida.
export function normalize(rows, edition, lookup) {
  let remakes = 0;
  const seen = new Map(),
    conflicts = new Set(),
    issues = [];
  for (const r of rows) {
    const account = lookup(r);
    // Las ediciones antiguas pueden traer solo el día. No inventamos el orden intradía.
    const legacy = !r.gameStartTimestamp && /^\d{2}\/\d{2}\/\d{4}$/.test(r.Date);
    const time = legacy
      ? instant(r.Date.split('/').reverse().join('-') + 'T00:00:00Z')
      : instant(r.gameStartTimestamp);
    if (Number.isFinite(time) && !eligible(time, edition)) continue;
    const seconds = number(r.durationSeconds) ?? Math.round(number(r.Time) * 60);
    const result = String(r.Result).toUpperCase();
    const id = r.MatchID;
    if (
      id &&
      account &&
      eligible(time, edition) &&
      (String(r.isRemake).toUpperCase() === 'TRUE' ||
        (seconds > 0 && seconds < (edition.minSeconds ?? 0)))
    ) {
      remakes++;
      continue;
    }
    if (
      !id ||
      !account ||
      !eligible(time, edition) ||
      !seconds ||
      seconds < (edition.minSeconds ?? 0) ||
      !['TRUE', 'FALSE'].includes(result) ||
      String(r.isRemake).toUpperCase() === 'TRUE'
    ) {
      issues.push(id || 'Sin ID');
      continue;
    }
    const game = {
      id,
      edition: edition.id,
      player: account.playerId,
      time,
      legacy,
      seconds,
      win: result === 'TRUE',
      kills: integer(r.Asesinatos),
      deaths: integer(r.Muertes),
      assists: integer(r.Asistencias),
      damage: integer(r['Total Dmg']),
      cs: integer(r['Total CS']),
      accountId: account.accountId,
      gold: integer(r['Gold earned']),
      pentas: integer(r.Pentakills),
      dragons: integer(r.Dragones),
      barons: integer(r.Barones),
      towers: integer(r.Torres),
      inhibitors: integer(r.Inhibidores),
      side: r.Lado || null,
      vision: integer(r['Punt. visión']),
      champion: integer(r.Champ),
      role: r.Rol || null,
    };
    for (const [field, column] of Object.entries(columns)) game[field] = integer(r[column]);
    game.epic = integer(r['Epic Monster Dmg'] ?? r['Epic Montster Dmg']);
    game.firstBlood = flag(r['First Blood']);
    game.firstTurret = flag(r['First Turret']);
    const key = JSON.stringify([game.player, id]);
    if (seen.has(key)) {
      if (JSON.stringify(seen.get(key)) !== JSON.stringify(game)) conflicts.add(key);
      issues.push(id);
    } else seen.set(key, game);
  }
  for (const key of conflicts) {
    seen.delete(key);
    issues.push(key);
  }
  return { games: [...seen.values()], issues, remakes };
}

// Se acumulan cantidades y cobertura para no confundir un campo ausente con un cero.
export function stats(games) {
  const total = (list, key) => (list.length ? list.reduce((n, g) => n + g[key], 0) : null);
  const available = (key) => games.filter((g) => g[key] != null);
  const fields = ['kills', 'deaths', 'assists', 'damage', 'cs', 'vision'];
  const sums = Object.fromEntries(fields.map((k) => [k, total(available(k), k)]));
  // Cada métrica utiliza solo los minutos de las partidas que aportan su numerador.
  const rate = (key) => {
    const list = available(key);
    return list.length ? (total(list, key) * 60) / total(list, 'seconds') : null;
  };
  const combat = games.filter((g) => [g.kills, g.assists, g.deaths].every(Number.isFinite));
  const deaths = total(combat, 'deaths');
  const kda = !combat.length
    ? null
    : deaths === 0
      ? 'Perfecto'
      : (total(combat, 'kills') + total(combat, 'assists')) / deaths;
  const wins = games.filter((g) => g.win).length;
  const streaks = [];
  // No concatenamos rachas de jugadores ni de ediciones diferentes.
  for (const group of Object.values(
    Object.groupBy(games, (g) => JSON.stringify([g.player, g.edition]))
  )) {
    if (group.some((g) => g.legacy) && new Set(group.map((g) => g.time)).size < group.length) continue;
    let run = 0,
      best = 0;
    for (const g of group.sort((a, b) => a.time - b.time)) {
      run = g.win ? run + 1 : 0;
      best = Math.max(run, best);
    }
    streaks.push({ player: group[0].player, edition: group[0].edition, best });
  }
  const max = Math.max(0, ...streaks.map((s) => s.best));
  return {
    ...sums,
    games: games.length,
    wins,
    losses: games.length - wins,
    wr: games.length ? (wins / games.length) * 100 : null,
    kda,
    dpm: rate('damage'),
    csm: rate('cs'),
    avgVision: available('vision').length ? sums.vision / available('vision').length : null,
    coverage: { ...Object.fromEntries(fields.map((k) => [k, available(k).length])), kda: combat.length },
    hasStreakData: streaks.length > 0,
    records: streaks.filter((s) => s.best === max && max > 0),
  };
}

export function compare(a, b) {
  return b.level - a.level || b.div - a.div || b.lp - a.lp;
}
// Solo compiten las capturas confirmadas de SoloQ. La más reciente sustituye a la anterior.
export function ranks(rows, lookup, edition) {
  const latest = new Map();
  for (const row of rows) {
    const a = lookup(row),
      at = instant(row.capturedAt),
      level = tiers.indexOf(row.tier);
    const div = level >= 7 ? 0 : divisions.indexOf(row.division);
    const lp = number(row.lp);
    if (
      !a ||
      !Number.isFinite(at) ||
      level < 0 ||
      div < 0 ||
      !Number.isInteger(lp) ||
      row.status !== 'confirmed' ||
      row.queue !== 'RANKED_SOLO_5x5'
    )
      continue;
    // Un cierre validado puede capturarse después del límite de inicio.
    if (edition.status === 'closed' && row.final !== 'TRUE') continue;
    if (edition.start && at < instant(edition.start)) continue;
    if (edition.endExclusive && at >= instant(edition.endExclusive) && row.final !== 'TRUE') continue;
    const rank = {
      level,
      div,
      lp,
      at,
      edition: edition.id,
      profileIconId: row.profileIconId,
      label: [row.tier, level < 7 ? row.division : '', lp, 'LP'].filter((x) => x !== '').join(' '),
    };
    if (!latest.has(a.playerId) || latest.get(a.playerId).at < at) latest.set(a.playerId, rank);
  }
  return latest;
}
