// Reglas de competición compartidas por el torneo individual y el histórico.
import { differential, usesDifferential } from './score.js';
import { players } from './config.js';
import { stats, compare } from './core.js';
import { load, csv, linkAccounts } from './io.js';
import { champions } from './catalog.js';
export const official = (sets) => sets.filter((s) => s.edition.status === 'closed');
export async function dataset(e) {
  if (!e.matches) throw Error('CSV pendiente');
  return { ...(await load(e, players)), names: players };
}
// Agrupar primero permite recalcular tasas con las partidas del campeón.
export function byChampion(games) {
  const groups = new Map();
  for (const g of games) {
    if (g.champion == null) continue;
    if (!groups.has(g.champion)) groups.set(g.champion, []);
    groups.get(g.champion).push(g);
  }
  return [...groups]
    .map(([id, rows]) => ({ name: champions[id] || 'ID ' + id, ...stats(rows) }))
    .sort((a, b) => b.games - a.games || b.wins - a.wins);
}
// Las hojas antiguas solo guardan el día. El orden de las filas cambia entre
// exportaciones, así que usamos el número de partida del servidor como aproximación.
// No usamos esta estimación para conceder trofeos de rachas.
export function matchOrder(a, b) {
  const time = a.time - b.time;
  if (time || !a.legacy || !b.legacy) return time;
  const number = (g) => Number(g.id?.match(/_(\d+)$/)?.[1] ?? 0);
  return number(a) - number(b);
}

// Se construye una sola ficha por persona, aunque haya registrado varias cuentas.
export function roster(sets, globalPage = false) {
  const edition = !globalPage && sets.length === 1 ? sets[0].edition : null;
  const useDiff = usesDifferential(edition);
  const people = new Map();
  // El mismo playerId puede tener varias cuentas dentro del archivo.
  for (const set of sets) {
    for (const a of set.edition.accounts) {
      const id = a.playerId,
        rank = set.ranks.get(id);
      const entry = people.get(id) ?? {
        id,
        name: set.names[id],
        gamesList: [],
        editions: new Set(),
        accounts: new Set(),
      };
      if (!entry.editions.has(set.edition.id)) {
        entry.gamesList.push(...set.games.filter((g) => g.player === id));
        entry.editions.add(set.edition.id);
      }
      if (!globalPage || !a.rankingOnly) entry.accounts.add(a.riotId || a.gameName || a.accountId);
      entry.icon = rank?.profileIconId || a.profileIconId || entry.icon;
      if (rank && (!entry.rank || compare(rank, entry.rank) < 0)) entry.rank = rank;
      people.set(id, entry);
    }
  }
  const list = [...people.values()];
  for (const p of list) {
    p.gamesList.sort(matchOrder);
    const s = stats(p.gamesList),
      picks = byChampion(p.gamesList);
    Object.assign(p, s, {
      // SC2 exige que tanto el detalle como el cierre confirmen la ausencia.
      didNotPlay: edition?.excludeInactive === true && s.games === 0 && p.rank?.officialGames === 0,
      w: s.wins,
      l: s.losses,
      picks,
      pool: picks.slice(0, 3).map((c) => c.name),
      recent: p.gamesList.slice(-5).map((g) => (g.win ? 'V' : 'D')),
      percent: s.wr == null ? 'N/D' : Math.round(s.wr) + '%',
    });
  }
  if (useDiff) {
    for (const p of list) {
      // En SC2 el punto de partida pertenece al propio registro de cierre.
      p.initial = p.rank?.initial ?? edition.initialRanks?.[p.id] ?? null;
      // Usar la salida acordada solo antes de jugar y con una carga válida.
      // Si ya hay partidas, una captura pendiente no equivale a Hierro IV.
      if (
        edition.resetToIron &&
        p.initial &&
        !p.rank &&
        !p.games &&
        edition.status === 'active' &&
        sets[0].rankError === false &&
        !sets[0].issues.length
      ) {
        p.rank = { level: 0, div: 0, lp: 0, starting: true };
      }
      Object.assign(p, differential(p.initial, p.rank, edition.adjustment ?? 0));
    }
  }
  // Sin los dos rangos no hay puntuación. Un diferencial nulo no equivale a cero.
  const eligible = (p) => {
    if (p.didNotPlay) return false;
    return useDiff ? p.diff != null : !!p.rank;
  };
  const order = (a, b) => (useDiff ? b.diff - a.diff : compare(a.rank, b.rank));
  list.sort((a, b) =>
    eligible(a) && eligible(b) ? order(a, b) : Number(eligible(b)) - Number(eligible(a))
  );
  let place = 0;
  list.forEach((p, i) => {
    if (eligible(p) && (!i || order(list[i - 1], p))) place = i + 1;
    p.place = eligible(p) ? String(place).padStart(2, '0') : '—';
  });
  return list;
}

