// Los filtros se guardan tras el hash. Así ?sc=cN sigue identificando la edición en Pages.
export function readHash(hash) {
  const [route, query] = hash.replace(/^#/, '').split('?', 2);
  return { route, params: new URLSearchParams(query) };
}

export function viewHash(route, selection = {}) {
  const query = new URLSearchParams(selection).toString();
  return '#' + route + (query ? '?' + query : '');
}

export function viewURL(editionId, route, selection, base = location.href) {
  const url = new URL(editionId ? 'index.html' : 'archive.html', base);
  if (editionId) url.searchParams.set('sc', editionId);
  if (route) url.hash = viewHash(route, selection);
  return url;
}

export function profileURL(editionId, playerId, popup, section, base) {
  const route = popup ? (editionId ? 'clasificacion' : 'resumen') : 'perfiles';
  const selection = popup ? { ficha: playerId } : { jugador: playerId };
  if (!popup && section) selection.seccion = section;
  return viewURL(editionId, route, selection, base);
}
