// Mapa de combate. Combina filtros, escala de la Grieta y reproducción temporal.
import { el, box, action, selector } from './ui.js';
import { day, duration } from './format.js';
import { motionEnabled } from './motion.js';
import { matchOrder, eventsFor } from './seasons.js';
export async function combatMap({ content, current, sets, standings, games }) {
  const target = box('mapLayout', el('p', 'Cargando eventos…'));
  content.append(target);
  let events;
  if (!current.events) {
    target.replaceChildren(
      el('p', 'Mapa pendiente · Aún no se han publicado los eventos de esta edición.', 'hint')
    );
    return;
  }
  try {
    events = await eventsFor(sets[0]);
  } catch {
    target.replaceChildren('Error al leer el CSV de eventos.');
    return;
  }
  if (!target.isConnected) return;
  if (!events.length) {
    target.replaceChildren('Sin eventos disponibles para esta edición.');
    return;
  }
  const board = box('rift'),
    label = el('h3'),
    coverage = el('p', '', 'hint'),
    detail = box('mapDetail');
  const names = new Map(standings.map((p) => [p.id, p.name]));
  const clamp = (n) => Math.max(0, Math.min(0.999999, n));
  // La imagen tiene el origen arriba. Las coordenadas de partida lo tienen abajo.
  // Un mismo MatchID puede incluir jugadores de ambos equipos.
  function teamOf(value) {
    const key = String(value ?? '')
      .trim()
      .toLowerCase()
      .replace(/^(lado|equipo|team) /, '');
    if (['blue', 'azul', '100', 'blue side'].includes(key)) return 'Azul';
    if (['red', 'rojo', '200', 'red side'].includes(key)) return 'Rojo';
    return 'N/D';
  }
  const key = (g) => JSON.stringify([g.id, g.player]);
  const sides = new Map(games.map((g) => [key(g), teamOf(g.side)]));
  const points = events.map((e) => ({
    ...e,
    team: sides.get(key(e)) ?? 'N/D',
    u: clamp((e.x + 120) / 14990),
    v: clamp(1 - (e.y + 120) / 15100),
  }));
  let player = '',
    team = '',
    type = '',
    match = '',
    zoom = 1,
    x = 0,
    y = 0;
  const matchesFilter = (g) => (!player || g.player === player) && (!team || sides.get(key(g)) === team);
  const matchPicker = selector('Partida', [], '', (v) => {
    match = v;
    paint();
  });
  function options() {
    const seen = new Set();
    matchPicker.replaceChildren(new Option('Todas las partidas', ''));
    for (const g of games.filter(matchesFilter).sort((a, b) => matchOrder(b, a))) {
      if (seen.has(g.id)) continue;
      seen.add(g.id);
      matchPicker.add(new Option(day(g) + ' · ' + g.id, g.id));
    }
    if (!seen.has(match)) match = '';
    matchPicker.value = match;
    paint();
  }
  const time = el('input'),
    readout = el('strong'),
    ticks = box('mapTicks');
  Object.assign(time, { type: 'range', min: 5, max: 60, step: 5, value: 5 });
  time.setAttribute('aria-label', 'Minuto acumulado');
  for (let m = 5; m <= 60; m += 5) ticks.append(el('span', m));
  // El reloj solo avanza por iniciativa del usuario y conserva filtros y zoom.
  let timer = 0;
  const play = action(
    '▶ Reproducir',
    () => {
      if (timer) {
        pause();
        return;
      }
      if (+time.value === 60) {
        time.value = 5;
        paint();
      }
      play.textContent = 'Ⅱ Pausar';
      timer = setInterval(() => {
        if (!board.isConnected || document.hidden) {
          pause();
          return;
        }
        time.stepUp();
        paint(true);
        if (+time.value === 60) pause();
      }, 1200);
    },
    'action replay'
  );
  function pause() {
    clearInterval(timer);
    timer = 0;
    play.textContent = +time.value === 60 ? '↻ Repetir' : '▶ Reproducir';
  }
  time.oninput = () => {
    pause();
    paint();
  };
  target.addEventListener('change', pause);
  target.addEventListener('pointerdown', (e) => {
    if (!play.contains(e.target)) pause();
  });
  board.addEventListener('click', pause);
  const timeline = box('mapTimeline', box('timeHead', play, readout), time, ticks);
  const field = (title, input) => {
    const l = el('label', title);
    l.append(input);
    return l;
  };
  const teams = [
    ['', 'Ambos lados'],
    ['Azul', 'Equipo azul'],
    ['Rojo', 'Equipo rojo'],
  ];
  if (points.some((p) => p.team === 'N/D')) teams.push(['N/D', 'Sin lado registrado']);
  const filters = box(
    'mapFilters',
    field(
      'Jugador',
      selector(
        'Jugador',
        [['', 'Todos los jugadores'], ...standings.map((p) => [p.id, p.name])],
        '',
        (v) => {
          player = v;
          options();
        }
      )
    ),
    field(
      'Lado',
      selector('Lado', teams, '', (v) => {
        team = v;
        options();
      })
    ),
    field(
      'Evento',
      selector(
        'Evento',
        [
          ['', 'Ambos eventos'],
          ['KILL', 'Asesinatos'],
          ['DEATH', 'Muertes'],
        ],
        '',
        (v) => {
          type = v;
          paint();
        }
      )
    ),
    field('Partida', matchPicker)
  );
  const minus = action('−', () => focusAt(zoom / 2)),
    plus = action('+', () => focusAt(zoom * 2));
  const scale = el('strong'),
    reset = action('Vista completa', () => focusAt(1));
  minus.setAttribute('aria-label', 'Alejar');
  plus.setAttribute('aria-label', 'Acercar');
  const toolbar = box('mapZoom', minus, scale, plus, reset);
  const summary = el('div', '', 'hint');
  const controls = box(
    'mapControls',
    filters,
    coverage,
    el(
      'p',
      'Pulsa una zona para ampliarla. Arrastra para recorrer el mapa y pulsa un símbolo para consultar el evento.',
      'hint'
    ),
    detail
  );
  detail.setAttribute('aria-live', 'polite');
  function show(rows) {
    detail.replaceChildren(
      ...rows
        .sort((a, b) => a.ms - b.ms)
        .map((e) =>
          el(
            'div',
            names.get(e.player) +
              ' · ' +
              e.team +
              ' · ' +
              duration(Math.floor(e.ms / 1000)) +
              ' · ' +
              (e.type === 'KILL' ? 'Asesinato' : 'Muerte') +
              ' · ' +
              e.id
          )
        )
    );
    detail.scrollTop = 0;
  }
  // La ventana de zoom es independiente del tiempo y de los filtros.
  function focusAt(level, u = x + 0.5 / zoom, v = y + 0.5 / zoom) {
    zoom = Math.max(1, Math.min(8, level));
    const limit = (n) => Math.max(0, Math.min(1 - 1 / zoom, n));
    x = limit(u - 0.5 / zoom);
    y = limit(v - 0.5 / zoom);
    drawZone();
  }
  let drag = null;
  board.onpointerdown = (e) => {
    if (zoom === 1 || !e.isPrimary || e.button !== 0) return;
    drag = { a: e.clientX, b: e.clientY, x, y, w: board.clientWidth, h: board.clientHeight };
  };
  let dragFrame = 0;
  board.onpointermove = (e) => {
    if (!drag || !e.isPrimary) return;
    const dx = e.clientX - drag.a,
      dy = e.clientY - drag.b;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    drag.moved = true;
    board.setPointerCapture(e.pointerId);
    const start = drag;
    cancelAnimationFrame(dragFrame);
    dragFrame = requestAnimationFrame(() => {
      if (board.isConnected)
        focusAt(zoom, start.x + (0.5 - dx / start.w) / zoom, start.y + (0.5 - dy / start.h) / zoom);
    });
  };
  board.onpointerup = board.onpointercancel = () => {
    drag = null;
  };
  board.onpointerleave = () => {
    if (!drag?.moved) drag = null;
  };
  board.onclick = (e) => {
    if (e.target !== board || zoom !== 1) return;
    const r = board.getBoundingClientRect();
    focusAt(2, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  };
  let filtered = [];
  // El recuento y los marcadores se calculan sobre la misma selección.
  function paint(advance = false) {
    const minute = Number(time.value);
    readout.textContent = '0:00 — ' + minute + ':00';
    time.setAttribute('aria-valuetext', 'Desde el inicio hasta el minuto ' + minute);
    time.style.setProperty('--progress', (100 * (minute - 5)) / 55 + '%');
    const pool = points.filter(
      (e) => (!player || e.player === player) && (!team || team === e.team) && (!match || e.id === match)
    );
    filtered = pool.filter((e) => (!type || type === e.type) && e.ms <= minute * 60000);
    const total = new Set(
      games.filter((g) => matchesFilter(g) && (!match || g.id === match)).map((g) => g.id)
    ).size;
    coverage.textContent =
      new Set(pool.map((e) => e.id)).size + ' de ' + total + ' partidas con eventos registrados';
    const kills = filtered.filter((e) => e.type === 'KILL').length;
    label.replaceChildren(
      el('span', '● ' + kills + ' asesinatos', 'mapKill'),
      el('span', '✕ ' + (filtered.length - kills) + ' muertes', 'mapDeath')
    );
    drawZone(advance);
  }
  function drawZone(advance = false) {
    const mobile = matchMedia('(max-width:760px),(pointer:coarse)').matches;
    const side = board.clientWidth < 500 ? 7 : 11;
    board.replaceChildren();
    detail.replaceChildren();
    board.style.backgroundSize = zoom * 100 + '%';
    board.style.backgroundPosition =
      zoom === 1 ? 'center' : (x * zoom * 100) / (zoom - 1) + '% ' + (y * zoom * 100) / (zoom - 1) + '%';
    board.style.touchAction = zoom === 1 ? 'pan-y' : 'none';
    board.style.cursor = zoom === 1 ? 'zoom-in' : 'grab';
    scale.textContent = zoom + '×';
    minus.disabled = reset.disabled = zoom === 1;
    plus.disabled = zoom === 8;
    const cells = new Map();
    let visible = 0,
      pulses = 0;
    for (const e of filtered) {
      const u = (e.u - x) * zoom,
        v = (e.v - y) * zoom;
      if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;
      visible++;
      const col = Math.floor(u * side),
        row = Math.floor(v * side),
        key = row * side + col;
      if (!cells.has(key)) cells.set(key, { col, row, u, v, events: [] });
      cells.get(key).events.push(e);
    }
    summary.textContent = visible + ' de ' + filtered.length + ' eventos en vista';
    for (const cell of cells.values()) {
      const { col, row, events: list } = cell;
      const n = list.length,
        k = list.filter((e) => e.type === 'KILL').length;
      const marker = action(
        n > 1 ? String(n) : k ? '●' : '✕',
        () => {
          if (n === 1 || zoom === 8) {
            show(list);
            return;
          }
          focusAt(zoom * 2, x + (col + 0.5) / (zoom * side), y + (row + 0.5) / (zoom * side));
        },
        'pin ' + (n > 1 ? 'cluster' : k ? 'kill' : 'death')
      );
      marker.style.left = 100 * (n > 1 ? (col + 0.5) / side : cell.u) + '%';
      marker.style.top = 100 * (n > 1 ? (row + 0.5) / side : cell.v) + '%';
      marker.style.setProperty('--share', (100 * k) / n + '%');
      if (
        advance &&
        motionEnabled() &&
        list.some((e) => e.ms > (+time.value - 5) * 60000) &&
        pulses++ < (mobile ? 4 : 12)
      )
        marker.classList.add('incoming');
      marker.dataset.count = n;
      marker.title = k + ' asesinatos · ' + (n - k) + ' muertes';
      marker.setAttribute(
        'aria-label',
        marker.title + ' · ' + (n > 1 && zoom < 8 ? 'Ampliar' : 'Ver detalle')
      );
      board.append(marker);
    }
    if (!visible)
      board.append(
        el(
          'span',
          filtered.length ? 'Sin eventos en esta zona' : 'Sin eventos hasta este minuto',
          'mapEmpty'
        )
      );
  }
  target.replaceChildren(
    box('mapViewport', timeline, box('mapHeader', label, toolbar), board, summary),
    controls
  );
  options();
}
