import { curiosities, stories } from './stories.js';
// Podios históricos, galería de trofeos y comparación de torneos.
import { el, box, action, selector, cards, champ, rankLabel, art } from './ui.js';
import { editions } from './config.js';
import { format, code, pct, signed, short } from './format.js';
import { sparks } from './motion.js';
import { awards, byChampion, official, roster } from './seasons.js';
import { historyPicks, totals, phase, applyHistory } from './history.js';
import { championsOf } from './highlights.js';
import { usesDifferential } from './score.js';
import { stats } from './core.js';
// Cada emblema usa el mismo marco. Las rutas son locales y no dependen de una fuente de iconos.
const insignia = [
  ['Constancia', 'M5 3h14M5 21h14M7 3v4l10 10v4M17 3v4L7 17v4M9 7h6'],
  ['Constancia', 'M3 5l5 5 4-7 4 7 5-5-3 13H6zM7 21h10'],
  ['Combate', 'M3 3l5 1 11 12-3 3L4 8zM21 3l-5 1-3 4m-4 5-5 4 3 3 4-5M3 14l7 7m4 0 7-7'],
  ['Combate', 'M4 20L19 5l2-2-1 6L9 19M4 12l8 8M3 21l4-4'],
  ['Combate', 'M12 2L4 14h7l-1 8 10-13h-8z'],
  ['Combate', 'M12 2L4 5v6q0 6 8 11 8-5 8-11V5zM12 6v11'],
  ['Combate', 'M8 20v-4a8 8 0 1 1 8 0v4zM8 10l2 2m4 0 2-2M12 18v2'],
  ['Objetivos', 'M2 12Q12-2 22 12 12 26 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0'],
  ['Maestría', 'M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z'],
  ['Maestría', 'M12 2L2 8l10 6 10-6zM2 12l10 6 10-6M2 16l10 6 10-6'],
  ['Maestría', 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6l4 6-4 6-4-6z'],
  ['Objetivos', 'M3 3l8 6-1-5 10 7-2 5-4-1-5 6 1-7zM14 11h1'],
  ['Objetivos', 'M5 3v5l3 3-2 10h12l-2-10 3-3V3h-3v3h-3V3h-2v3H8V3zM12 15v6'],
  ['Combate', 'M12 2l10 7-4 12H6L2 9zM2 9h20L6 21l6-19 6 19z'],
  ['Maestría', 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v7m0 8v7M1 12h7m8 0h7'],
  ['Constancia', 'M3 17l9-8 9 8M3 10l9-8 9 8M8 21l4-4 4 4'],
];
function seal(path) {
  const node = box('seal');
  node.innerHTML =
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="' +
    path +
    '"/></svg>';
  return node;
}
// Cada medalla usa la clasificación de su edición. La ficha, en cambio, es la del histórico.
// Las cifras se calculan sobre la misma edición que el podio.
// La tarjeta destaca las estadísticas del ganador en esa edición.
function winningSeason(p, hero) {
  const block = box('legacySeason');
  const metrics = [
    ['Partidas', p.games],
    ['V / D', p.w + ' / ' + p.l],
    ['Winrate', pct(p.wr)],
    ['KDA', format(p.kda)],
  ];
  block.append(
    box('legacyStats', ...metrics.map(([label, value]) => box('', el('small', label), el('b', value))))
  );
  const pick = p.picks[0];
  if (pick) {
    const extra = el('details', '', 'legacyFocus');
    extra.append(
      el('summary', 'Rendimiento con ' + pick.name),
      box(
        'legacyNumbers',
        el('b', pick.name),
        el('span', pick.wins + ' V · ' + pick.losses + ' D'),
        el('span', pct(pick.wr)),
        el('span', 'KDA ' + format(pick.kda))
      )
    );
    const peek = extra.lastElementChild.cloneNode(true);
    peek.classList.add('legacyPeek');
    block.append(extra);
    hero.append(peek);
  }
  return block;
}
// Se reserva el espacio de ediciones abiertas sin asignar puestos provisionales.
function hallPodiums(cup, { sets, standings, identity, editionURL }) {
  const tribute = el('section', '', 'legacyHall');
  const title = el('h2', 'Campeones y podios');
  title.id = 'legacyTitle';
  tribute.setAttribute('aria-labelledby', title.id);
  let grid = box('legacyGrid');
  tribute.append(box('legacyHead', cup, box('', el('small', 'Salón de la Fama'), title)), grid);
  const profiles = new Map(standings.map((p) => [p.id, p]));
  // Reservar sitio en el diseño no incorpora la edición a los totales históricos.
  const closed = new Map(official(sets).map((set) => [set.edition.id, set]));
  const ordered = [...editions].sort((a, b) => a.id.localeCompare(b.id, 'es', { numeric: true }));
  for (const edition of ordered) {
    // Cada fila de tres mantiene su propia expansión sin desplazar las demás.
    if (grid.childElementCount === 3) {
      grid = box('legacyGrid');
      tribute.append(grid);
    }
    const set = closed.get(edition.id);
    const card = el('section', '', 'legacyEdition');
    const link = el('a', edition.status === 'closed' ? 'Clasificación ↗' : 'Ver edición ↗');
    link.href = editionURL(edition);
    link.setAttribute('aria-label', 'Ver SoloQ ' + edition.name);
    card.append(box('legacyBar', el('h3', 'SoloQ ' + edition.name), link));
    grid.append(card);
    const players = set && !set.rankError ? roster([set]) : [];
    if (!championsOf(players, true).length) {
      card.classList.add('legacyPending');
      const now = Date.now(),
        start = Date.parse(edition.start),
        end = Date.parse(edition.endExclusive);
      const state = edition.status === 'closed' ? 'Resultados pendientes' : phase(edition, now);
      const dates = new Intl.DateTimeFormat('es-ES', { dateStyle: 'long', timeZone: 'Europe/Madrid' });
      const period = start < end ? dates.formatRange(start, end - 1) : '';
      const emblem = box('legacyEmblem');
      emblem.setAttribute('aria-hidden', 'true');
      emblem.innerHTML =
        '<svg viewBox="0 0 160 160" fill="none" stroke="currentColor"><path d="M80 1 159 80 80 159 1 80Z M80 9 151 80 80 151 9 80Z" opacity=".5"/><circle cx="80" cy="80" r="52" stroke-dasharray="2 5"/><path stroke-width="4" d="M55 51H39Q39 82 66 83M105 51h16Q121 82 94 83M54 43h52q-1 48-26 52-25-4-26-52ZM80 95v17m-14 3h28m-36 7h44"/><path fill="currentColor" d="M80 54l9 13-9 13-9-13Z"/></svg>';
      card.append(
        box(
          'legacyReserved',
          el('small', state),
          emblem,
          el('h4', 'Podio por decidir'),
          el('b', period),
          el(
            'p',
            'El ganador y los demás puestos del podio se mostrarán al confirmar los resultados finales.'
          )
        )
      );
      continue;
    }
    const diff = usesDifferential(edition);
    for (const p of players.filter((p) => Number(p.place) <= 3)) {
      const place = Number(p.place),
        winner = place === 1;
      const result = diff
        ? signed(p.diff) + (edition.rankingFormat === 'points' ? ' LP' : ' puntos')
        : rankLabel(p.rank);
      const person = identity(profiles.get(p.id));
      person.setAttribute('aria-label', 'Ficha histórica de ' + p.name);
      const row = box(winner ? 'legacyGold' : 'legacyRunner');
      row.dataset.place = place;
      if (winner) {
        const crown = box('legacyCrown');
        crown.setAttribute('aria-hidden', 'true');
        crown.innerHTML =
          '<svg viewBox="0 0 42 30" fill="currentColor"><path d="M3 7l10 7L21 2l8 12 10-7-5 16H8Zm6 18h24v3H9Z"/></svg>';
        const pick = p.picks[0];
        if (pick) {
          row.append(art('splash', pick.name, pick.name));
          const label = el('span', pick.name + ' · ' + pick.games + ' PJ', 'legacyPick');
          label.title = 'Campeón más jugado · ' + pick.games + ' partidas';
          row.append(label);
        }
        row.append(
          box(
            'legacyCopy',
            box('legacyKicker', crown, el('span', 'Primer puesto')),
            person,
            el('b', result),
            el('span', [...p.accounts].join(' · '), 'legacyAccount')
          )
        );
      } else {
        const medal = el('span', place + 'º', 'legacyMedal');
        medal.setAttribute('aria-label', place === 2 ? 'Segundo puesto' : 'Tercer puesto');
        row.append(medal, person, el('strong', result));
      }
      card.append(row);
      if (winner) card.append(winningSeason(p, row));
    }
  }
  if (!grid.childElementCount) grid.append(el('p', 'Sin podios confirmados.', 'hint'));
  return tribute;
}
function hallCup() {
  const cup = box('hallCup');
  cup.innerHTML =
    '<svg aria-hidden="true" viewBox="0 0 140 140"><defs><linearGradient id="metal"><stop stop-color="#90622a"/><stop offset=".32" stop-color="#fff0b0"/><stop offset=".63" stop-color="#d89c46"/><stop offset="1" stop-color="#ffdf91"/></linearGradient></defs><g stroke="url(#metal)" fill="none"><path d="M70 1 139 70 70 139 1 70Z M70 9 131 70 70 131 9 70Z" opacity=".45"/><circle cx="70" cy="70" r="52"/><path stroke-width="5" d="M49 42H29Q32 69 57 73M91 42h20Q108 69 83 73"/></g><path fill="url(#metal)" d="M41 30h58l-7 32Q89 76 74 83v10l14 7H52l14-7V83Q51 76 48 62zM49 104h42v6H49z"/><path fill="#342819" d="M70 38l12 18-12 17-12-17z"/><path fill="#6fe5e3" d="M70 45l7 11-7 10-7-10z"/></svg>';
  return cup;
}
// Los filtros cambian las tarjetas visibles sin alterar quién ganó los premios.
export function trophies(context, selected = '') {
  const { globalPage, sets, current, standings, identity, content, aggregate } = context;
  // Cada ámbito recalcula sus premios sin cambiar las fichas del histórico.
  const scopes = globalPage ? sets : [];
  const edition = scopes.find((set) => set.edition.id === selected);
  const participants = edition ? roster([edition]) : standings;
  if (edition && aggregate)
    applyHistory(
      participants,
      aggregate.filter((r) => r.edition === selected)
    );
  const person = (p) => identity(edition ? standings.find((player) => player.id === p.id) : p);
  const prizes = awards(participants);
  const assigned = prizes.filter((a) => a.winners.length).length;
  const counts = participants
    .map((p) => ({ p, n: prizes.filter((a) => a.winners.includes(p)).length }))
    .filter((r) => r.n)
    .sort((a, b) => b.n - a.n);
  // Los reconocimientos compartidos valen uno para cada ganador. No hay desempate.
  const leaders = counts.filter((r) => r.n === counts[0].n);
  const scope = edition
    ? 'SoloQ ' + edition.edition.name
    : globalPage
      ? 'Histórico global'
      : code(current) + (current.status === 'closed' ? ' · Resultados finales' : ' · Provisional');
  // Los botones forman el propio banner. Los enlaces a jugadores quedan fuera de ellos.
  const banner = box('hallBanner prizeBanner');
  banner.setAttribute('role', 'group');
  banner.setAttribute('aria-label', 'Reconocimientos');
  const star = box('hallCup');
  star.innerHTML = '<svg aria-hidden="true" viewBox="0 0 140 140" fill="none" stroke="currentColor" stroke-width="2.5"><g><path d="M70 2 138 70 70 138 2 70Z M70 10 130 70 70 130 10 70Z"/><circle cx="70" cy="70" r="44"/><path d="m70 20 9 40 41 10-41 10-9 40-9-40-41-10 41-10Z" fill="currentColor"/><circle cx="70" cy="70" r="7" fill="#081426"/></g></svg>';
  const explore = context.route === 'curiosidades';
  for (const [key, title, caption, symbol] of [
    ['trofeos', 'Trofeos y logros', assigned + ' de ' + prizes.length + ' trofeos adjudicados', hallCup()],
    ['curiosidades', 'Curiosidades', stories.length + ' estadísticas de grupo', star],
  ]) {
    const button = action('', () => {
      if (context.route !== key) context.go(key);
    }, 'prizeHalf');
    button.setAttribute('aria-pressed', String(context.route === key));
    button.dataset.view = key;
    button.setAttribute('aria-label', title + ' · ' + scope + ' · ' + caption);
    button.append(symbol, box('hallTitle', el('small', scope), el('strong', title), el('span', caption)));
    if (key === 'trofeos' && assigned) {
      const faces = box('hallFaces');
      for (const { p } of leaders) if (p.pool[0]) faces.append(art('splash', p.pool[0], p.pool[0]));
      button.append(faces);
    }
    banner.append(button);
  }
  content.append(banner);
  const filters = box('hallFilters'), gallery = box('awards hallGallery');
  if (globalPage) {
    const scopeSelect = selector('Ámbito de los reconocimientos',
      [['', 'Histórico global'], ...scopes.map(s => [s.edition.id, 'SoloQ ' + s.edition.name])],
      edition ? selected : '', id => {
        context.changeScope(id);
        content.replaceChildren();
        trophies(context, id);
        content.querySelector('.hallFilters select').focus({ preventScroll: true });
      });
    filters.append(scopeSelect);
  }
  if (explore) {
    if (globalPage) content.append(filters);
    return curiosities({ ...context, current: edition?.edition ?? current,
      globalPage: globalPage && !edition, standings: participants, identity: person });
  }
  if (assigned) {
    const names = box('hallNames');
    for (const { p } of leaders) names.append(person(p));
    content.append(box('prizeLeaders', el('small', 'Más trofeos · ' + leaders[0].n), names));
  }
  let group = 'Todos',
    who = '';
  const chooser = selector(
    'Trofeos por jugador',
    [['', 'Todos los jugadores'], ...counts.map(({ p, n }) => [p.id, p.name + ' · ' + n])],
    '',
    (v) => {
      who = v;
      paint();
    }
  );
  const tabs = box('hallTabs');
  for (const name of ['Todos', ...new Set(insignia.map(([key]) => key))]) {
    tabs.append(
      action(
        name,
        () => {
          group = name;
          paint();
        },
        'tab'
      )
    );
  }
  filters.append(tabs);
  if (assigned) filters.append(chooser);
  function paint() {
    for (const b of tabs.children) b.setAttribute('aria-pressed', String(b.textContent === group));
    gallery.replaceChildren();
    prizes.forEach((a, i) => {
      const [category, path] = insignia[i];
      if ((group !== 'Todos' && category !== group) || (who && !a.winners.some((p) => p.id === who)))
        return;
      const card = box('award honor');
      card.dataset.category = category;
      card.style.setProperty('--order', Math.min(8, gallery.childElementCount));
      const unit = a.title === 'Built different' ? ' %' : '';
      card.append(
        box('honorTop', seal(path), box('honorName', el('small', category), el('h3', a.title))),
        box(
          'honorMetric',
          el('b', a.value == null ? 'Por adjudicar' : format(a.value) + unit),
          el('span', a.desc.replace(' (%)', ''))
        )
      );
      if (!a.winners.length)
        card.append(
          el(
            'p',
            a.title === 'De 5 en 5'
              ? 'Pendiente de un pentakill'
              : a.title === 'Racha imparable'
                ? 'Pendiente de una victoria con fecha verificable'
                : 'Mínimo de partidas con datos · ' + a.min,
            'hint'
          )
        );
      if (a.winners.length > 1)
        card.append(el('small', 'Empate · ' + a.winners.length + ' jugadores', 'shared'));
      const recipients = box(a.winners.length > 1 ? 'sharedWinners' : 'recipients');
      for (const p of a.winners) {
        const suffix =
          a.title === 'Racha imparable'
            ? p.records.map((r) => short(r.edition)).join(' / ')
            : a.title === 'One Trick Pony'
              ? p.picks
                  .filter((c) => c.games === a.value)
                  .map((c) => c.name)
                  .join(' / ')
              : '';
        recipients.append(box('winner', person(p), el('span', suffix, 'hint')));
      }
      card.append(recipients);
      if (a.ranking.length) {
        const more = el('details');
        more.append(
          el('summary', 'Clasificación' + (a.min > 1 ? ' · mín. ' + a.min + ' partidas' : ''))
        );
        for (const r of a.ranking) {
          const pos = a.ranking.findIndex((t) => t.value === r.value) + 1;
          more.append(
            box('honorRow', el('span', pos + '.'), person(r.player), el('b', format(r.value) + unit))
          );
        }
        more.ontoggle = () => {
          if (more.open && a.winners.length) sparks(card, 14, 30);
        };
        card.append(more);
      }
      gallery.append(card);
    });
    if (!gallery.children.length) gallery.append(el('p', 'Sin trofeos para esta selección.', 'hint'));
  }
  content.append(filters, gallery);
  paint();
}
// Cada edición mantiene sus propios totales y su criterio de clasificación.
export function historyCompare({ sets, aggregate, editionURL, content }) {
  const max = Math.max(
    1,
    ...sets.map((s) =>
      aggregate ? totals(aggregate.filter((r) => r.edition === s.edition.id)).games || 0 : s.games.length
    )
  );
  const wrap = box('editionCards');
  for (const edition of editions) {
    const set = sets.find((s) => s.edition === edition || s.edition.id === edition.id);
    const link = el('a', code(edition) + ' ↗');
    link.href = editionURL(edition);
    const card = box('editionCard', link, el('small', phase(edition)));
    wrap.append(card);
    const rows = aggregate?.filter((r) => r.edition === edition.id);
    if (!(rows ? rows.length : set?.games.length)) {
      card.append(el('p', 'Sin partidas disponibles'));
      continue;
    }
    if (edition.status === 'closed' && set && !set.rankError) {
      const champions = championsOf(roster([set]), true);
      if (champions.length)
        card.append(
          el(
            'p',
            'Primer puesto · ' +
              champions.map((p) => p.name).join(' / ') +
              (edition.rankingFormat === 'points' ? ' · ' + signed(champions[0].diff) + ' LP' : '')
          )
        );
    }
    const s = rows ? totals(rows) : stats(set.games),
      picks = rows ? historyPicks(rows) : byChampion(set.games);
    const bar = el('i');
    bar.style.width = (s.games / max) * 100 + '%';
    card.append(
      el('h3', s.games + (s.games === 1 ? ' partida' : ' partidas')),
      box('track', bar),
      cards([
        ['Winrate', pct(s.wr)],
        ['Jugadores', new Set((rows ?? set.games).map((g) => g.player)).size],
        ['Victorias', s.wins],
        ['Derrotas', s.losses],
      ]),
      el('small', 'Más jugado')
    );
    for (const c of picks.filter((c) => c.games === picks[0].games))
      card.append(box('winner', champ(c.name), c.games + ' partidas'));
  }
  content.append(wrap);
}
export function hallOfFame(context) {
  context.content.append(hallPodiums(hallCup(), context));
}
