// Conversión de ligas, divisiones y LP a puntos comparables.
// El formato de cierre y el ajuste se configuran por torneo.
export const usesDifferential = (edition) =>
  edition?.rankingFormat === 'points' || Number.isFinite(edition?.adjustment);
export const tiers =
  'IRON BRONZE SILVER GOLD PLATINUM EMERALD DIAMOND MASTER GRANDMASTER CHALLENGER'.split(' ');
export const divisions = ['IV', 'III', 'II', 'I'];

// Cada posición de una fila corresponde a IV, III, II e I.
const bases = [
  [0, 100, 200, 300],
  [400, 500, 600, 700],
  [800, 900, 1000, 1100],
  [1200, 1300, 1400, 1500],
  [1600, 1700, 1800, 1900],
  [2000, 2100, 2200, 2300],
  [2400, 2500, 2600, 2700],
];
export function elo(rank) {
  if (
    !rank ||
    !Number.isInteger(rank.lp) ||
    rank.lp < 0 ||
    !Number.isInteger(rank.level) ||
    rank.level < 0 ||
    rank.level > 9
  )
    return null;
  // Por encima de Diamante los LP se mantienen al cambiar de liga.
  if (rank.level >= 7) return 2800 + rank.lp;
  const base = bases[rank.level]?.[rank.div];
  return base == null ? null : base + rank.lp;
}

// Un ajuste de cero conserva la diferencia directa entre ambos rangos.
export function differential(initial, actual, adjustment) {
  const previous = elo(initial),
    now = elo(actual);
  const base = previous == null ? null : previous - adjustment;
  return { previous, now, base, diff: base == null || now == null ? null : now - base };
}
