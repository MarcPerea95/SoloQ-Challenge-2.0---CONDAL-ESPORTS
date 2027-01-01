import test from 'node:test';
import assert from 'node:assert/strict';
import { series, championsOf, highlights } from '../js/highlights.js';

test('La evolución conserva ausencias, métricas por minuto y victorias acumuladas', () => {
  const games = [
    { win: true, kills: 0, damage: 120, seconds: 90 },
    { win: false, kills: null, damage: null, seconds: 30 },
  ];
  assert.deepEqual(series(games, 'win'), [100, 50]);
  assert.deepEqual(series(games, 'damage'), [80, null]);
  assert.deepEqual(series(games, 'kills'), [0, null]);
});

test('El cierre respeta empates y requiere una clasificación completa', () => {
  const pair = [{ place: '01' }, { place: '01' }];
  assert.deepEqual(championsOf(pair, false), []);
  assert.deepEqual(championsOf([...pair, { place: '—' }], true), []);
  assert.deepEqual(championsOf([...pair, { place: '03' }], true), pair);
});

test('Los hitos se calculan entre lecturas sin duplicar pentakills ni ascensos', () => {
  const a = { id: 'a', rank: { level: 2, at: 1 }, gamesList: [{ id: 'one', kills: 5, pentas: 1 }] };
  const b = {
    id: 'a',
    rank: { level: 3, at: 2 },
    gamesList: [...a.gamesList, { id: 'two', kills: 12, pentas: 1 }],
  };
  assert.deepEqual(
    highlights([a], [b]).map((x) => [x.kind, x.value]),
    [
      ['league', 3],
      ['penta', 1],
      ['record', 12],
    ]
  );
  assert.deepEqual(highlights([b], [b]), []);
  assert.deepEqual(highlights([], [b]), []);
});

test('Un rango de salida y un historial incompleto no certifican un hito', () => {
  const a = {
    id: 'a',
    rank: { level: 0, at: 1, starting: true },
    gamesList: [{ id: 'one', kills: null }],
  };
  const b = { id: 'a', rank: { level: 3, at: 2 }, gamesList: [...a.gamesList, { id: 'two', kills: 8 }] };
  assert.deepEqual(highlights([a], [b]), []);
});

import { bulletin } from '../js/highlights.js';
const snapshot = (id, place, kills, at) => ({
  id, place, diff: 40, rank: { level: 2, at },
  gamesList: kills.map((n, i) => ({ id: id + i, kills: n })),
});
test('Un nuevo líder y un récord colectivo producen dos hitos sin repetir el personal', () => {
  const first = [snapshot('a','01',[5],1), snapshot('b','02',[2],1)];
  const next = [snapshot('b','01',[2,8],2), snapshot('a','02',[5],2)];
  assert.deepEqual(bulletin(first, next).map(e => e.kind), ['leader','group']);
  assert.deepEqual(bulletin(next, next), []);
  assert.deepEqual(bulletin(next, first), []);
  assert.deepEqual(bulletin([], next), []);
});
test('Un empate anuncia a todos los líderes y el récord personal se conserva', () => {
  const first = [snapshot('a','01',[12],1), snapshot('b','02',[2],1)];
  const next = [snapshot('a','01',[12],2), snapshot('b','01',[2,8],2)];
  assert.deepEqual(bulletin(first, next).map(e => e.kind), ['tie','tie','record']);
  next[1].place = '—';
  assert.deepEqual(bulletin(first, next).map(e => e.kind), ['record']);
});
