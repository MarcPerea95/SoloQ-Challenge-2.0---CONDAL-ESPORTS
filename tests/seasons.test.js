import test from 'node:test';
import assert from 'node:assert/strict';
import { sections, roster, official, awards } from '../js/seasons.js';

test('Todas las ediciones mantienen sus secciones y el archivo tiene navegación propia', () => {
  for (const key of [
    'clasificacion',
    'estadisticas',
    'perfiles',
    'campeones',
    'comparar',
    'mapa',
    'trofeos',
    'partidas',
  ]) {
    assert.ok(sections(false)[key], key);
  }
  for (const key of ['resumen', 'perfiles', 'fama', 'ediciones', 'comparar']) assert.ok(sections(true)[key], key);
});

function season(id, status, results) {
  const accounts = results.map((_, i) => ({ playerId: 'marc', accountId: id + i }));
  const games = results.map((win, i) => ({
    edition: id,
    player: 'marc',
    accountId: accounts[i].accountId,
    time: i,
    seconds: 600,
    champion: 1,
    win,
  }));
  return { edition: { id, status, accounts }, games, ranks: new Map(), names: { marc: 'Marc' } };
}

test('La selección oficial del palmarés solo incluye cierres confirmados', () => {
  const sets = [
    season('c1', 'closed', [true, true]),
    season('c2', 'closed', [false]),
    season('c3', 'active', [true]),
  ];
  const people = roster(official(sets));
  assert.equal(people.length, 1);
  assert.equal(people[0].accounts.size, 3);
  assert.equal(people[0].games, 3);
  assert.equal(people[0].wr, (2 / 3) * 100);
  assert.equal(roster([sets[1]])[0].wins, 0);
  sets[2].edition.status = 'closed';
  const [all] = roster(official(sets));
  assert.equal(all.wr, 75);
  assert.equal(all.records[0].edition, 'c1');
  assert.equal(all.records[0].best, 2);
});

test('Hay 16 trofeos, se respetan empates y la ausencia de métricas', () => {
  const [p] = roster([season('c1', 'closed', [true, true, false])]);
  const prizes = awards([p, { ...p, id: 'otro' }]);
  assert.equal(prizes.length, 16);
  assert.equal(prizes.find((a) => a.title === 'El grinder').winners.length, 2);
  assert.equal(prizes.find((a) => a.title === 'El ojo de dios').value, null);
});

test('Los puestos de cada trofeo respetan empates, mínimos y métricas inversas', () => {
  const [base] = roster([season('c1', 'closed', [true, true, false])]);
  const contestants = [2, 2, 7].map((deaths, i) => ({
    ...base,
    id: String(i),
    deaths,
    coverage: { ...base.coverage, deaths: 3 },
  }));
  const results = awards(contestants);
  const few = results.find((a) => a.title === 'Immortal Demon King');
  assert.equal(few.winners.length, 2);
  assert.deepEqual(
    few.ranking.map((r) => r.player.deaths),
    [2, 2, 7]
  );
  assert.equal(results.find((a) => a.title === 'AFK').ranking[0].player.deaths, 7);
  assert.ok(awards([]).every((a) => a.ranking.length === 0));
  assert.equal(
    awards([{ ...base, games: 2 }]).find((a) => a.title === 'Built different').ranking.length,
    0
  );
});
