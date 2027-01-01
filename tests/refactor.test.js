import test from 'node:test';
import assert from 'node:assert/strict';
import { profileURL, readHash, viewURL } from '../js/navigation.js';
import { imageSources } from '../js/images.js';

const base = 'https://condal.example/repo/archive.html#trayectoria';

test('La ficha conserva el subdirectorio de Pages y apunta a la edición elegida', () => {
  const link = profileURL('c2', 'iker', true, undefined, base);
  assert.equal(link.href, 'https://condal.example/repo/index.html?sc=c2#clasificacion?ficha=iker');
  assert.equal(profileURL(null, 'iker', false, 'datos', link).hash, '#perfiles?jugador=iker&seccion=datos');
});

test('El histórico conserva acentos y caracteres reservados al compartir filtros', () => {
  const filters = { grupo: 'Visión & oro', unidad: 'CS/min' };
  const url = viewURL(null, 'comparar', filters, base);
  const { route, params } = readHash(url.hash);
  assert.equal(route, 'comparar');
  assert.deepEqual(Object.fromEntries(params), filters);
  assert.equal(url.search, '');
});

test('Las fuentes de imágenes distinguen un recurso ausente y un retrato con espacios', () => {
  assert.deepEqual(imageSources('splash', null), []);
  const [local, riot] = imageSources('splash', 'Lee Sin');
  assert.equal(local, './assets/Lee%20Sin.jpg');
  assert.ok(riot.endsWith('/splash/Lee%20Sin_0.jpg'));
  assert.equal(imageSources('profileicon', 999999, 627).at(-1), './assets/627.png');
});
