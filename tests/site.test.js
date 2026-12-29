import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { editions, selectHome, players } from '../js/config.js';
import { registry } from '../js/core.js';
import { sections, official } from '../js/seasons.js';
import { usesDifferential, differential } from '../js/score.js';
import { metric } from '../js/metrics.js';
import { sheetNumber } from '../js/format.js';
import { weeklySource } from '../js/weekly-data.js';

const root = new URL('../', import.meta.url);
for (const page of ['index.html', 'archive.html']) {
  test(page + ' conserva los controles compartidos y sus rutas relativas', async () => {
    const text = await readFile(new URL(page, root), 'utf8');
    const ids = [...text.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length);
    for (const id of [
      'choose',
      'choices',
      'theme',
      'board',
      'notice',
      'status',
      'content',
      'podium',
      'compact',
      'note',
      'archive',
    ])
      assert.ok(ids.includes(id), id);
    assert.equal(text.includes('data-global'), page === 'archive.html');
    assert.match(text, /<dialog\b/);
    assert.match(text, /type="module"[^>]+js\/challenge\.js/);
    for (const [, path] of text.matchAll(/(?:src|href)="([^"]+)"/g)) {
      assert.ok(!path.startsWith('/'));
      await access(new URL(path, root));
    }
  });
}
test('El registro de ediciones es cronológico y cada alias tiene propietario', () => {
  const ids = editions.map((e) => Number(e.id.slice(1)));
  assert.ok(ids.every((id, i) => Number.isInteger(id) && id > (ids[i - 1] ?? 0)));
  for (const e of editions) registry(e, players);
});
test('La portada prioriza la edición activa y el palmarés espera el cierre oficial', () => {
  const past = { id: 'c4', status: 'closed' },
    active = { id: 'c5', status: 'active' };
  const list = [past, active];
  assert.equal(selectHome(list), active);
  assert.deepEqual(official(list.map((edition) => ({ edition }))), [{ edition: past }]);
  active.status = 'closed';
  assert.equal(selectHome(list), active);
  assert.equal(official(list.map((edition) => ({ edition }))).length, 2);
});
test('La pestaña semanal se activa por fuente y funciona también con copia de cierre', () => {
  const copy = { id: 'c4', weeklyURL: '../data/archive/sc4-weekly.csv', accounts: [] };
  assert.deepEqual(Object.keys(sections(false, copy)).slice(0, 3), [
    'clasificacion',
    'semanal',
    'estadisticas',
  ]);
  assert.equal(weeklySource(copy).rankingsURL, new URL(copy.weeklyURL, new URL('js/', root)).href);
  assert.ok(!sections(true, copy).semanal);
  assert.ok(!sections(false, {}).semanal);
});
test('La puntuación no depende del número de edición', () => {
  assert.ok(usesDifferential({ id: 'c4', rankingFormat: 'points' }));
  assert.ok(usesDifferential({ id: 'c5', adjustment: 0 }));
  assert.ok(!usesDifferential({ id: 'c6', rankingFormat: 'tier' }));
  const initial = { level: 3, div: 1, lp: 45 },
    iron = { level: 0, div: 0, lp: 0 };
  assert.equal(differential(initial, iron, 400).diff, -945);
});
test('Las tasas usan los totales del histórico y respetan la cobertura', () => {
  const p = { summary: { gold: 12000 }, minutes: 40, games: 2, gamesList: [{ gold: 4000, spent: 3 }] };
  assert.equal(metric(p, 'gold', 'Economía', 'game'), 6000);
  assert.equal(metric(p, 'gold', 'Economía', 'minute'), 300);
  assert.equal(metric(p, 'spent', 'Economía', 'minute'), null);
  assert.equal(sheetNumber('12.000,25'), 12000.25);
  assert.equal(sheetNumber(''), null);
  assert.equal(sheetNumber('0'), 0);
});
test('Los diez emblemas locales de rango están en el despliegue', async () => {
  const css = await readFile(new URL('challenge.css', root), 'utf8');
  for (let i = 0; i < 10; i++) {
    const path = 'assets/ranks/' + i + '.webp';
    assert.ok(css.includes(path));
    const file = await readFile(new URL(path, root));
    assert.equal(file.toString('ascii', 8, 12), 'WEBP');
  }
});
