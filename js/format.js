// Presentación común de cifras, fechas, duraciones y etiquetas de edición.
export const pct = (n) => (n == null ? 'N/D' : format(n) + ' %');
export const short = (id) => id.replace(/^c/i, 'SC');
export const code = (e) => short(e.id);
export const day = (g) =>
  new Date(g.time).toLocaleDateString('es-ES', {
    timeZone: 'Europe/Madrid',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
export const duration = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');

export const format = (n) =>
  n == null
    ? 'N/D'
    : typeof n === 'number'
      ? n.toLocaleString('es-ES', { maximumFractionDigits: 2 })
      : n;
export function signed(value) {
  return value == null ? '—' : (value > 0 ? '+' : '') + format(value);
}

// Las hojas de acumulados usan el punto para miles y la coma para decimales.
export function sheetNumber(s) {
  if (!s || !/^\d+(?:\.\d{3})*(?:,\d+)?$/.test(s)) return null;
  const n = Number(s.replaceAll('.', '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

export const normalizedName = (s) => s.trim().normalize('NFC').toLowerCase();
