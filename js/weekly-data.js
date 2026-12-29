// Lectura de los bloques semanales de Rankings y clasificación con empates.
import { sheetNumber, normalizedName } from './format.js';
import { matrix } from './io.js';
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
];
export const weeks = [0, 1, 2, 3];

const empty = (names) => metrics.map(() => names.map(() => weeks.map(() => null)));
// Rankings repite cabeceras a ambos lados. Solo leemos bloques «# | Player»,
// nunca el total acumulado ni los bloques de campeón o campeón-jugador.
export function readWeekly(csv, names) {
  const ids = new Map(names.map((name, i) => [normalizedName(name), i]));
  const rows = matrix(csv),
    data = empty(names),
    seen = new Set();
  for (const [r, row] of rows.entries()) {
    for (const [col, field] of row.entries()) {
      if (
        field !== 'Player' ||
        row[col - 1] !== '#' ||
        !weeks.every((w) => row[col + w + 1] === 'Week ' + (w + 1))
      )
        continue;
      const m = metrics.findIndex(([key]) => key === row[col + 5]);
      if (m < 0) continue;
      seen.add(m);
      for (const line of rows.slice(r + 1)) {
        if (line[col] === 'Player' || line[col - 1] === '#') break;
        const id = ids.get(normalizedName(line[col] || ''));
        if (id === undefined) continue;
        data[m][id] = weeks.map((w) => sheetNumber(line[col + w + 1]));
      }
    }
  }
  if (!seen.has(1)) throw Error('Falta el bloque semanal de partidas');
  // Un cero en asesinatos sí cuenta si se jugó. Una semana sin actividad no se clasifica.
  names.forEach((_, i) =>
    weeks.forEach((w) => {
      if (!(data[1][i][w] > 0)) for (const metric of data) metric[i][w] = null;
    })
  );
  return data;
}
export function place(values, index) {
  const n = values[index];
  return n == null ? null : 1 + values.filter((x) => x != null && x > n).length;
}
