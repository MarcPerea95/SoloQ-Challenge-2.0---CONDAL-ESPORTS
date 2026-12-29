// Cada actualización se calcula desde el reloj para evitar desfases tras una pestaña suspendida.
export function countdown(edition, now = Date.now()) {
  const start = Date.parse(edition.start),
    end = Date.parse(edition.endExclusive);
  if (edition.status === 'closed') return { label: 'Finalizado' };
  if (now >= end) return { label: 'Cierre en revisión' };
  const upcoming = now < start;
  const seconds = Math.ceil(((upcoming ? start : end) - now) / 1000);
  return {
    label: upcoming ? 'Empieza en' : 'Termina en',
    parts: [
      Math.floor(seconds / 86400),
      Math.floor(seconds / 3600) % 24,
      Math.floor(seconds / 60) % 60,
      seconds % 60,
    ],
  };
}
