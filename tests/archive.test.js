import test from 'node:test';
import assert from 'node:assert/strict';
import { registry, normalize } from '../js/core.js';
import { finalTable } from '../js/io.js';
import { eventsFor, roster } from '../js/seasons.js';

const names = { a: 'Ana', b: 'Bea' };
const edition = {
  id: 'c2',
  rankingFormat: 'points',
  minSeconds: 180,
  events: 'mock',
  accounts: ['a', 'b'].map((id) => ({ accountId: id, playerId: id, aliases: [names[id]] })),
};
const lookup = registry(edition, names);
test('SC2 recalcula el diferencial aunque la puntuación guardada sea errónea', () => {
  const text = [
    'Summ Name,Player,ELO inicial,LP inicial,ELO actual,LP actual,Games,Puntuación,Player',
    'A#1,Ana,SILVER IV,47,SILVER II,58,47,-50,Bea',
    'B#2,Bea,EMERALD I,75,DIAMOND III,44,28,999,Ana',
  ].join('\n');
  const ranks = finalTable(text, edition, lookup);
  const sets = [{ edition, ranks, names, games: [] }];
  assert.deepEqual(
    roster(sets).map((p) => [p.name, p.diff]),
    [
      ['Ana', 211],
      ['Bea', 169],
    ]
  );
  assert.equal(roster(sets, true)[0].name, 'Bea');
});
test('Cierre por liga con cabeceras repetidas', () => {
  const e = { ...edition, id: 'c1', rankingFormat: 'tier' };
  const ranks = finalTable(
    'Summ Name,Player,ELO,LP,Games,Player\nA,Ana,PLATINUM II,25,95,Bea\nB,Bea,GOLD I,50,5,Ana',
    e,
    lookup
  );
  assert.equal(ranks.get('a').lp, 25);
  assert.equal(ranks.get('a').initial, null);
});
test('Solo cuentan partidas de al menos tres minutos y sus eventos', async (t) => {
  const row = { Date: '31/10/2026', Result: 'TRUE', Player: 'Ana' };
  const result = normalize(
    [
      { ...row, MatchID: 'X', Time: '2,98' },
      { ...row, MatchID: 'Y', Time: '3,00' },
    ],
    edition,
    lookup
  );
  assert.equal(result.remakes, 1);
  assert.equal(result.issues.length, 0);
  assert.equal(result.games.length, 1);
  const csv = [
    'MatchID,accountId,eventID,type,timestamp,x,y',
    'X,a,1,KILL,"1,5",1,2',
    'Y,a,1,DEATH,"2,25",3,4',
    'Y,a,1,DEATH,"2,25",3,4',
    'Y,b,2,KILL,1,1,2',
  ].join('\n');
  t.mock.method(globalThis, 'fetch', async () => new Response(csv));
  const events = await eventsFor({ ...result, edition });
  assert.equal(events.length, 1);
  assert.equal(events[0].ms, 135000);
});

test('SC2 comparte puesto a igualdad de ganancia y excluye puntuaciones incompletas', () => {
  const text = [
    'Summ Name,Player,ELO inicial,LP inicial,ELO actual,LP actual,Games',
    'A,Ana,SILVER IV,47,SILVER II,58,47',
    'B,Bea,GOLD IV,0,GOLD II,11,28',
  ].join('\n');
  const ranks = finalTable(text, edition, lookup);
  const sets = [{ edition, ranks, names, games: [] }];
  assert.deepEqual(
    roster(sets).map((p) => p.place),
    ['01', '01']
  );
  ranks.get('b').initial = null;
  assert.equal(roster(sets)[1].place, '—');
});
