// Lectura de los bloques semanales de Rankings y clasificación con empates.
import { sheetNumber, normalizedName } from './format.js';
import { matrix } from './io.js';
import { elo, differential, tiers, divisions } from './score.js';
import { players } from './config.js';

// Una copia de cierre puede apuntar a un CSV semanal local mediante weeklyURL.
export function weeklySource(edition) {
  const url = new URL(edition.weeklyURL ?? edition.matches, import.meta.url);
  if (!edition.weeklyURL) url.searchParams.set('gid', edition.weeklyGid);
  return { rankingsURL: url.href, names: edition.accounts.map((a) => players[a.playerId]) };
}
export const metrics = [
  ['Dmg/min', 'Daño por minuto', 'DPM', 25],
  ['Games', 'Partidas', 'PJ', 2],
  ['Kills', 'Asesinatos', 'Kills', 10],
  ['CS/min', 'CS por minuto', 'CS/min', 0.5],
  ['Gold/min', 'Oro por minuto', 'Oro/min', 10],
  ['Vision score', 'Visión', 'Visión', 50],
  ['Score', 'Puntuación del torneo', 'Pts', 50],
  ['Rank', 'Rango y LP', 'Rango', 100],
  ['Winrate', 'Winrate', '%', 5],
  ['KDA', 'KDA', 'KDA', 0.5],
];
export const weeks = [0, 1, 2, 3];

const empty = (names) => metrics.map(() => names.map(() => weeks.map(() => null)));
// Rankings repite cabeceras a ambos lados. Solo leemos bloques «# | Player»,
// nunca el total acumulado ni los bloques de campeón o campeón-jugador.
// Guardamos el rango original para distinguir las ligas que comparten escala de LP.
export function parseRank(text) {
  const match = /^([A-Z]+)\s+(?:(IV|III|II|I)\s+)?(\d+)(?:\s*LP)?$/.exec(text.trim().toUpperCase());
  if (!match) return null;
  const level = tiers.indexOf(match[1]), div = divisions.indexOf(match[2]), lp = Number(match[3]);
  if (level < 0 || !Number.isSafeInteger(lp) || (level < 7 && (div < 0 || lp > 99))) return null;
  return { level, div: Math.max(div, 0), lp };
}

export function readWeekly(csv, names, edition = {}) {
  const ids = new Map(names.map((name, i) => [normalizedName(name), i]));
  const rows = matrix(csv),
    data = empty(names),
    seen = new Set();
  const blank = () => names.map(() => weeks.map(() => null));
  const inputs = new Map(['Wins', 'Deaths', 'Assists'].map(key => [key, blank()]));
  const ranks = blank();
  Object.defineProperty(data, 'ranks', { value: ranks });
  for (const [r, row] of rows.entries()) {
    for (const [col, field] of row.entries()) {
      if (
        field !== 'Player' ||
        row[col - 1] !== '#' ||
        !weeks.every((w) => row[col + w + 1] === 'Week ' + (w + 1))
      )
        continue;
      const key = row[col + 5];
      const m = metrics.findIndex(([name]) => name === key);
      if ((m < 0 && !inputs.has(key)) || m >= 8) continue;
      seen.add(m);
      for (const line of rows.slice(r + 1)) {
        if (line[col] === 'Player' || line[col - 1] === '#') break;
        const id = ids.get(normalizedName(line[col] || ''));
        if (id === undefined) continue;
        const target = inputs.get(key) ?? data[m];
        target[id] = weeks.map(w => {
          const field = line[col + w + 1] ?? '';
          if (key === 'Rank') {
            ranks[id][w] = parseRank(field);
            return elo(ranks[id][w]);
          }
          if (key === 'Score') {
            const n = sheetNumber(field.replace(/^[+-]/, ''));
            return Number.isSafeInteger(n) ? (field.startsWith('-') ? -n : n) : null;
          }
          return sheetNumber(field);
        });
      }
    }
  }
  if (!seen.has(1)) throw Error('Falta el bloque semanal de partidas');
  // Los cortes competitivos se conservan aunque el jugador descanse esa semana.
  names.forEach((_, i) => weeks.forEach(w => {
    const games = data[1][i][w];
    const initial = edition.initialRanks?.[edition.accounts?.[i]?.playerId];
    if (data[6][i][w] == null && initial && ranks[i][w])
      data[6][i][w] = differential(initial, ranks[i][w], edition.adjustment ?? 0).diff;
    if (!(games > 0)) {
      for (let m = 0; m < 6; m++) data[m][i][w] = null;
      return;
    }
    const wins = inputs.get('Wins')[i][w], kills = data[2][i][w];
    const deaths = inputs.get('Deaths')[i][w], assists = inputs.get('Assists')[i][w];
    if (Number.isInteger(wins) && wins <= games) data[8][i][w] = 100 * wins / games;
    if ([kills, deaths, assists].every(Number.isInteger))
      data[9][i][w] = (kills + assists) / Math.max(1, deaths);
  }));
  return data;
}
export function place(values, index) {
  const n = values[index];
  return n == null ? null : 1 + values.filter((x) => x != null && x > n).length;
}
