import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { archive, current } from './editions.js';
import { backupIcon } from '../js/config.js';
import { dataset, eventsFor, roster } from '../js/seasons.js';

test('SC1 y SC2 funcionan con los CSV incluidos, sin Google Sheets', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    const local = new URL(url);
    assert.equal(local.protocol, 'file:');
    return new Response(await readFile(local));
  });
  const sets = await Promise.all(archive.map(dataset));
  assert.deepEqual(
    sets.map((s) => s.games.length),
    [556, 292]
  );
  assert.deepEqual(
    sets.map((s) => s.remakes),
    [15, 5]
  );
  for (const s of sets) {
    assert.equal(s.ranks.size, 7);
    assert.equal(s.issues.length, 0);
    assert.equal(roster([s])[0].name, s.edition.id === 'c1' ? 'Laion' : 'Iker');
  }
  // Secuencias de izquierda a derecha, con la última partida al final.
  const form = (set) => Object.fromEntries(roster([set]).map((p) => [p.id, p.recent.join('')]));
  assert.deepEqual(form(sets[0]), {
    dugun: 'DVDVV',
    laion: 'VVDDV',
    juanjo: 'VVVDD',
    marc: 'DVDDD',
    sito: 'DDDDD',
    laia: 'VVDVD',
    iker: 'DVDDD',
  });
  assert.deepEqual(form(sets[1]), {
    iker: 'DDVDD',
    dugun: 'VDDDV',
    marc: 'DDVVV',
    maki: 'VDVVV',
    laion: 'DDDDV',
    sito: 'VDDDD',
    juanjo: '',
  });
  for (const set of sets) assert.deepEqual(form(set), form({ ...set, games: [...set.games].reverse() }));
  assert.equal(roster(sets, true).length, 8);
  const events = await eventsFor(sets[1]);
  assert.equal(events.length, 3228);
  assert.equal(events.filter((e) => e.type === 'KILL').length, 1508);
});

test('El histórico separa propietarios, ediciones y nombres presentes solo en Ranking', async (t) => {
  const { official } = await import('../js/seasons.js');
  t.mock.method(globalThis, 'fetch', async (url) => new Response(await readFile(new URL(url))));
  const sets = await Promise.all(archive.map(dataset));
  const history = roster(official([...sets, { edition: current }]), true);
  const expected = {
    iker: [139, 'Makinoide#SPAIN', 'Raeijin#EUW'],
    dugun: [166, 'Dugunsito#LGA', 'Käsilllas#EUW'],
    laion: [121, 'BarbAhridaddy#SPAIN', 'Laionsito#EUW'],
    sito: [101, 'Perro Sanchez#GEY', 'MrMai#PRO'],
    marc: [158, 'FableD0t#EUW', 'FableDot#EUW'],
    maki: [81, 'Maki#14030'],
    juanjo: [49, 'JuanchoCasalobas#BRO'],
    laia: [33, 'JustRakan#koala'],
  };
  assert.equal(history.length, 8);
  for (const p of history) {
    const [games, ...names] = expected[p.id];
    assert.equal(p.games, games);
    assert.deepEqual(p.accounts, new Set(names));
  }
  assert.equal(
    roster([sets[1]])
      .find((p) => p.id === 'juanjo')
      .accounts.has('Overhaul#BRO'),
    true
  );
  const owners = new Map();
  for (const edition of [...archive, current])
    for (const a of edition.accounts) {
      if (a.rankingOnly) continue;
      assert.match(a.puuidHash, /^[a-f0-9]{64}$/);
      if (owners.has(a.puuidHash)) assert.equal(owners.get(a.puuidHash), a.playerId);
      owners.set(a.puuidHash, a.playerId);
    }
  assert.equal(owners.size, 18);
});

test('Los iconos siguen al jugador en cada edición y en el histórico', async (t) => {
  const icons = new Map(current.accounts.map((a) => [a.playerId, a.profileIconId]));
  icons.set('juanjo', 2);
  assert.equal(icons.size, 10);
  const reserves = [...icons.keys()].map(backupIcon);
  assert.equal(new Set(reserves).size, 10);
  for (const id of reserves) await readFile(new URL('../assets/' + id + '.png', import.meta.url));
  t.mock.method(globalThis, 'fetch', async (url) => new Response(await readFile(new URL(url))));
  const sets = await Promise.all(archive.map(dataset));
  for (const group of [[sets[0]], [sets[1]], sets]) {
    for (const p of roster(group, group.length > 1)) {
      assert.ok(Number.isInteger(p.icon));
      assert.equal(p.icon, icons.get(p.id));
    }
  }
});

test('SC2 real conserva el podio, los siete diferenciales y el jugador sin partidas', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => new Response(await readFile(new URL(url))));
  const sc2 = await dataset(archive.find((e) => e.id === 'c2'));
  const list = roster([sc2]);
  assert.deepEqual(
    list.map((p) => [p.id, p.previous, p.now, p.diff]),
    [
      ['iker', 847, 1058, 211],
      ['laion', 2375, 2544, 169],
      ['dugun', 2033, 2182, 149],
      ['maki', 1778, 1876, 98],
      ['sito', 2028, 2122, 94],
      ['marc', 1113, 1062, -51],
      ['juanjo', 1044, 1044, 0],
    ]
  );
  assert.equal(list[6].games, 0);
  assert.deepEqual(list.map((p) => p.place), ['01', '02', '03', '04', '05', '06', '—']);
  const { championsOf } = await import('../js/highlights.js');
  assert.deepEqual(
    championsOf(list, true).map((p) => p.id),
    ['iker']
  );
});
