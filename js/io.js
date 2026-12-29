// Entrada de CSV para las fuentes de Google Sheets y los archivos locales.
import { tiers, divisions } from './score.js';
import { normalize, registry, ranks } from './core.js';

// Respeta comas, saltos y comillas escapadas dentro de un campo.
export function matrix(text) {
  const rows = [];
  let row = [],
    field = '',
    quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        field += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && (c === ',' || c === '\n')) {
      row.push(field.trim());
      field = '';
      if (c === '\n') {
        rows.push(row);
        row = [];
      }
    } else field += c;
  }
  if (quoted) throw Error('CSV incompleto');
  if (field || row.length) rows.push([...row, field.trim()]);
  return rows;
}

// Las tablas simples necesitan una cabecera única por columna.
export function parse(text) {
  const rows = matrix(text);
  const headers = rows.shift() ?? [];
  if (headers.length < 2 || new Set(headers).size !== headers.length)
    throw Error('Cabeceras no válidas');
  return rows
    .filter((r) => r.some(Boolean))
    .map((r) => {
      if (r.length !== headers.length) throw Error('Fila CSV incompleta');
      return Object.fromEntries(headers.map((h, i) => [h, r[i]]));
    });
}

// Comprueba el estado HTTP y detecta páginas de error que llegan con código 200.
export async function csv(url, reader = parse, signal = AbortSignal.timeout(15000)) {
  if (!url) return [];
  const response = await fetch(url, { cache: 'no-store', signal });
  if (!response.ok) throw Error('HTTP ' + response.status);
  const body = await response.text();
  if (body.trim().startsWith('<')) throw Error('Se esperaba un CSV público');
  return reader(body);
}

// Solo calculamos una huella por cuenta. Nunca asociamos un PUUID desconocido por nick.
export async function linkAccounts(rows, edition) {
  const known = new Map(
    edition.accounts.filter((a) => a.puuidHash).map((a) => [a.puuidHash, a.accountId])
  );
  if (!known.size) return rows;
  const ids = new Map();
  for (const id of new Set(rows.map((r) => r.puuid).filter(Boolean))) {
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(id));
    const hash = Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
    ids.set(id, known.get(hash));
  }
  return rows.map((r) => {
    if (!r.puuid) return r;
    const id = ids.get(r.puuid);
    return { ...r, accountId: id && (!r.accountId || r.accountId === id) ? id : '!unknown' };
  });
}

// Ranking contiene varias tablas en paralelo. Solo la primera establece el resultado.
export function finalTable(text, edition, identify) {
  const rows = matrix(text);
  const start = rows.findIndex((r) => r.includes('Summ Name'));
  if (start < 0) throw Error('Falta el encabezado del ranking');
  const h = rows[start],
    points = edition.rankingFormat === 'points';

  const result = new Map();
  for (const row of rows.slice(start + 1)) {
    const get = (label) => row[h.indexOf(label)] ?? '';
    if (!get('Summ Name')) break;
    const a = identify({ Player: get('Player') });
    const readRank = (tierKey, lpKey) => {
      const [tier, division] = get(tierKey).toUpperCase().split(/\s+/);
      const level = tiers.indexOf(tier),
        div = level >= 7 ? 0 : divisions.indexOf(division);
      const lp = get(lpKey);
      if (level < 0 || div < 0 || !/^\d+$/.test(lp)) return null;
      return { level, div, lp: Number(lp) };
    };
    const final = points ? readRank('ELO actual', 'LP actual') : readRank('ELO', 'LP');
    if (!a || result.has(a.playerId) || !final || !/^\d+$/.test(get('Games')))
      throw Error('Ranking incompleto');
    // La columna de puntuación de la hoja es opcional. Se calcula desde los dos rangos.
    result.set(a.playerId, {
      ...final,
      edition: edition.id,
      officialGames: Number(get('Games')),
      initial: points ? readRank('ELO inicial', 'LP inicial') : null,
    });
  }
  if (result.size !== new Set(edition.accounts.map((a) => a.playerId)).size)
    throw Error('Faltan clasificados');
  return result;
}

// Un fallo de rangos no debe ocultar las estadísticas de las partidas.
export async function load(e, players) {
  const identify = registry(e, players);
  const reader = e.rankingFormat ? (text) => finalTable(text, e, identify) : parse;
  const [matches, snapshots] = await Promise.all([
    csv(e.matches),
    csv(e.ranks, reader).catch(() => null),
  ]);
  const result = normalize(await linkAccounts(matches, e), e, identify);
  if (matches.length && !result.games.length && result.issues.length)
    throw Error('Ninguna fila válida. Revisa fechas y cuentas.');
  return {
    ...result,
    edition: e,
    ranks: e.rankingFormat ? (snapshots ?? new Map()) : ranks(snapshots ?? [], identify, e),
    rankError: snapshots === null,
  };
}