function sum(p, ...fields) {
  if (p.summary)
    return fields.some((k) => p.summary[k] == null)
      ? null
      : fields.reduce((n, k) => n + p.summary[k], 0);
  if (!p.games || p.gamesList.some((g) => fields.some((key) => g[key] == null))) return null;
  return p.gamesList.reduce((n, g) => n + fields.reduce((s, key) => s + g[key], 0), 0);
}
function goldPerMinute(p) {
  const gold = sum(p, 'gold');
  const minutes = p.summary ? p.minutes : p.gamesList.reduce((n, g) => n + g.seconds, 0) / 60;
  return gold == null || !minutes ? null : gold / minutes;
}
// Cada regla define el título, métrica, cálculo, mínimo y sentido del orden.
const rules = [
  ['El grinder', 'Partidas jugadas', (p) => p.games],
  ['Built different', 'Winrate (%)', (p) => p.wr, 3],
  ['KDA player', 'Mejor KDA', (p) => (p.coverage.kda === p.games ? p.kda : null), 3],
  [
    'El asesino',
    'Kills por partida',
    (p) => (p.coverage.kills === p.games ? p.kills / p.games : null),
    3,
  ],
  [
    'I am the danger',
    'Daño a campeones por minuto',
    (p) => (p.coverage.damage === p.games ? p.dpm : null),
    3,
  ],
  [
    'Immortal Demon King',
    'Menos muertes por partida',
    (p) => (p.coverage.deaths === p.games ? p.deaths / p.games : null),
    3,
    true,
  ],
  [
    'AFK',
    'Más muertes por partida',
    (p) => (p.coverage.deaths === p.games ? p.deaths / p.games : null),
    3,
  ],
  [
    'El ojo de dios',
    'Visión media por partida',
    (p) => (p.coverage.vision === p.games ? p.avgVision : null),
  ],
  ['One Trick Pony', 'Partidas con un mismo campeón', (p) => p.picks[0]?.games],
  ['I main League of Legends', 'Campeones distintos', (p) => p.picks.length || null],
  ['El Rey Midas', 'Oro por minuto', goldPerMinute, 3],
  ['Matabestias', 'Dragones y barones', (p) => sum(p, 'dragons', 'barons')],
  ['911', 'Torres e inhibidores', (p) => sum(p, 'towers', 'inhibitors')],
  ['De 5 en 5', 'Pentakills', (p) => sum(p, 'pentas') || null],
  ['Precisión fatal', 'CS por minuto', (p) => (p.coverage.cs === p.games ? p.csm : null), 3],
  ['Racha imparable', 'Victorias consecutivas', (p) => p.records[0]?.best],
];
// Los mínimos y los empates se aplican antes de mostrar cada reconocimiento.
export function awards(list) {
  return rules.map(([title, desc, fn, min = 1, low = false]) => {
    const candidates = list.filter((p) => p.games >= min && fn(p) != null);
    const score = (p) => (fn(p) === 'Perfecto' ? Infinity : fn(p));
    const best = (low ? Math.min : Math.max)(...candidates.map(score));
    const winners = candidates.filter((p) => score(p) === best);
    const ranking = candidates
      .sort((a, b) => (low ? score(a) - score(b) : score(b) - score(a)))
      .map((player) => ({ player, value: fn(player) }));
    return { title, desc, min, winners, ranking, value: winners.length ? fn(winners[0]) : null };
  });
}

// Un evento necesita una participación válida de esa misma cuenta.
export async function eventsFor(set) {
  if (!set?.edition.events || !set.games.length) return [];
  const games = new Map(set.games.map((g) => [JSON.stringify([g.id, g.accountId]), g]));
  const seen = new Set(),
    points = [];
  // La fuente pública mide el tiempo en minutos decimales. El mapa utiliza ms.
  const input = await linkAccounts(await csv(set.edition.events), set.edition);
  for (const row of input) {
    const r = {
      ...row,
      matchId: row.MatchID || row.matchId,
      eventId: row.eventID || row.eventId,
      timestampMs:
        row.timestampMs ||
        (row.timestamp ? String(Math.round(Number(row.timestamp.replace(',', '.')) * 60000)) : ''),
    };
    const game = games.get(JSON.stringify([r.matchId, r.accountId]));
    const key = JSON.stringify([r.matchId, r.accountId, r.eventId, r.type]);
    if (!game || !r.eventId || seen.has(key) || !['KILL', 'DEATH'].includes(r.type)) continue;
    const { x, y, timestampMs } = r;
    if (
      ![x, y, timestampMs].every((v) => v && Number.isFinite(+v)) ||
      +timestampMs < 0 ||
      +timestampMs > game.seconds * 1000 + 1000
    )
      continue;
    seen.add(key);
    points.push({ player: game.player, type: r.type, id: game.id, x: +x, y: +y, ms: +timestampMs });
  }
  return points;
}

export const sections = (globalPage, edition) =>
  globalPage
    ? {
        resumen: 'Resumen',
        trayectoria: 'Trayectoria',
        perfiles: 'Perfil de los jugadores',
        fama: 'Salón de la Fama',
        trofeos: 'Trofeos y curiosidades',
        curiosidades: 'Curiosidades',
        ediciones: 'Comparar ediciones',
        comparar: 'Comparar jugadores',
        campeones: 'Campeones',
        partidas: 'Partidas',
      }
    : {
        clasificacion: 'Clasificación',
        ...(edition?.weeklyGid || edition?.weeklyURL ? { semanal: 'Progresión Semanal' } : {}),
        estadisticas: 'Estadísticas',
        perfiles: 'Perfil de los jugadores',
        campeones: 'Campeones',
        comparar: 'Comparar',
        mapa: 'Mapa de combate',
        fama: 'Salón de la Fama',
        curiosidades: 'Curiosidades',
        trofeos: 'Trofeos y curiosidades',
        partidas: 'Partidas',
      };
