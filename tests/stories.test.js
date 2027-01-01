import test from 'node:test';
import assert from 'node:assert/strict';
import { leaders, stories } from '../js/stories.js';
import { sections } from '../js/seasons.js';

test('La fama individual y las curiosidades conservan las rutas del histórico', () => {
  for (const global of [true, false]) {
    assert.ok(sections(global).fama);
    assert.ok(sections(global).curiosidades);
  }
});

test('El umbral se aplica antes de resolver empates y conservar ceros', () => {
  const people = [9, 10, 11, 12, 13].map((games, i) => ({ games, score: [99, 2, 0, 2, null][i] }));
  assert.deepEqual(leaders(people, p => p.score).map(r => r.place), [1, 1, 3]);
});

test('Las victorias rápidas y largas usan todas las partidas como denominador', () => {
  const p = { games: 4, gamesList: [1199, 1200, 2100, 1000].map((seconds, i) => ({ seconds, win: i !== 3 })) };
  assert.equal(stories[3][2](p), 25);
  assert.equal(stories[5][2](p), 25);
  assert.equal(stories[4][2](p), null);
  p.games++;
  assert.equal(stories[3][2](p), null);
});

test('Especialización y variedad exigen cobertura de campeones', () => {
  const p = { games: 10, picks: [6, 3, 1].map(games => ({ games })) };
  assert.equal(stories[0][2](p), 60);
  assert.equal(stories[1][2](p), 2);
  p.picks.pop();
  assert.equal(stories[0][2](p), null);
});
