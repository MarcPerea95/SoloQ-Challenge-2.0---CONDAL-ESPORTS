// Evolución, ganadores y cambios detectados entre actualizaciones de datos.
// Cada punto conserva su partida. Un dato ausente interrumpe el trazo.
export function series(games, key) {
  let wins = 0;
  return games.map((g, i) => {
    if (g.win) wins++;
    if (key === 'win') return (wins * 100) / (i + 1);
    if (!Number.isFinite(g[key])) return null;
    if (key === 'kills') return g.kills;
    return g.seconds > 0 ? (g[key] * 60) / g.seconds : null;
  });
}

// El orden y los empates pertenecen al motor de clasificación. El reloj no proclama ganadores.
export function championsOf(players, closed) {
  // Una ausencia confirmada no bloquea la proclamación. Un resultado pendiente sí.
  if (!closed || players.some((p) => p.place === '—' && !p.didNotPlay)) return [];
  return players.filter((p) => Number(p.place) === 1);
}

export function highlights(previous, current) {
  const events = [];
  for (const p of current) {
    const old = previous.find((q) => q.id === p.id);
    if (!old) continue;
    const before = old.rank,
      after = p.rank;
    if (
      before &&
      !before.starting &&
      after &&
      !after.starting &&
      after.at > before.at &&
      after.level > before.level
    )
      events.push({ kind: 'league', player: p, value: after.level });
    const seen = new Set(old.gamesList.map((g) => g.id));
    const fresh = p.gamesList.filter((g) => !seen.has(g.id));
    const pentas = fresh.reduce((n, g) => n + (g.pentas ?? 0), 0);
    if (pentas > 0) events.push({ kind: 'penta', player: p, value: pentas });
    // Evitamos estrenar un récord a partir de una primera muestra o una cobertura parcial.
    if (
      !old.gamesList.length ||
      !fresh.length ||
      p.gamesList.some((g) => g.kills == null) ||
      old.gamesList.some((g) => g.kills == null)
    )
      continue;
    const best = old.gamesList.reduce((n, g) => Math.max(n, g.kills), 0);
    const next = fresh.reduce((n, g) => Math.max(n, g.kills), 0);
    if (next > best) events.push({ kind: 'record', player: p, value: next });
  }
  return events;
}

// El máximo de grupo exige cobertura completa. Los empates conservan a todos los autores.
export function groupRecords(players) {
  const games = players.flatMap(p => p.gamesList);
  if (!games.length || games.some(g => !Number.isFinite(g.kills))) return [];
  const best = games.reduce((n, g) => Math.max(n, g.kills), 0);
  return best ? players.filter(p => p.gamesList.some(g => g.kills === best))
    .map(player => ({ kind: 'group', player, value: best })) : [];
}

export function completeReading(previous, current) {
  // Si faltan partidas ya leídas, esperar a que vuelva la hoja completa.
  if (!previous.length || previous.length !== current.length) return false;
  for (const p of previous) {
    const next = current.find(q => q.id === p.id);
    if (!next) return false;
    const ids = new Set(next.gamesList.map(g => g.id));
    if (p.gamesList.some(g => !ids.has(g.id))) return false;
  }
  return true;
}

export function bulletin(previous, current) {
  if (!completeReading(previous, current)) return [];
  const personal = highlights(previous, current);
  const old = groupRecords(previous);
  const records = groupRecords(current).filter(r => old.length && r.value > old[0].value);
  const before = championsOf(previous, true), after = championsOf(current, true);
  const leader = [];
  if (before.length && after.length && after.every(p => p.rank && !p.rank.starting) &&
      current.some(p => p.rank?.at > previous.find(q => q.id === p.id).rank?.at)) {
    const changed = before.length !== after.length || after.some(p => !before.some(q => q.id === p.id));
    if (changed) for (const player of after)
      leader.push({kind: after.length > 1 ? 'tie' : 'leader', player, value: player.diff});
  }
  // Una misma partida que supera ambos máximos se anuncia una sola vez.
  return [...leader, ...records, ...personal.filter(e =>
    e.kind !== 'record' || !records.some(r => r.player.id === e.player.id))];
}
