import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { editions } from '../js/config.js';
import { readMatchups } from '../js/matchups.js';

const sc2 = editions.find(e => e.id === 'c2');
const source = await readFile(new URL(sc2.matchups), 'utf8');
const data = readMatchups(source, sc2);

test('SC2 agrupa por código y propietario aunque las columnas cambien de orden', () => {
  const rows = data.forPlayer();
  assert.equal(rows.reduce((n,r) => n+r.kills, 0), 1508);
  assert.equal(rows.reduce((n,r) => n+r.deaths, 0), 1719);
  assert.deepEqual(rows.find(r => r.name === 'Kaisa'),
    { name: 'Kaisa', kills: 60, deaths: 55, balance: 5 });
  assert.equal(data.forPlayer('dugun').find(r => r.name === 'Kaisa').deaths, 16);
  assert.equal(data.forPlayer('iker').find(r => r.name === 'Caitlyn').kills, 20);
  assert.deepEqual(data.forPlayer('juanjo'), []);
});

test('El lector rechaza bloques sin códigos y totales incompletos', () => {
  assert.throws(() => readMatchups(source.replace('Códigos', ''), sc2));
  assert.throws(() => readMatchups(source.replace('502,298', '503,298'), sc2));
});
