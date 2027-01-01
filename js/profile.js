import { editions } from './config.js';
import { phase } from './history.js';
import { shareTools } from './share.js?v=3.7.0';
import { championPanel, quickRivals } from './matchups.js?v=3.4.1';
// Ficha de jugador. Recibe funciones para consultar la clasificación actual sin duplicarla.
import { picks, el, box, action, selector, cards, champ, rankCell, diffBadge, art } from './ui.js';
import { format, code, day, pct, signed, duration, short } from './format.js';
import { play, sparks } from './motion.js';
import { champions } from './catalog.js';
import { awards } from './seasons.js';
import { series } from './highlights.js';
import { groups, metric } from './metrics.js';
export function createProfile({
  openFull,
  dialog,
  identity,
  current,
  globalPage,
  useDiff,
  rawPoints,
  rankCaption,
  getStandings,
  getEditions,
  getSets,
  comparePlayers,
}) {
  // Un solo SVG por ficha. El cursor se mueve sin reconstruir el gráfico en cada gesto.
  function progressChart(p) {
    const games = p.gamesList;
    if (!games.length) return el('p', 'La evolución estará disponible tras la primera partida.', 'hint');
    const panel = box('progressPanel'),
      plot = box('plot'),
      value = el('b'),
      caption = el('span'),
      slider = el('input');
    const fields = { win: 'Winrate acumulado', damage: 'Daño/min', cs: 'CS/min', kills: 'Asesinatos' };
    const select = selector('Métrica de evolución', Object.entries(fields), 'win', drawGraph);
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 640 122');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    const axis = box('chartAxis', el('span'), el('span'), el('span', '0'));
    const dot = el('i', '', 'chartDot'),
      line = el('i', '', 'chartLine');
    plot.append(svg, line, dot);
    Object.assign(slider, {
      type: 'range',
      min: 1,
      max: games.length,
      step: 1,
      value: games.length,
      disabled: games.length === 1,
    });
    slider.setAttribute('aria-label', 'Partida de la gráfica');
    let points = [],
      max = 100;
    const x = (i) => (games.length === 1 ? 320 : 8 + (624 * i) / (games.length - 1));
    const y = (v) => 112 - (v * 102) / max;
    function cursor() {
      const i = +slider.value - 1,
        g = games[i],
        n = points[i];
      line.style.left = dot.style.left = x(i) / 6.4 + '%';
      dot.hidden = n == null;
      if (n != null) dot.style.top = y(n) / 1.22 + '%';
      value.textContent = n == null ? 'N/D' : format(n) + (select.value === 'win' ? ' %' : '');
      caption.textContent = [
        short(g.edition),
        day(g),
        champions[g.champion],
        g.win ? 'Victoria' : 'Derrota',
      ]
        .filter(Boolean)
        .join(' · ');
      slider.setAttribute(
        'aria-valuetext',
        'Partida ' +
          (i + 1) +
          ' de ' +
          games.length +
          ' · ' +
          caption.textContent +
          ' · ' +
          value.textContent
      );
      index.textContent = 'Partida ' + (i + 1) + ' / ' + games.length;
    }
    function drawGraph(key) {
      points = series(games, key);
      max = key === 'win' ? 100 : points.reduce((a, b) => Math.max(a, b ?? 0), 1);
      const unit = key === 'win' ? '%' : '';
      axis.children[0].textContent = format(max) + unit;
      axis.children[1].textContent = format(max / 2) + unit;
      const path = document.createElementNS(svg.namespaceURI, 'path');
      path.setAttribute(
        'd',
        points
          .map((n, i) =>
            n == null ? '' : (points[i - 1] == null ? 'M' : 'L') + x(i) + ' ' + y(n) + 'l0.01 0'
          )
          .join(' ')
      );
      svg.replaceChildren(path);
      cursor();
    }
    const index = el('strong');
    slider.oninput = cursor;
    plot.onpointerdown = (e) => {
      const rect = plot.getBoundingClientRect();
      slider.value =
        1 + Math.round(((((e.clientX - rect.left) * 640) / rect.width - 8) / 624) * (games.length - 1));
      cursor();
    };
    panel.append(
      box('statHead', el('h3', 'Evolución'), select),
      box('chartRead', index, value),
      box('chartBody', axis, plot),
      slider,
      caption
    );
    if (games.some((g) => g.legacy))
      panel.append(el('div', 'Orden aproximado para partidas del mismo día.', 'hint'));
    drawGraph('win');
    return panel;
  }

  // Los indicadores de la ficha y las tablas comparten el cálculo de las métricas.
  function profileStats(p) {
    const block = box('statPanel'),
      values = box('statGrid');
    const paint = (unit) => {
      values.replaceChildren();
      if (values.isConnected)
        play(values, [
          { opacity: 0.5, transform: 'translateY(5px)' },
          { opacity: 1, transform: 'none' },
        ]);
      for (const [group, fields] of Object.entries(groups).slice(1)) {
        const list = box('statGroup', el('h3', group));
        for (const [label, key] of Object.entries(fields)) {
          list.append(box('statPair', el('span', label), el('b', format(metric(p, key, group, unit)))));
        }
        values.append(list);
      }
    };
    block.append(
      progressChart(p),
      box(
        'statHead',
        el('strong', 'Rendimiento'),
        selector(
          'Mostrar estadísticas',
          [
            ['total', 'Totales'],
            ['game', 'Por partida'],
            ['minute', 'Por minuto'],
          ],
          'total',
          paint
        )
      ),
      values
    );
    paint('total');
    return block;
  }
  // Un trofeo compartido también aparece en las fichas de quienes empatan.
  function badges(p) {
    const list = awards(getStandings()).filter((a) => a.winners.includes(p));
    return box('badges', ...list.map((a) => el('span', a.title)));
  }
  // Cada fila muestra el mismo contenido en móvil, con las métricas en una segunda línea.
  // La lista permite alternar entre campeones destacados y partidas recientes.
  function playerList(p, recent = false) {
    const list = box('playerList');
    const rows = recent ? p.gamesList.slice(-10).reverse() : p.picks;
    if (!rows.length)
      return el('p', recent ? 'Aún no hay partidas.' : 'Aún no hay campeones registrados.', 'empty');
    for (const g of rows) {
      const name = recent ? champions[g.champion] || (g.champion ? 'ID ' + g.champion : 'N/D') : g.name;
      const pair = (label, value) => box('listValue', el('small', label), el('b', value));
      const title = box(
        'pickName',
        art('champion', name === 'N/D' ? null : name, name),
        box(
          '',
          el('strong', name),
          el(
            'small',
            recent
              ? day(g) + (globalPage ? ' · ' + short(g.edition) : '')
              : g.games + (g.games === 1 ? ' partida' : ' partidas')
          )
        )
      );
      if (recent) {
        list.append(
          box(
            'playerLine',
            title,
            el('b', g.win ? 'Victoria' : 'Derrota', g.win ? 'positive' : 'negative'),
            pair('K / D / A', [g.kills, g.deaths, g.assists].map(format).join(' / ')),
            pair('Tiempo', duration(g.seconds))
          )
        );
      } else {
        list.append(
          box(
            'playerLine',
            title,
            pair('V / D', g.wins + ' / ' + g.losses),
            pair('Winrate', pct(g.wr)),
            pair('KDA', format(g.kda)),
            pair('Daño/min', format(g.dpm))
          )
        );
      }
    }
    return list;
  }
  // Ambos formatos comparten la misma cabecera y los mismos cálculos.
  function overview(p) {
    const cover = box('cover');
    if (p.pool.length) cover.append(art('splash', p.pool[0], p.pool[0]));
    const scope = globalPage
      ? 'Histórico · ' + [...p.editions].map(short).join(' / ')
      : code(current) + (p.place === '—' ? ' · Sin clasificar' : ' · Puesto ' + p.place);
    const heading = box(
      'profileTitle',
      el('small', scope),
      identity(p, 'div'),
      box(
        'rankStrip',
        rankCell(p.rank),
        globalPage && p.rank ? el('span', 'Cierre ' + short(p.rank.edition)) : ''
      )
    );
    if (useDiff) heading.append(box('diffLine', 'Puntuación', diffBadge(p)));
    cover.append(heading);
    const metrics = cards(
      [
        ['Partidas', p.games],
        ['V / D', p.w + ' / ' + p.l],
        ['Winrate', pct(p.wr)],
        ['KDA', p.kda],
      ],
      'profileKPIs'
    );
    if (p.wr != null) {
      const meter = el('i', '', 'winMeter');
      meter.style.setProperty('--wins', p.wr + '%');
      metrics.children[2].append(meter);
    }
    return { cover, metrics };
  }

  let playerId, selected = 'Resumen', focusOnOpen = false;

  // Separar inscripciones de partidas evita adjudicar el total global a cada cuenta.
  function accountHistory(p) {
    const panel = el('details', '', 'nickHistory');
    panel.append(el('summary', 'Cuentas por edición'));
    for (const edition of getEditions()) {
      for (const a of edition.accounts.filter(a => a.playerId === p.id)) {
        const games = p.gamesList.filter(g => g.edition === edition.id && g.accountId === a.accountId);
        const label = a.rankingOnly ? 'Solo clasificación' : games.length ? games.length + ' PJ' : 'Sin partidas registradas';
        panel.append(box('nickRow', el('b', code(edition)), el('span', a.riotId || a.gameName || 'N/D'), el('small', label)));
      }
    }
    panel.append(el('small', 'Partidas de los registros individuales disponibles.'));
    return panel;
  }

  function selectProfile(id, section) {
    playerId = id;
    selected = section || 'Resumen';
    focusOnOpen = true;
  }

  // Cada página conserva su propio motor de clasificación. Solo viajan la identidad y la vista.
  function editionPicker(p, popup = false) {
    const available = editions.filter(e => e.accounts.some(a => a.playerId === p.id));
    const hasHistory = available.some(e => phase(e) !== 'Pendiente de inicio');
    const choices = editions.map(e => [e.id, 'SoloQ ' + e.name]);
    choices.push(['global', 'Histórico global']);
    const origin = globalPage ? 'global' : current.id;
    const select = selector('Edición del perfil', choices, origin, id => {
      const global = id === 'global';
      const url = new URL(global ? 'archive.html' : 'index.html', location.href);
      if (!global) url.searchParams.set('sc', id);
      const route = popup ? (global ? 'resumen' : 'clasificacion') : 'perfiles';
      const params = popup ? { ficha: p.id } : { jugador: p.id, seccion: selected };
      url.hash = route + '?' + new URLSearchParams(params);
      select.value = origin;
      location.assign(url.href);
    });
    for (const option of select.options) {
      const archive = option.value === 'global';
      const enabled = archive ? hasHistory : available.some(e => e.id === option.value);
      if (!enabled && option.value !== origin) {
        option.disabled = true;
        option.textContent += archive ? ' · Sin datos' : ' · Sin inscripción';
      }
    }
    const label = el('label', '', 'profileEdition');
    label.append(el('small', 'Edición'), select);
    return label;
  }

  function quick(p, direction = 0) {
    const { cover, metrics } = overview(p);
    const list = getStandings();
    const pos = list.indexOf(p);
    const info = box('quickInfo', editionPicker(p, true));
    if (useDiff) info.append(box('diffLine', 'Rango inicial', p.initial ? rankCell(p.initial) : 'Pendiente'));
    if (p.pool.length) {
      const main = p.picks[0];
      info.append(box('diffLine', box('quickMain', el('small', 'Más jugados'),
        el('b', main.name + ' · ' + main.games + ' PJ · ' + pct(main.wr) + ' V')), picks(p)));
    }
    if (p.recent.length) {
      const form = box('form');
      for (const result of p.recent) {
        const mark = el('b', result);
        if (result === 'V') mark.className = 'v';
        form.append(mark);
      }
      info.append(box('diffLine', 'Últimas partidas', form));
    }
    // Se reutiliza la serie del perfil para que el cursor muestre la misma partida.
    const visual = box('quickVisual');
    const rivals = quickRivals(globalPage ? null : current, p);
    if (rivals) visual.append(rivals);
    if (p.gamesList.length) visual.append(progressChart(p));
    const foot = box('profileFoot');
    if (list.length > 1) {
      for (const delta of [-1, 1]) {
        const arrow = action(delta < 0 ? '←' : '→', () =>
          quick(list[(pos + delta + list.length) % list.length], delta), 'stepPlayer');
        arrow.setAttribute('aria-label', delta < 0 ? 'Jugador anterior' : 'Jugador siguiente');
        foot.append(arrow);
      }
    }
    foot.append(action('Ver perfil completo', () => {
      selectProfile(p.id);
      dialog.close();
      openFull();
    }, 'comparePlayer'));
    dialog.querySelector('article').replaceChildren(cover, metrics, info, visual,
      accountHistory(p), shareTools([p], globalPage ? null : current, () => ({ ficha: p.id })), foot);
    dialog.setAttribute('aria-label', 'Ficha rápida de ' + p.name);
    if (!dialog.open) dialog.showModal();
    if (direction) foot.children[direction < 0 ? 0 : 1].focus({ preventScroll: true });
    dialog.scrollTop = 0;
    sparks(cover, 16, 61);
  }

  // La selección se conserva por identidad aunque cambie la clasificación.
  function full(host) {
    const standings = getStandings();
    const p = standings.find(person => person.id === playerId) ?? standings[0];
    playerId = p.id;
    const { cover, metrics } = overview(p);
    const chooser = selector('Seleccionar jugador', standings.map(person => [person.id, person.name]),
      p.id, id => {
        playerId = id;
        full(host);
        host.querySelector('.profileTools select').focus({ preventScroll: true });
      });
    const tools = box('profileTools', el('h2', 'Perfil de los jugadores'), chooser, editionPicker(p));
    const other = standings.find(person => person !== p);
    if (other) tools.append(action('Comparar jugadores', () => comparePlayers(p.id, other.id), 'comparePlayer'));
    const body = el('section'),
      tabs = box('innerTabs'),
      details = box('details');
    const recent = p.gamesList.slice(-10);
    const record =
      p.records.map((r) => r.best + (globalPage ? ' · ' + short(r.edition) : '')).join(' / ') ||
      (p.hasStreakData ? '0' : 'N/D');
    const coverage = Object.entries(p.coverage)
      .filter(([, n]) => n < p.games)
      .map(([k, n]) => k + ' ' + n + '/' + p.games);
    const summary = () => {
      const trend = box('trend');
      for (const g of recent) {
        const name = champions[g.champion];
        const tile = action(
          '',
          () => {
            show('Últimas 10');
            // La tira avanza en orden cronológico. La lista empieza por la partida más reciente.
            const match =
              details.querySelector('.playerList').children[recent.length - 1 - recent.indexOf(g)];
            match.classList.add('selectedMatch');
            match.tabIndex = -1;
            match.focus({ preventScroll: true });
            match.scrollIntoView({ block: 'nearest' });
          },
          'resultTile ' + (g.win ? 'won' : 'lost')
        );
        tile.title = [name, day(g), g.win ? 'Victoria' : 'Derrota'].filter(Boolean).join(' · ');
        tile.setAttribute('aria-label', tile.title + ' · Ver últimas partidas');
        tile.append(art('champion', name || null, name || '—'), el('b', g.win ? 'V' : 'D'));
        trend.append(tile);
      }
      const form = box(
        'profileBox',
        box(
          'statHead',
          el('h3', 'Forma reciente'),
          el(
            'span',
            recent.length
              ? recent.filter((g) => g.win).length + ' V · ' + recent.filter((g) => !g.win).length + ' D'
              : ''
          )
        ),
        recent.length
          ? trend
          : el('p', p.games ? 'Sin detalle individual' : 'Sin partidas registradas', 'hint'),
        box('statPair', el('span', 'Mejor racha de victorias'), el('b', record))
      );
      const best = box('profileBox', el('h3', 'Más jugados'));
      for (const c of p.picks.slice(0, 3)) {
        const pick = action('', () => show('Campeones'), 'pickRow');
        pick.append(champ(c.name), el('span', c.games + ' PJ'), el('b', pct(c.wr)));
        best.append(pick);
      }
      if (!p.picks.length) best.append(el('p', 'Sin campeones registrados', 'hint'));
      const block = box(
        'overviewBody',
        box('profileSplit', form, best),
        cards([
          ['Asesinatos', p.kills],
          ['Muertes', p.deaths],
          ['Asistencias', p.assists],
          ['Daño/min', p.dpm],
          ['CS/min', p.csm],
          ['Visión/partida', p.avgVision],
        ])
      );
      const prizes = badges(p);
      if (prizes.childElementCount)
        block.append(box('merits', el('h3', 'Trofeos · ' + prizes.childElementCount), prizes));
      if (useDiff) {
        const score = el('details', '', 'scoreBreakdown');
        score.open = true;
        score.append(
          el('summary', 'Rango inicial y cálculo de puntos'),
          box('diffLine', 'Rango inicial', p.initial ? rankCell(p.initial) : 'Pendiente'),
          box('diffLine', rankCaption, p.rank ? rankCell(p.rank) : 'Pendiente')
        );
        if (rawPoints) {
          const label =
            p.diff == null ? 'Diferencia pendiente' : 'Diferencia de LP · ' + p.now + ' − ' + p.previous;
          score.append(box('diffLine', label, diffBadge(p)));
        } else if (p.base != null) {
          score.append(
            box(
              'diffLine',
              'Base ajustada',
              el('b', p.previous + ' − ' + current.adjustment + ' = ' + p.base)
            )
          );
          if (p.diff != null) score.append(box('diffLine', p.now + ' − (' + p.base + ')', diffBadge(p)));
          else score.append(box('diffLine', 'Salida desde Hierro IV · 0 LP', el('b', signed(-p.base))));
        }
        if (rawPoints) block.prepend(score);
        else block.append(score);
      }
      block.append(accountHistory(p));
      if (coverage.length) block.append(el('p', 'Cobertura parcial · ' + coverage.join(' · '), 'hint'));
      return block;
    };
    const views = {
      Resumen: summary,
      Trayectoria: () => {
        const panel = box('career', el('p', 'Consultando las ediciones de ' + p.name + '…', 'hint'));
        import('./career.js?v=3.7.1').then(({ career }) => {
          if (panel.isConnected) return career(panel, p.id, getSets());
        }).catch(() => { panel.textContent = 'No se pudo cargar la trayectoria.'; });
        return panel;
      },
      Estadísticas: () => profileStats(p),
      Campeones: () => championPanel(globalPage ? null : current, playerList(p), p.id),
      'Últimas 10': () => playerList(p, true),
    };
    const buttons = new Map();
    function show(title) {
      selected = title;
      for (const [label, b] of buttons) b.setAttribute('aria-pressed', String(label === title));
      details.replaceChildren(views[title]());
      details.scrollTop = 0;

    }
    for (const title of Object.keys(views)) {
      const tab = action(title, () => show(title), 'tab');
      buttons.set(title, tab);
      tabs.append(tab);
    }
    body.append(metrics, tabs, details);
    const page = el('article', '', 'fullProfile');
    page.append(cover, body, shareTools([p], globalPage ? null : current, () => ({ ficha: p.id })));
    host.replaceChildren(tools, page);
    show(Object.hasOwn(views, selected) ? selected : 'Resumen');
    if (focusOnOpen) {
      focusOnOpen = false;
      chooser.focus({ preventScroll: true });
      tools.scrollIntoView({ block: 'start' });
    }
  }
  // El cierre nativo conserva el foco de retorno. Escape sigue funcionando sin movimiento.
  // Si se reduce el movimiento, el cierre se completa de inmediato.
  function dismiss() {
    if (!dialog.open) return;
    const effect = play(
      dialog,
      [
        { opacity: 1, transform: 'none' },
        { opacity: 0, transform: 'translateY(12px) scale(.99)' },
      ],
      'tap'
    );
    if (!effect) {
      dialog.close();
      return;
    }
    const done = () => {
      if (dialog.open) dialog.close();
    };
    effect.finished.then(done, done);
    dialog.addEventListener('close', () => effect.cancel(), { once: true });
  }
  dialog.onclick = (e) => {
    if (e.target === dialog) dismiss();
  };
  dialog.querySelector('form').onsubmit = (e) => {
    e.preventDefault();
    dismiss();
  };
  dialog.oncancel = (e) => {
    e.preventDefault();
    dismiss();
  };

  return { quick, full, selectProfile };
}
