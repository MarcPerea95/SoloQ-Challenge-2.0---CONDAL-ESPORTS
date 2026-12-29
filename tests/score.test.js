import test from 'node:test';
import assert from 'node:assert/strict';
import { differential, elo } from '../js/score.js';
import { roster } from '../js/seasons.js';

const iron = { level: 0, div: 0, lp: 0 };
const gold = { level: 3, div: 1, lp: 45 };
const platinum = { level: 4, div: 1, lp: 0 };
function sample(id) {
  const accounts = ['a', 'b'].map((playerId) => ({ playerId, accountId: playerId }));
  return {
    edition: {
      id,
      accounts,
      status: 'active',
      initialRanks: { a: gold, b: platinum },
      rankingFormat: id === 'c2' ? 'points' : 'tier',
      adjustment: id === 'c3' ? 400 : undefined,
      resetToIron: id === 'c3',
    },
    ranks: new Map([
      ['a', iron],
      ['b', { level: 0, div: 2, lp: 80 }],
    ]),
    names: { a: 'A', b: 'B' },
    games: [],
    issues: [],
    rankError: false,
  };
}
test('Cada división suma 100, incluida la transición entre ligas', () => {
  for (let i = 0; i < 28; i++)
    assert.equal(elo({ level: Math.floor(i / 4), div: i % 4, lp: 0 }), i * 100);
  assert.equal(elo(platinum), 1700);
  assert.deepEqual(differential(gold, iron, 400), { previous: 1345, now: 0, base: 945, diff: -945 });
  assert.equal(differential(gold, { level: 2, div: 1, lp: 45 }, 400).diff, 0);
  assert.equal(differential(gold, gold, 400).diff, 400);
});
test('Solo SC3 tiene ajuste. SC1 e histórico conservan el orden por rango', () => {
  const sc = sample('c3');
  assert.deepEqual(
    roster([sc]).map((p) => p.diff),
    [-945, -1020]
  );
  assert.equal(roster([sample('c1')])[0].id, 'b');
  assert.deepEqual(
    roster([sample('c2')]).map((p) => p.diff),
    [-1345, -1420]
  );
  assert.equal(roster([sc], true)[0].id, 'b');
  assert.equal(roster([sc, sample('c2')])[0].id, 'b');
});
test('Salida en Hierro IV, empates, rangos pendientes y fallos de lectura', () => {
  const sc = sample('c3');
  sc.ranks.clear();
  assert.equal(roster([sc])[0].diff, -945);
  sc.edition.initialRanks.b = gold;
  assert.deepEqual(
    roster([sc]).map((p) => p.place),
    ['01', '01']
  );
  sc.edition.initialRanks.b = null;
  assert.equal(roster([sc])[1].place, '—');
  sc.rankError = true;
  assert.equal(roster([sc])[0].diff, null);
});
