import { brand, editionHall } from './stories.js';
import { shareTools } from './share.js?v=3.7.0';
import { championPanel } from './matchups.js?v=3.4.1';
import { groups, metric } from './metrics.js';
// Controlador de ambas páginas. El atributo data-global activa el histórico.
import { csv } from './io.js';
import {
  $,
  el,
  box,
  action,
  selector,
  cards,
  grid,
  champ,
  rankLabel,
  diffBadge,
  art,
  leagueNames,
} from './ui.js';
import { format, code, short, day, pct, signed, duration } from './format.js';
import { motionEnabled, play, sparks, unfold, installMotion, present } from './motion.js';
import { champions } from './catalog.js';
import { byChampion, roster, matchOrder, sections, dataset } from './seasons.js?v=3.7.2';
import { historyPicks, totals, phase, applyHistory, readHistory } from './history.js';
import { championsOf, bulletin, groupRecords, completeReading } from './highlights.js?v=3.7.0';
import { usesDifferential } from './score.js';
import { stats } from './core.js';
import { draw, statFilters } from './board.js';
import { createProfile } from './profile.js?v=3.7.2';
import { combatMap } from './map.js';
import { trophies, hallOfFame, historyCompare } from './hall.js?v=3.7.1';
import { players, historyURL, refreshMs, backupIcon, editions, current as home } from './config.js';
import { countdown } from './timer.js';
let aggregate = null,
  lastRead = 0,
  lastSignature = '';
const params = new URLSearchParams(location.search);
const globalPage = document.body.hasAttribute('data-global');
const current = globalPage ? home : (editions.find((e) => e.id === params.get('sc')) ?? home);
const useDiff = !globalPage && usesDifferential(current);
const rawPoints = !globalPage && current.rankingFormat === 'points';
const rankCaption = current.status === 'closed' ? 'Rango final' : 'Rango actual';
let sets = [],
  games = [],
  revision = 0,
  compact = false;
const content = $('#content');
const dialog = $('dialog');
let errorsLoading = false;
let standings = [];

// Actualiza solo las cifras del reloj que cambian.
function tick() {
  if (document.hidden) return;
  const { label, parts } = countdown(current);
  const phase = $('#phase'),
    clock = $('#clock');
  if (phase.textContent !== label) phase.textContent = label;
  if (!parts) {
    if (clock.firstChild) clock.replaceChildren();
    return;
  }
  // Conservamos los nodos y el ancho reservado. Solo cambia la cifra necesaria.
  const digits = clock.querySelectorAll('b');
  parts.forEach((value, i) => {
    const text = String(value).padStart(2, '0');
    if (!digits[i]) {
      if (i) clock.append(el('u', ':'));
      clock.append(box('', el('b', text), el('span', ['d', 'h', 'm', 's'][i])));
    } else if (digits[i].textContent !== text) {
      digits[i].textContent = text;
      if (motionEnabled() && clockVisible && !dialog.open)
        play(
          digits[i],
          [
            { opacity: 0.52, transform: 'translateY(-5px)' },
            { opacity: 1, transform: 'none' },
          ],
          'shift'
        );
    }
  });
}
let clockVisible = false;

const { quick: profile, full, selectProfile } = createProfile({
  openFull: () => go('perfiles'),
  dialog,
  identity,
  current,
  globalPage,
  useDiff,
  rawPoints,
  rankCaption,
  getEditions: () => sets.map(set => set.edition),
  getStandings: () => standings,
  comparePlayers: (a, b) => {
    leftId = a;
    rightId = b;
    go('comparar');
  },
});
// La misma identidad abre la ficha desde tablas, comparativas y podios.
function identity(p, tag = 'button') {
  const id = el(tag, '', 'id');
  const fallback = backupIcon(p.id);
  const icon = /^\d+$/.test(String(p.icon)) ? p.icon : fallback;
  id.append(art('profileicon', icon, p.name, fallback), el('span', p.name));
  if (tag === 'button') id.onclick = () => profile(p);
  return id;
}
// Las posiciones sin puntuación confirmada quedan fuera del podio.
function podium(people) {
  const podium = $('#podium');
  const top = people.filter((p) => p.place !== '—').slice(0, 3);
  podium.className = ['', 'one', 'two', 'three'][top.length];
  podium.replaceChildren();
  $('#compact').hidden = !top.length;
  for (const p of top) {
    const hero = el('button', '', 'hero');
    if (p.pool.length) hero.append(art('splash', p.pool[0], p.pool[0]));
    const copy = el('div', '', 'copy');
    const position = el('div', p.place, 'num');
    if (useDiff) position.append(diffBadge(p));
    copy.append(position, el('div', p.name, 'nick'), rankLabel(p.rank).toUpperCase());
    hero.append(copy, el('span', '', 'edgeLight'));
    if (current.status === 'closed' && Number(p.place) === 1)
      hero.append(el('span', '✦ Primer puesto · ' + code(current), 'laurel'));
    hero.onclick = () => profile(p);
    podium.append(hero);
  }
}
let lastSnapshot = null, news = [], freshNews = false;
const titles = {
  league: 'Ascenso de liga', penta: 'Pentakill', record: 'Récord personal',
  group: 'Récord de la edición', leader: 'Nuevo líder', tie: 'Liderato compartido'
};

