// Cada ejemplo pasa por el mismo lector que Rankings. No se guarda ni se envía.
import { readWeekly } from './weekly-data.js?v=3.6.1';
import { tiers, divisions } from './score.js';

export function sampleWeeks(names) {
  const points = [
    [-165, -70, 105, 235], [-235, 25, 82, 195], [-80, -70, 60, 260],
    [-300, -110, -15, 72], [-95, -95, 0, 115], [-200, -50, 130, 165],
    [-125, 10, 55, 80], [-70, -18, 30, 140], [-255, -95, 10, 95],
  ];
  const rows = names.map((name, i) => points[i % points.length].map((score, w) => {
    const n = (i * 13 + w * 7) % 17;
    const games = i === 4 && w === 1 ? 0 : 7 + n;
    const lp = 845 + 100 * i + score;
    return {
      Games: games, Wins: Math.floor(games * (0.36 + n / 50)),
      Kills: games * (3 + n % 8), Deaths: games * (3 + n % 5), Assists: games * (6 + w),
      'Dmg/min': 405 + 28 * n, 'CS/min': 4 + n % 6, 'Gold/min': 320 + n * 9,
      'Vision score': games * (12 + n), Score: score,
      Rank: tiers[Math.floor(lp / 400)] + ' ' + divisions[Math.floor(lp / 100) % 4] + ' ' + lp % 100,
    };
  }));
  const blocks = Object.keys(rows[0][0]).map(key => [
    '#,Player,Week 1,Week 2,Week 3,Week 4,' + key,
    ...rows.map((row, i) => [i + 1, names[i], ...row.map(s => s[key]), ''].join(',')),
  ].join('\n'));
  return readWeekly(blocks.join('\n'), names);
}
