import test from 'node:test';
import assert from 'node:assert/strict';
import { current } from './editions.js';
import { players } from '../js/config.js';
import { registry, normalize } from '../js/core.js';
import { linkAccounts } from '../js/io.js';
const lookup = registry(current, players);
const row = {
  Player: 'Marc',
  MatchID: 'one',
  Date: '07/01/2027',
  Result: 'TRUE',
  Time: '25,55',
  'Structure Dmg': '14.030',
  'Epic Montster Dmg': '36.523',
  'First Blood': 'FALSE',
};
const read = (r) => normalize([r], current, lookup).games;
test('DATA interpreta miles, minutos decimales y campos opcionales', () => {
  const [g] = read(row);
  assert.deepEqual(
    [g.seconds, g.structures, g.epic, g.firstBlood, g.firstTurret],
    [1533, 14030, 36523, 0, null]
  );
});
test('Una cuenta desconocida no hereda al jugador por su nombre', async () => {
  const [r] = await linkAccounts([{ ...row, puuid: 'unknown' }], current);
  assert.equal(read(r).length, 0);
});
test('DATA excluye otros meses y prioriza el inicio exacto', () => {
  assert.equal(read({ ...row, Date: '31/10/2026' }).length, 0);
  assert.equal(
    read({ ...row, Date: '01/02/2027', gameStartTimestamp: '2027-01-31T23:59:59+01:00' }).length,
    1
  );
});
