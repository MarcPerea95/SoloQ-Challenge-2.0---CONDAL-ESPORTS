// Presentación común de cifras, fechas, duraciones y etiquetas de edición.
export const pct = (n) => (n == null ? 'N/D' : format(n) + ' %');
export const short = (id) => id.replace(/^c/i, 'SC');
export const code = (e) => short(e.id);
// Las tablas llaman a estos formatos cientos de veces en cada actualización.
const numbers = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
const dates = new Intl.DateTimeFormat('es-ES', {
  timeZone: 'Europe/Madrid',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});
export const day = (g) => dates.format(new Date(g.time));
export const duration = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');

export const format = (n) => (n == null ? 'N/D' : typeof n === 'number' ? numbers.format(n) : n);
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