// Guardar referencias por ID permite abrir la ficha más reciente, incluso en un hito anterior.
function showMoments(items) {
  const rail = box('momentRail');
  const archive = current.status === 'closed';
  const details = el('details', '', 'broadcastFeed');
  details.open = !archive;
  details.append(el('summary', archive ? 'Momentos de la edición' : 'Últimos hitos · Esta sesión'));
  for (const { kind, id, value, stamp } of items) {
    const p = standings.find(q => q.id === id);
    if (!p) continue;
    const label = kind === 'league' ? leagueNames[value] : kind === 'penta' ? '× ' + value :
      ['leader', 'tie'].includes(kind) ? signed(value) + ' pts' : value + ' asesinatos en una partida';
    const item = box('moment', el('small', titles[kind]), identity(p), el('b', label));
    if (stamp) item.append(el('span', stamp, 'hint'));
    item.dataset.kind = kind;
    rail.append(item);
  }
  if (!archive) rail.append(action('Borrar hitos', () => { details.remove(); news = []; }));
  details.append(rail);
  content.prepend(details);
  if (!freshNews || archive) return;
  freshNews = false;
  rail.setAttribute('role', 'status');
  const lead = ['leader', 'tie'].includes(items[0].kind);
  const target = lead && !$('#podium').hidden ? $('#podium') : rail;
  play(rail.firstElementChild, [
    { opacity:0, transform:'translateX(-22px)' }, { opacity:1, transform:'none' }
  ], 'sweep');
  if (lead) play(target, [
    { transform:'scale(.97)' }, { transform:'scale(1.012)', offset:.65 }, { transform:'none' }
  ], 'sweep');
  sparks(target, 24, 50);
}
// El reconocimiento final admite varios ganadores si empatan.
function ceremony() {
  const winners = championsOf(standings, current.status === 'closed' && !errorsLoading);
  if (!winners.length) return;
  content.querySelector('.finalStage')?.remove();
  const panel = box('finalStage');
  const seal = el('div', '', 'finalSeal');
  seal.innerHTML =
    '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 10H46V21Q46 36 32 41Q18 36 18 21Z M18 14H7Q7 31 21 31 M46 14H57Q57 31 43 31 M32 41V49M22 50H42L46 55H18Z"/><path fill="currentColor" stroke="none" d="M32 15L38 23L32 32L26 23Z"/></svg>';
  seal.setAttribute('aria-hidden', 'true');
  const names = box('finalNames');
  for (const p of winners) names.append(identity(p));
  const result = rawPoints
    ? signed(winners[0].diff) + ' LP · ' + rankLabel(winners[0].rank)
    : useDiff
      ? signed(winners[0].diff) + ' puntos'
      : rankLabel(winners[0].rank);
  const copy = box(
    'finalCopy',
    el(
      'small',
      code(current) + ' · ' + (winners.length > 1 ? 'Primer puesto compartido' : 'Campeón de la edición')
    ),
    names,
    el('div', result + ' · ' + games.length + ' participaciones')
  );
  const replay = action(
    '↻ Repetir',
    () => {
      unfold(copy);
      if (motionEnabled())
        play(
          seal,
          [
            { opacity: 0, transform: 'rotate(-45deg) scale(.5)' },
            { opacity: 1, transform: 'rotate(45deg)' },
          ],
          'sweep'
        );
      sparks(panel, 19, 48);
    },
    'action'
  );
  panel.append(seal, copy, replay);
  content.prepend(panel);
  sparks(panel, 19, 48);
}
function showStage() {
  if (current.status === 'closed' && !errorsLoading) {
    const records = groupRecords(standings).map(r => ({ ...r, id: r.player.id }));
    const pentas = standings.flatMap(p => p.gamesList.filter(g => g.pentas > 0)
      .map(g => ({ kind: 'penta', id: p.id, value: g.pentas, stamp: day(g) })));
    if (records.length || pentas.length) showMoments([...records, ...pentas]);
  } else if (news.length) showMoments(news);
  ceremony();
}
function matches(rows) {
  return grid(
    ['Fecha', 'Jugador', 'Campeón', 'Resultado', 'K / D / A', 'Duración'],
    rows.map((g) => [
      day(g),
      identity(standings.find((p) => p.id === g.player)),
      g.champion ? champ(champions[g.champion] || 'ID ' + g.champion) : 'N/D',
      el('b', g.win ? 'Victoria' : 'Derrota', g.win ? 'positive' : 'negative'),
      [g.kills, g.deaths, g.assists].map(format).join(' / '),
      duration(g.seconds),
    ])
  );
}
function champsView(picks) {
  return grid(
    ['Campeón', 'Partidas', 'V / D', 'Winrate', 'KDA', 'Daño/min'],
    picks.map((c) => [
      champ(c.name),
      c.games,
      c.wins + ' / ' + c.losses,
      pct(c.wr),
      format(c.kda),
      format(c.dpm),
    ])
  );
}
// El resumen histórico utiliza el total de la hoja agregada cuando está disponible.
function summaryStats() {
  const s = aggregate ? totals(aggregate) : stats(games);
  return cards([
    ['Participaciones', s.games],
    ['Victorias', s.wins],
    ['Winrate', pct(s.wr)],
    ['Campeones', aggregate ? historyPicks(aggregate).length : byChampion(games).length],
    ['Asesinatos', s.kills],
    [
      'Duración media',
      aggregate
        ? s.minutes
          ? duration(Math.round((s.minutes * 60) / s.games))
          : null
        : s.games
          ? duration(Math.round(games.reduce((a, g) => a + g.seconds, 0) / s.games))
          : null,
    ],
  ]);
}
let leftId, rightId;
// Mantener el criterio al sustituir uno de los dos jugadores.
let comparisonGroup = 'Resumen', comparisonUnit = 'game';
// El selector reutiliza los mismos indicadores que las fichas.
function versus() {
  if (standings.length < 2) return content.append(el('p', 'Se necesitan dos participantes.'));
  let a = standings.find((p) => p.id === leftId) ?? standings[0];
  let b = standings.find((p) => p.id === rightId && p !== a) ?? standings.find((p) => p !== a);
  const choose = (p, other, isLeft) =>
    selector(
      isLeft ? 'Primer jugador' : 'Segundo jugador',
      standings.filter((q) => q !== other).map((q) => [q.id, q.name]),
      p.id,
      (id) => {
        leftId = isLeft ? id : a.id;
        rightId = isLeft ? b.id : id;
        render();
      }
    );
  const matrix = box(
    'versus',
    box('duelHead', choose(a, b, true), el('b', 'VS'), choose(b, a, false)),
    box('duelHead', identity(a), '', identity(b))
  );
  const players = [a, b];
  const result = box('comparisonResult');
  const units = selector('Unidad de comparación',
    [['game', 'Por partida'], ['minute', 'Por minuto'], ['total', 'Totales']],
    comparisonUnit, value => { comparisonUnit = value; paint(); });
  const categories = selector('Categoría de comparación',
    Object.keys(groups).map(name => [name, name]), comparisonGroup,
    value => { comparisonGroup = value; paint(); });
  matrix.append(shareTools(players, globalPage ? null : current, () => ({
    a: a.id, b: b.id, grupo: comparisonGroup, unidad: comparisonUnit
  })));
  matrix.append(box('comparisonControls', categories, units), result);

  function row(title, values, showBars = true) {
    const line = box('duelRow', box('duelHead',
      el('b', format(values[0])), el('span', title), el('b', format(values[1]))));
    // No equiparar valores ausentes con cero ni dibujar barras negativas para los LP.
    if (showBars && values.every(Number.isFinite)) {
      const max = Math.max(...values) || 1;
      line.append(box('bars', ...values.map(value => {
        const bar = el('i');
        bar.style.width = value / max * 100 + '%';
        return box('track', bar);
      })));
    }
    result.append(line);
  }

  function paint() {
    result.replaceChildren();
    units.hidden = comparisonGroup === 'Resumen';
    if (units.hidden) {
      if (useDiff) row('Puntuación', players.map(p => signed(p.diff)), false);
      for (const [key, label] of [
        ['games', 'Partidas'], ['w', 'Victorias'], ['l', 'Derrotas'],
        ['wr', 'Winrate (%)'], ['kda', 'KDA'], ['dpm', 'Daño/min'],
        ['csm', 'CS/min'], ['avgVision', 'Visión/partida'],
        ['kills', 'Asesinatos'], ['deaths', 'Muertes'], ['assists', 'Asistencias']
      ]) row(label, players.map(p => p[key]));
      row('Oro/min', players.map(p => metric(p, 'gold', 'Economía', 'minute')));
      row('Campeones distintos', players.map(p => p.games ? p.picks.length : null));
      row('Uso del principal (%)', players.map(p => p.games && p.picks.length
        ? 100 * p.picks[0].games / p.games : null));
      // El motor descarta las secuencias cuya cronología no es fiable.
      row('Partidas < 20 min (%)', players.map(p => p.games && p.games === p.gamesList.length
        ? 100 * p.gamesList.filter(g => g.seconds < 1200).length / p.games : null));
      row('Racha de victorias', players.map(p => {
        if (!p.hasStreakData || p.games !== p.gamesList.length) return null;
        return p.records.length ? p.records[0].best + ' · ' + p.records.map(r => short(r.edition)).join(' / ') : 0;
      }), false);
      row('Más jugado', players.map(p => p.pool[0] ?? null), false);
      return;
    }
    for (const [label, key] of Object.entries(groups[comparisonGroup])) {
      row(label, players.map(p => metric(p, key, comparisonGroup, comparisonUnit)));
    }
    result.append(el('p', 'Las barras muestran cantidades. N/D indica cobertura insuficiente.', 'hint'));
  }
  paint();
  content.append(matrix);
}
// Los filtros de partidas se aplican antes de paginar.
function historyList() {
  let who = '',
    result = '',
    page = 0;
  const target = box('list');
  function update() {
    const rows = games
      .filter((g) => (!who || g.player === who) && (!result || (g.win ? 'V' : 'D') === result))
      .sort((a, b) => matchOrder(b, a));
    const prev = action('Anterior', () => {
        page--;
        update();
      }),
      next = action('Siguiente', () => {
        page++;
        update();
      });
    prev.disabled = !page;
    next.disabled = (page + 1) * 15 >= rows.length;
    target.replaceChildren(
      matches(rows.slice(page * 15, page * 15 + 15)),
      box(
        'pager',
        prev,
        rows.length ? 'Página ' + (page + 1) + ' de ' + Math.ceil(rows.length / 15) : '0 partidas',
        next
      )
    );
  }
  content.append(
    box(
      'filters',
      selector(
        'Jugador',
        [['', 'Todos los jugadores'], ...standings.map((p) => [p.id, p.name])],
        '',
        (v) => {
          who = v;
          page = 0;
          update();
        }
      ),
      selector(
        'Resultado',
        [
          ['', 'Todos los resultados'],
          ['V', 'Victorias'],
          ['D', 'Derrotas'],
        ],
        '',
        (v) => {
          result = v;
          page = 0;
          update();
        }
      )
    ),
    target
  );
  update();
}
const routes = sections(globalPage, current);
// Carga el gráfico bajo demanda y descarta el resultado si se cambia de pestaña.
async function weeklyView() {
  const target = box('weeklyTarget');
  content.append(target);
  try {
    // El resto de pestañas no descarga el gráfico ni solicita Rankings.
    const { mountWeekly } = await import('./weekly.js?v=3.6.1');
    if (target.isConnected) mountWeekly(target, current);
  } catch {
    if (target.isConnected)
      target.append(el('p', 'No se pudo cargar la vista semanal. Recarga la página.', 'hint'));
  }
}
const defaultRoute = Object.keys(routes)[0];
const activeRoute = () => {
  const key = location.hash.slice(1).split('?')[0];
  return Object.hasOwn(routes, key) ? key : defaultRoute;
};
// Consumir la selección una vez. Una actualización de Sheets no debe reabrir la ficha.
function readShare() {
  if (activeRoute() === 'trayectoria') return;
  if (globalPage && !lastSignature) return; // Esperar al agregado o al respaldo definitivo.
  const params = new URLSearchParams(location.hash.split('?')[1]);
  if (!params.size || !standings.length) return;
  const find = key => standings.find(p => p.id === params.get(key));
  const a = find('a'), b = find('b'), player = find('ficha');
  const route = activeRoute();
  history.replaceState(history.state, '', '#' + route);
  if (route === 'perfiles' && params.has('jugador')) {
    const target = find('jugador');
    if (target) selectProfile(target.id, params.get('seccion'));
    else $('#notice').textContent = 'El jugador solicitado no está disponible en esta edición.';
  } else if (route === 'comparar' && a && b && a !== b) {
    leftId = a.id;
    rightId = b.id;
    const group = params.get('grupo'), unit = params.get('unidad');
    comparisonGroup = Object.hasOwn(groups, group) ? group : 'Resumen';
    comparisonUnit = ['game', 'minute', 'total'].includes(unit) ? unit : 'game';
  } else if (player) {
    queueMicrotask(() => { if (activeRoute() === route) profile(player); });
  } else {
    $('#notice').textContent = 'Selección no disponible en esta edición.';
  }
}
function go(route) {
  if (route !== activeRoute()) location.hash = route;
  else render();
}
// Al cambiar de torneo se conserva la pestaña solo si existe en destino.
function editionURL(e) {
  const u = new URL('index.html', location.href);
  u.searchParams.set('sc', e.id);
  if (!globalPage && Object.hasOwn(sections(false, e), activeRoute())) u.hash = activeRoute();
  return u.href;
}
let lastRoute, prizeScope = '';
// El hash selecciona un panel y determina si se necesita la tabla principal.
function render() {
  // Un veterano o debutante puede faltar en el archivo provisional.
  if (globalPage && !lastSignature && activeRoute() === 'perfiles' && location.hash.includes('jugador=')) {
    content.replaceChildren(el('p', 'Cargando perfil…', 'hint'));
    return;
  }
  readShare();
  const route = activeRoute();
  // Una actualización de datos en la misma sección no debe distraer al lector.
  if (route !== lastRoute && motionEnabled()) {
    requestAnimationFrame(() => {
      if (activeRoute() === route) present(content);
    });
  }
  lastRoute = route;
  if (route === 'semanal' && content.querySelector('.weeklyTarget')) return;
  const restorePrizeFocus = document.activeElement?.classList.contains('prizeHalf');
  content.replaceChildren();
  for (const a of document.querySelectorAll('nav a')) {
    if (a.hash === '#' + (route === 'curiosidades' ? 'trofeos' : route)) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  const main = route === 'clasificacion';
  $('#compact').hidden = !main || !$('#podium').children.length;
  $('#podium').hidden = !main || compact || !$('#podium').children.length;
  $('#board').hidden = true;
  if (route === 'semanal') return weeklyView();
  const context = { sets, aggregate, editionURL, content, standings, identity, current, globalPage };
  if (globalPage && route === 'trayectoria') {
    const host = box('career');
    content.append(host);
    return import('./career.js?v=3.7.2').then(({ career }) => {
      if (host.isConnected) career(host, sets, aggregate);
    }).catch(() => { host.textContent = 'No se pudo cargar la trayectoria.'; });
  }
  if (route === 'ediciones') return historyCompare(context);
  if (globalPage && route === 'fama') return hallOfFame(context);
  if (route === 'fama') return editionHall(context);
  if (route === 'trofeos' || route === 'curiosidades') {
    trophies({ ...context, route, go, changeScope: id => { prizeScope = id; } }, prizeScope);
    if (restorePrizeFocus) content.querySelector('.prizeHalf[aria-pressed=true]').focus({ preventScroll: true });
    return;
  }
  if (!standings.length) {
    content.append(el('p', 'No hay participantes disponibles.', 'empty'));
    return;
  }
  if (route === 'perfiles') return full(content);
  if (main || route === 'estadisticas' || route === 'resumen') {
    const analytics = route === 'estadisticas';
    const drawTable = () => draw({ analytics, globalPage, standings, useDiff, rankCaption, identity });
    if (!main) content.append(summaryStats());
    if (analytics) content.append(statFilters(drawTable));
    if (main && useDiff) {
      const info = el('details', '', 'scoreRule');
      info.append(
        el('summary', '¿Cómo se calcula la puntuación?'),
        el(
          'p',
          rawPoints
            ? 'Puntuación = LP finales − LP iniciales. Cada división equivale a 100 LP. Gana quien más LP gana durante el torneo. Los empates comparten puesto.'
            : 'Puntuación = LP actuales − (LP de la temporada anterior − ' +
                current.adjustment +
                '). Gana quien tenga más puntos. Los empates comparten puesto.'
        ),
        el(
          'p',
          'Abre la ficha de un jugador para ver su cálculo. El guion indica que falta algún rango.'
        )
      );
      content.append(info);
    }
    if (main) showStage();
    if (main && !games.length && !errorsLoading)
      content.append(
        el(
          'p',
          standings.length + ' participantes confirmados · Sin partidas válidas de esta edición.',
          'hint'
        )
      );
    if (globalPage) content.append(el('p', 'Jugadores ordenados por su mejor rango de cierre.', 'hint'));
    if (globalPage || current.status === 'closed') {
      const rule =
        globalPage || useDiff || analytics ? '' : 'Orden por rango, división y LP de cierre. ';
      content.append(
        el(
          'p',
          aggregate
            ? totals(aggregate).games + ' participaciones en la hoja histórica.'
            : rule + games.length + ' partidas válidas.',
          'hint'
        )
      );
      if (main && sets[0]?.ranks.size) {
        const diff = standings.filter(
          (p) => p.rank?.officialGames != null && p.rank.officialGames !== p.games
        );
        if (diff.length) {
          const note = el('details', '', 'hint');
          note.append(
            el('summary', 'Diferencias con Ranking · ' + diff.length + ' jugadores'),
            el(
              'p',
              'Se conservan los puestos oficiales. Las estadísticas se calculan con las partidas válidas de DATA.'
            ),
            grid(
              ['Jugador', 'Partidas en Ranking', 'Partidas válidas'],
              diff.map((p) => [p.name, p.rank.officialGames, p.games])
            )
          );
          content.append(note);
        }
      }
    }
    $('#board').hidden = false;
    drawTable();
    return;
  }
  if (route === 'comparar') versus();
  if (route === 'partidas') historyList();
  if (route === 'mapa') combatMap({ content, current, sets, standings, games });
  if (route === 'campeones')
    content.append(championPanel(globalPage ? null : current,
      champsView(aggregate ? historyPicks(aggregate) : byChampion(games))));
}
// Los enlaces nativos mantienen operativos el historial y el botón Atrás.
function navigate() {
  brand(globalPage ? null : current);
  installMotion();
  const button = $('#choose'),
    menu = $('#choices');
  button.textContent = (globalPage ? 'Ediciones' : 'SoloQ ' + current.name) + ' ▾';
  function toggle(open) {
    menu.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
  }
  button.onclick = () => toggle(menu.hidden);
  for (const e of [...editions].reverse()) {
    const a = el('a', 'SoloQ ' + e.name);
    a.href = editionURL(e);
    a.append(
      el(
        'small',
        e.status === 'closed'
          ? 'Finalizado'
          : countdown(e).parts
            ? Date.now() < Date.parse(e.start)
              ? 'Próximo'
              : 'En curso'
            : 'En revisión'
      )
    );
    if (!globalPage && e === current) a.setAttribute('aria-current', 'page');
    menu.append(a);
  }
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.switch')) toggle(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) {
      toggle(false);
      button.focus();
    }
  });
  for (const [key, title] of Object.entries(routes)) {
    if (key === 'curiosidades') continue;
    const a = el('a', key === 'trofeos' ? 'Trofeos y curiosidades' : title);
    a.href = '#' + key;
    $('nav').append(a);
  }
  window.addEventListener('hashchange', () => {
    dialog.close();
    if (!globalPage) [...menu.children].forEach((a, i) => (a.href = editionURL(editions.at(-1 - i))));
    if (globalPage) {
      if (sets.length) {
        render();
        return;
      }
      refreshBoard();
      return;
    }
    render();
  });
  if (globalPage) return;
  const number = current.id.slice(1);
  $('h1').replaceChildren('SoloQ Challenge ', el('em', current.numeral ?? number));
  document.title = 'Condal Esports · ' + current.name;
  $('.date').textContent =
    current.start && current.endExclusive
      ? day({ time: Date.parse(current.start) }) +
        ' — ' +
        day({ time: Date.parse(current.endExclusive) - 1 })
      : 'Resultados finales';
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      clockVisible = entry.isIntersecting;
    }).observe($('#clock'));
  }
  document.addEventListener('visibilitychange', tick);
  tick();
  setInterval(tick, 1000);
}
// Solo comparamos dos lecturas completas de la misma sesión de la edición activa.
let previousPlaces = null;
function positions() {
  return new Map(standings.filter((p) => p.place !== '—').map((p) => [p.id, Number(p.place)]));
}
// Se mide la posición de todas las filas antes de escribir cambios en el DOM.
function moves(before, oldY) {
  const rows = [...document.querySelectorAll('#board tbody tr[data-player]')];
  const top = motionEnabled() ? rows.map((row) => row.getBoundingClientRect().top) : [];
  const now = positions();
  rows.forEach((row, i) => {
    const id = row.dataset.player;
    const delta = before.get(id) - now.get(id);
    row.cells[0].querySelector('.changePlace')?.remove();
    if (!delta) return;
    const tag = el(
      'span',
      (delta > 0 ? '▲' : '▼') + Math.abs(delta),
      'changePlace ' + (delta > 0 ? 'up' : 'down')
    );
    tag.title = 'Puesto anterior · ' + before.get(id);
    row.cells[0].append(tag);
    if (!motionEnabled() || !row.animate) return;
    const dy = oldY.get(id) - top[i] || 0;
    if (innerWidth <= 760) {
      play(row, [{ opacity: 0.3 }, { opacity: 1 }], 'enter');
      return;
    }
    play(
      row,
      [
        { transform: 'translateY(' + dy + 'px)', opacity: 0.55 },
        { transform: 'none', opacity: 1 },
      ],
      'sweep'
    );
  });
}
// La revisión evita que una petición lenta reemplace respuestas más recientes.
async function refreshBoard() {
  const version = ++revision;
  // Una petición iniciada antes del torneo no debe aceptar filas anticipadas
  // aunque la respuesta llegue después de medianoche.
  const requestedAt = Date.now();
  const scope = globalPage
    ? editions.filter((e) => e.status === 'closed' || phase(e, requestedAt) !== 'Pendiente de inicio')
    : [current];

  // Los CSV individuales solo aportan detalles y cierres. El resumen nunca se
  // concatena con esas partidas, pues las mismas participaciones contarían dos veces.
  const requests = scope.map((e) => {
    const archived =
      globalPage &&
      e.status === 'closed' &&
      sets.find((s) => s.edition.id === e.id && !s.rankError && s.games.length);
    return archived ? Promise.resolve(archived) : dataset(e);
  });
  const remote = globalPage
    ? csv(historyURL, (text) => readHistory(text, editions, requestedAt)).catch(() => null)
    : null;
  const details = Promise.allSettled(requests);
  // El archivo queda navegable aunque Sheets tarde en responder.
  if (globalPage && !sets.length) {
    const local = await Promise.allSettled(requests.filter((_, i) => scope[i].status === 'closed'));
    if (version !== revision) return;
    sets = local.filter((r) => r.status === 'fulfilled').map((r) => r.value);
    games = sets.flatMap((s) => s.games);
    standings = roster(sets, true);
    $('#status').textContent = 'Consultando Sheets…';
    $('#notice').textContent = 'Vista provisional del archivo local mientras se actualiza el histórico.';
    render();
  }
  const [loaded, history] = await Promise.all([details, remote]);
  if (version !== revision) return;
  const errors = [];
  const available = [];
  loaded.forEach((result, i) => {
    const edition = scope[i];
    if (result.status === 'fulfilled') available.push(result.value);
    else {
      const cached = sets.find((s) => s.edition.id === edition.id);
      if (cached) available.push(cached);
      else if (edition.accounts.length)
        available.push({ edition, games: [], names: players, ranks: new Map(), issues: [] });
      const message =
        edition.status === 'closed'
          ? 'No se pudo leer el archivo local. Comprueba data/archive/ · ' + result.reason.message
          : result.reason.message;
      errors.push(code(edition) + ' · ' + message + (cached ? ' (datos anteriores)' : ''));
    }
  });
  if (globalPage) {
    if (history) {
      lastRead = Date.now();
      aggregate = history;
    } else {
      // El último agregado válido sigue disponible si Sheets falla.
      errors.push(
        aggregate
          ? 'Histórico sin conexión · Última lectura ' + new Date(lastRead).toLocaleTimeString('es-ES')
          : 'Histórico no disponible · Se muestran las partidas individuales disponibles.'
      );
    }
  }
  errorsLoading = errors.length > 0;
  sets = available;
  for (const s of sets) {
    if (s.rankError) errors.push(code(s.edition) + ' · rangos no disponibles');
  }
  $('#status').textContent = errors.length
    ? 'Revisar datos'
    : aggregate
      ? 'Sheets · ' + new Date(lastRead).toLocaleTimeString('es-ES')
      : scope.every((e) => e.status === 'closed')
        ? 'Archivo local'
        : 'Actualizado ' + new Date().toLocaleTimeString('es-ES');
  $('#notice').textContent = errors.join(' / ');
  if (globalPage) {
    // No reiniciar filtros, paginación ni comparativas si la hoja no ha cambiado.
    const signature = JSON.stringify([
      phase(current),
      aggregate,
      sets.map((s) => [
        s.edition.id,
        s.edition.status === 'closed' ? [s.games.length, s.rankError] : s.games,
      ]),
    ]);
    if (signature === lastSignature) return;
    lastSignature = signature;
  }
  // Solo un cierre oficial puede aparecer en «Mejor cierre» y en el podio.
  const source = globalPage
    ? sets.map((s) => (s.edition.status === 'closed' ? s : { ...s, ranks: new Map() }))
    : sets;
  games = source.flatMap((s) => s.games);
  standings = roster(source, globalPage);
  if (aggregate) applyHistory(standings, aggregate);
  if (!globalPage) podium(standings);
  $('#note').textContent = standings.some((p) => Object.values(p.coverage).some((n) => n < p.games))
    ? 'Cobertura parcial. Consulta cada ficha para ver el detalle.'
    : '';
  if (aggregate)
    $('#note').textContent +=
      ' Los totales proceden de Sheets. Las partidas, la evolución y las rachas usan registros individuales que excluyen partidas de menos de 3 minutos.';
  const track = useDiff && current.status !== 'closed' && !errors.length;
  if (track && !sets[0].issues.length) {
    if (lastSnapshot) {
      const updates = bulletin(lastSnapshot, standings);
      if (updates.length) {
        const stamp = new Date().toLocaleTimeString('es-ES', {hour:'2-digit', minute:'2-digit'});
        news = [...updates.map(e => ({kind:e.kind, id:e.player.id, value:e.value, stamp})), ...news].slice(0, 20);
        freshNews = true;
      }
    }
    if (!lastSnapshot || completeReading(lastSnapshot, standings)) lastSnapshot = standings;
  }
  const onBoard = activeRoute() === 'clasificacion';
  const oldY =
    track && onBoard && previousPlaces && motionEnabled()
      ? new Map(
          [...document.querySelectorAll('#board tbody tr[data-player]')].map((row) => [
            row.dataset.player,
            row.getBoundingClientRect().top,
          ])
        )
      : new Map();
  if (globalPage && dialog.open) {
    dialog.addEventListener('close', () => render(), { once: true });
    return;
  }
  if (dialog.open) dialog.close();
  render();
  if (track) {
    const now = positions();
    if (
      onBoard &&
      previousPlaces &&
      now.size === previousPlaces.size &&
      [...now.keys()].every((id) => previousPlaces.has(id))
    )
      moves(previousPlaces, oldY);
    previousPlaces = now;
  }
}
$('#compact').onclick = () => {
  const panel = $('#podium');
  compact = !compact;
  panel.hidden = compact;
  if (!panel.hidden) present(content);
  $('#compact').textContent = panel.hidden ? 'Mostrar podio ↓' : 'Ocultar podio ↑';
};
// El tema visual se mantiene entre páginas si el navegador permite almacenamiento.
function setTheme(light) {
  document.body.classList.toggle('light', light);
  $('#theme').textContent = light ? '☾' : '☀';
  try {
    localStorage.setItem('condal-theme', light ? 'light' : 'dark');
  } catch {}
}
try {
  setTheme(localStorage.getItem('condal-theme') === 'light');
} catch {}
$('#theme').onclick = () => setTheme(!document.body.classList.contains('light'));
navigate();
$('#status').textContent = 'Cargando…';
if (activeRoute() === 'semanal') render();
refreshBoard();
if (globalPage) {
  let state = phase(current),
    lastAttempt = Date.now(),
    pending = false;
  function checkHistory() {
    const now = Date.now(),
      next = phase(current, now);
    if (next !== state) {
      state = next;
      pending = true;
    }
    const interval = state === 'En curso' ? 60000 : refreshMs;
    if (document.hidden || dialog.open) return;
    if (pending || now - lastAttempt >= interval) {
      pending = false;
      lastAttempt = now;
      refreshBoard();
    }
  }
  // Vigilar el reloj no implica descargar la hoja en cada comprobación.
  setInterval(checkHistory, 5000);
  document.addEventListener('visibilitychange', checkHistory);
  dialog.addEventListener('close', checkHistory);
} else if (current.status !== 'closed') {
  setInterval(() => {
    if (!document.hidden && !dialog.open && ['clasificacion', 'estadisticas'].includes(activeRoute()))
      refreshBoard();
  }, refreshMs);
}
