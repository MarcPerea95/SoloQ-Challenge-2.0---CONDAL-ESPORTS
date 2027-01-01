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

import { median, change } from '../js/career.js';
import { sections } from '../js/seasons.js';

test('La navegación de Trayectoria solo está disponible en Histórico', () => {
  assert.equal(sections(false, {}).trayectoria, undefined);
  assert.equal(sections(true).trayectoria, 'Trayectoria');
});
test('La mediana ignora valores ausentes pero conserva los ceros', () => {
  assert.equal(median([null, 'Perfecto']), null);
  assert.equal(median([0, null, 2, 9]), 2);
  assert.equal(median([10, 4, 6, 8]), 7);
});
test('Se compara antes de redondear y menos muertes es favorable', () => {
  assert.deepEqual(change('wr', 100 * 34 / 92, 100 * 27 / 47), {delta:20.49,direction:1});
  assert.deepEqual(change('deaths', 6.96, 6.43), {delta:-0.53,direction:1});
  assert.equal(change('kda','Perfecto',3),null);
  assert.equal(change('dpm',null,100),null);
});
