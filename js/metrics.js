// Definición de las columnas de Estadísticas y sus unidades.
// Cada grupo cabe en una tabla independiente. Las tasas usan sus propios denominadores.
export const groups = {
  Resumen: {
    Partidas: 'games',
    KDA: 'kda',
    'Daño/min': 'dpm',
    'CS/min': 'csm',
    'Visión/partida': 'avgVision',
  },
  Combate: {
    Asesinatos: 'kills',
    Muertes: 'deaths',
    Asistencias: 'assists',
    'Primera sangre': 'firstBlood',
  },
  Multikills: { Dobles: 'doubles', Triples: 'triples', Cuádruples: 'quadras', Pentas: 'pentas' },
  Daño: { 'A campeones': 'damage', Físico: 'physical', Mágico: 'magic', Verdadero: 'trueDamage' },
  Economía: {
    'Oro ganado': 'gold',
    'Oro gastado': 'spent',
    'CS de línea': 'lane',
    'CS neutrales': 'jungle',
    'CS totales': 'cs',
  },
  Visión: { Puntuación: 'vision', 'Wards colocados': 'wards', 'Wards destruidos': 'cleared' },
  Objetivos: {
    Torres: 'towers',
    'Primera torre': 'firstTurret',
    Inhibidores: 'inhibitors',
    Dragones: 'dragons',
    Barones: 'barons',
  },
  'Daño a objetivos': { Estructuras: 'structures', 'Monstruos épicos': 'epic' },
  Habilidades: { Q: 'q', W: 'w', E: 'e', R: 'r', 'Hechizo 1': 'summ1', 'Hechizo 2': 'summ2' },
};

// Los agregados tienen prioridad. Solo se usa el detalle cuando cubre todas las partidas.
export function metric(p, key, group, unit) {
  if (group === 'Resumen') return p[key];
  if (p.summary) {
    if (Object.hasOwn(p.summary, key)) {
      const n = p.summary[key];
      if (n == null) return null;
      return unit === 'game' ? n / p.games : unit === 'minute' ? (p.minutes ? n / p.minutes : null) : n;
    }
    if (p.games !== p.gamesList.length) return null;
  }
  if (!p.games || p.gamesList.some((g) => g[key] == null)) return null;
  const sum = p.gamesList.reduce((n, g) => n + g[key], 0);
  if (unit === 'game') return sum / p.games;
  if (unit === 'minute') return (sum * 60) / p.gamesList.reduce((n, g) => n + g.seconds, 0);
  return sum;
}
