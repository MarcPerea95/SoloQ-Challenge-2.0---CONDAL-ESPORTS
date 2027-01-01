import test from 'node:test';
import assert from 'node:assert/strict';
import { reading } from '../js/career.js';

test('La trayectoria no compara un inscrito sin partidas ni un dato parcial con cero', () => {
  assert.equal(reading({games:0, wr:0}, 'wr'), null);
  const player = {games:2, coverage:{damage:1, assists:2}, dpm:90, assists:0};
  assert.equal(reading(player, 'dpm'), null);
  assert.equal(reading(player, 'assists'), 0);
});

test('Se comparan medias por partida y se conserva el KDA perfecto', () => {
  const player = {games:4, kills:14, kda:'Perfecto', coverage:{kills:4,kda:4}};
  assert.equal(reading(player, 'kills'), 3.5);
  assert.equal(reading(player, 'kda'), 'Perfecto');
});
