import test from 'node:test';
import assert from 'node:assert/strict';
import { eligible, instant, registry, normalize, stats, ranks } from '../js/core.js';
import { current, archive } from './editions.js';
import { parse } from '../js/io.js';
const accounts = [
  { playerId: 'a', accountId: 'x' },
  { playerId: 'a', accountId: 'y' },
];
const players = { a: 'Ana' };
const lookup = registry({ ...current, accounts: accounts.slice(0, 1) }, players);
const row = {
  accountId: 'x',
  MatchID: '1',
  gameStartTimestamp: '2027-01-31T23:59:59.999+01:00',
  Time: '30,82',
  Result: 'TRUE',
};
const valid = (r) => normalize([r], current, lookup).games.length;
test('Inicio antes del cierre y fin posterior', () => assert.equal(valid(row), 1));
test('A medianoche en Madrid ya no cuenta', () =>
  assert.equal(valid({ ...row, gameStartTimestamp: '2027-01-31T23:00:00Z' }), 0));
test('Hora sin zona o día inválido', () => {
  for (const t of ['2027-01-31', '2027-01-31T23:59:59', '2027-01-32T23:41:00Z'])
    assert.ok(!eligible(instant(t), current));
});
test('Inicio inclusivo', () => assert.ok(eligible(instant(current.start), current)));
test('Cuenta adicional en C3', () => assert.throws(() => registry({ ...current, accounts }, players)));
test('Cuenta no registrada', () => assert.equal(valid({ ...row, accountId: 'y' }), 0));
test('Multicuenta histórica', () => {
  const e = { ...archive[0], accounts },
    find = registry(e, players);
  assert.equal(find({ accountId: 'y' }).playerId, find({ accountId: 'x' }).playerId);
});

test('Nulos y duplicados', () => {
  assert.equal(valid({ ...row, Result: '' }), 0);
  assert.equal(normalize([row, row], current, lookup).games.length, 1);
  assert.equal(normalize([row, { ...row, Result: 'FALSE' }], current, lookup).games.length, 0);
});
test('CSV y duración decimal', () => {
  assert.equal(parse('Time,Result\n"30,82",TRUE')[0].Time, '30,82');
  assert.equal(normalize([row], current, lookup).games[0].seconds, 1849);
});
test('Cobertura, WR ponderado y rachas aisladas', () => {
  const s = stats([
    { edition: 'c1', time: 1, win: true, seconds: 60, damage: 120 },
    { edition: 'c2', time: 2, win: true, seconds: 120 },
    { edition: 'c2', time: 3, win: false, seconds: 60, damage: 0 },
  ]);
  assert.equal(s.wr, (2 / 3) * 100);
  assert.equal(s.dpm, 60);
  assert.equal(s.vision, null);
  assert.deepEqual(
    s.records.map((r) => r.best),
    [1, 1]
  );
});
test('Captura de cierre posterior solo si se valida expresamente', () => {
  const r = {
    accountId: 'x',
    queue: 'RANKED_SOLO_5x5',
    tier: 'MASTER',
    lp: '321',
    status: 'confirmed',
    capturedAt: '2027-02-01T00:36:00+01:00',
  };
  assert.equal(ranks([r], lookup, current).size, 0);
  assert.equal(ranks([{ ...r, final: 'TRUE' }], lookup, current).get('a').lp, 321);
});
