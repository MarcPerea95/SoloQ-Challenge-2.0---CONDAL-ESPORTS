// La vista semanal aísla los estilos del gráfico y de su tabla con Shadow DOM.
import { csv } from './io.js';
import { rankLabel } from './ui.js';
import { format } from './format.js';
import { metrics, weeks, weeklySource, readWeekly, place } from './weekly-data.js?v=3.6.1';

const palettes = [
  ['#ffd184', '#61e5e2', '#ff8e9e', '#90e987', '#78b4ff', '#ff9e59', '#be9bff', '#f98bda', '#eef6ff'],
  ['#8a5700', '#007773', '#c22749', '#367211', '#165bbf', '#ad4604', '#7740c5', '#a42084', '#34435b'],
];
const fmt = (n) => (n == null ? '—' : format(n));
const key = 'condal-weekly';

// El componente se desmonta al abandonar la pestaña.
export function mountWeekly(target, edition, demo = false) {
  const view = document.createElement(key);
  view.edition = edition;
  view.demo = demo;
  target.replaceChildren(view);
}
class Weekly extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }
  connectedCallback() {
    const root = this.shadowRoot,
      $ = (id) => root.getElementById(id);
    const { names, rankingsURL } = weeklySource(this.edition);
    const start = Date.parse(this.edition.start);
    const demo = this.demo;
    const order = [6, 'general', 7, 8, 9, 0, 1, 2, 3, 4, 5];
    root.innerHTML = `
      <link rel="stylesheet" href="${new URL('../weekly.css?v=3.6.1', import.meta.url)}">
      <div class="row"><h2>Progresión <em>semanal</em></h2>
      <label>Estadística <select id="metric">${order.map(id => '<option value="' + id + '">' + (id === 'general' ? 'Posición general' : metrics[id][1]) + '</option>').join('')}</select></label></div>
      <div class="demoBar"><button id="demo" aria-pressed="${demo}">${demo ? 'Salir de la demo' : 'Probar demo'}</button>
        <strong>${demo ? 'DEMO · Datos ficticios de cuatro semanas' : 'Datos de competición'}</strong></div>
      <p id="notice" role="status"></p>
      <div id="view" hidden>
        <div class="layout"><section><div class="row"><h3>Evolución</h3>
        <div class="controls"><button id="all">Mostrar todos</button><button id="value">Valor</button><button id="rank">Posición</button></div></div>
        <div class="tags" id="legend"></div>
        <div id="graph"></div><p id="lead" aria-live="polite"></p>
        <p>Pulsa los nombres de la tabla para añadir o quitar jugadores. Toca una etiqueta del gráfico para destacar su línea.</p></section>
        <section><div class="row"><h3 id="title"></h3><div class="controls" id="weeks"></div></div>
        <table><thead><tr><th>#</th><th>Jugador</th><th id="unit"></th><th>Cambio</th></tr></thead><tbody id="data"></tbody></table>
        <p id="info"></p></section></div>
        <small id="caption"></small>
      </div>`;
    $('demo').onclick = () => mountWeekly(this.parentElement, this.edition, !demo);
    let data,
      week = 0,
      rank = false,
      focus = -1,
      follow = true;
    let active = names.slice(0, 3).map((_, i) => i),
      previous = active.slice(),
      loading = false,
      controller;
    const general = () => $('metric').value === 'general';
    const metric = () => general() ? 6 : Number($('metric').value);
    const display = (i, w) => {
      const n = value(i, w);
      if (n == null) return '—';
      if (metric() === 7) return rankLabel(data.ranks[i][w]);
      if (metric() === 8) return fmt(n) + ' %';
      return metric() === 6 && n > 0 ? '+' + fmt(n) : fmt(n);
    };
    const value = (i, w) => data[metric()][i][w];
    const position = (i, w) =>
      place(
        data[metric()].map((row) => row[w]),
        i
      );
    const point = (i, w) => (rank ? position(i, w) : value(i, w));
    const color = (i) =>
      palettes[this.hasAttribute('light') ? 1 : 0][i] ?? 'hsl(' + i * 137.5 + ' 65% 55%)';
    const hasGames = (w) => [1, 6, 7].some(m => data[m].some(row => row[w] != null));
    // La escala se calcula con todos los jugadores para que no salte al seleccionar una línea.
    function paintChart() {
      if (!data || $('view').hidden) return;
      const W = $('graph').clientWidth;
      if (W < 1) return;
      const H = W < 450 ? 225 : 286,
        x = (w) => 53 + (w * (W - 77)) / 3;
      const values = data[metric()].flat().filter(Number.isFinite);
      if (!values.length) {
        $('graph').textContent = 'Sin datos para esta estadística.';
        return;
      }
      const step = metrics[metric()][3];
      const min = rank ? 1 : Math.max(metric() === 6 ? -Infinity : 0, Math.floor(Math.min(...values) / step - 0.5) * step);
      const max = rank
        ? Math.max(2, names.length)
        : min + 4 * step * Math.ceil((Math.max(...values) - min + step / 2) / (4 * step));
      const y = (v) => 16 + (H - 48) * (rank ? (v - 1) / (max - 1) : (max - v) / (max - min));
      let svg = `<svg role="img" aria-label="Evolución semanal por ${rank ? 'posición' : 'valor'}" viewBox="0 0 ${W} ${H}">
        <rect x="${x(week) - 17}" width="34" height="${H - 15}" rx="4" fill="var(--gold)" opacity=".12"/>`;
      for (let a = 0; a < 5; a++) {
        const tick = min + ((max - min) * a) / 4;
        const v = rank ? Math.round(tick) : tick;
        svg += `<path d="M48 ${y(v)} H${W - 8}" stroke="var(--line)" stroke-dasharray="3 4"/>
          <text x="43" text-anchor="end" y="${y(v) + 4}" font-size="12">${fmt(v)}${rank ? 'º' : ''}</text>`;
      }
      for (const w of weeks)
        svg += `<text class="${w === week ? 'selected' : ''}" x="${x(w)}" y="${H - 5}" text-anchor="middle" font-size="12">S${w + 1}</text>`;
      // Un hueco interrumpe el trazo. Un cero real sí se representa.
      for (const i of active) {
        let path = '',
          dots = '',
          connect = false;
        for (const w of weeks) {
          const n = point(i, w);
          if (n == null) {
            connect = false;
            continue;
          }
          path += (connect ? 'L' : 'M') + x(w) + ' ' + y(n);
          connect = true;
          dots += `<circle cx="${x(w)}" cy="${y(n)}" r="${week === w ? 6 : 4}" stroke-width="2.5"><title>${names[i]} · S${w + 1} · ${rank ? fmt(n) + 'º' : display(i, w)}</title></circle>`;
        }
        if (dots)
          svg += `<g data-player="${i}" stroke="${color(i)}"><path d="${path}" fill="none" stroke-width="3" stroke-linejoin="round"/>${dots}</g>`;
      }
      $('graph').innerHTML = svg + '</svg>';
      emphasize();
    }
    // Se destaca la serie seleccionada sin redibujar el gráfico.
    function emphasize() {
      for (const b of root.querySelectorAll('#legend button'))
        b.setAttribute('aria-pressed', +b.dataset.player === focus);
      for (const g of root.querySelectorAll('#graph g')) {
        const match = +g.dataset.player === focus;
        g.style.opacity = focus < 0 || match ? 1 : 0.18;
        if (match) g.parentNode.append(g);
      }
    }
    // El gráfico y la clasificación semanal se actualizan desde la misma selección.
    function render() {
      if (!data) return;
      const latest = weeks.findLast(hasGames);
      $('view').hidden = latest == null;
      if (latest == null) {
        $('notice').textContent = 'Aún no hay partidas semanales publicadas.';
        return;
      }
      if (follow || !hasGames(week)) week = latest;
      const ids = names.map((_, i) => i).sort((a, b) => (value(b, week) ?? -Infinity) - (value(a, week) ?? -Infinity));
      const unit = metrics[metric()][2];
      $('unit').textContent = unit;
      $('title').textContent = 'Semana ' + (week + 1);
      $('value').hidden = $('rank').hidden = general();
      $('value').setAttribute('aria-pressed', !rank);
      $('rank').setAttribute('aria-pressed', rank);
      $('all').textContent = active.length === names.length ? 'Restaurar selección' : 'Mostrar todos';
      $('weeks').innerHTML = weeks
        .map(
          (w) =>
            `<button data-week="${w}" aria-label="Semana ${w + 1}" aria-pressed="${week === w}" ${hasGames(w) ? '' : 'disabled'}>S${w + 1}</button>`
        )
        .join('');
      // Solo se insertan nombres del registro local y números validados.
      $('legend').innerHTML = active
        .map((i) => {
          const n = point(i, week);
          return `<button data-player="${i}" style="--c:${color(i)}">${names[i]} · ${rank ? fmt(n) + (n == null ? '' : 'º') : display(i, week)}</button>`;
        })
        .join('');
      $('data').innerHTML = ids
        .map((i) => {
          const pos = position(i, week),
            before = week ? position(i, week - 1) : null;
          const diff = before == null || pos == null ? null : before - pos;
          const change =
            diff == null ? '—' : diff === 0 ? '=' : (diff > 0 ? '▲ ' : '▼ ') + Math.abs(diff);
          return `<tr><td>${fmt(pos)}</td><td><button data-player="${i}" aria-pressed="${active.includes(i)}" style="${active.includes(i) ? '--c:' + color(i) : ''}">${names[i]}</button></td>
          <td>${display(i, week)}</td><td class="${diff > 0 ? 'up' : diff < 0 ? 'down' : ''}">${change}</td></tr>`;
        })
        .join('');
      $('info').textContent = week
        ? 'Cambio de puesto respecto a la semana ' + week + '. Los empates comparten posición.'
        : 'La primera semana establece el punto de partida.';
      const top = ids.filter((i) => position(i, week) === 1);
      $('lead').textContent = top.length
        ? 'Semana ' +
          (week + 1) +
          ' · ' +
          top.map((i) => names[i]).join(' y ') +
          ' en cabeza con ' +
          display(top[0], week) +
          ([7, 8].includes(metric()) ? '' : ' ' + unit) +
          '.'
        : 'Sin datos para esta semana.';
      $('caption').textContent = ({
        6: 'Posición general por puntuación de cierre semanal. Los empates comparten puesto.',
        7: 'El eje muestra LP equivalentes desde Hierro IV. La tabla indica el rango y los LP del cierre.',
        8: 'Victorias de la semana divididas entre las partidas de esa semana.',
        9: 'KDA semanal = (asesinatos + asistencias) / muertes. Con cero muertes se divide entre uno.',
      })[metric()] ?? 'Los puestos corresponden a la estadística elegida.';
      if (!data[metric()].flat().some(Number.isFinite)) {
        const missing = {6: 'Score o Rank con rango inicial', 7: 'Rank', 8: 'Wins', 9: 'Kills, Deaths y Assists'};
        $('caption').textContent = 'Sin valores publicados. Revisa en Rankings el bloque ' + (missing[metric()] ?? metrics[metric()][0]) + '.';
      }
      paintChart();
    }
    $('all').onclick = () => {
      if (active.length === names.length) active = previous.slice();
      else {
        previous = active.slice();
        active = names.map((_, i) => i);
      }
      focus = -1;
      render();
    };
    $('metric').onchange = () => {
      rank = general();
      follow = true;
      render();
    };
    $('value').onclick = () => {
      rank = false;
      render();
    };
    $('rank').onclick = () => {
      rank = true;
      render();
    };
    $('legend').onclick = (e) => {
      const id = e.target.dataset.player;
      if (id != null) {
        focus = focus === +id ? -1 : +id;
        emphasize();
      }
    };
    $('data').onclick = (e) => {
      const id = e.target.dataset.player;
      if (id == null) return;
      if (active.includes(+id)) {
        if (active.length === 1) return;
        active = active.filter((i) => i !== +id);
      } else {
        if (active.length === names.length - 1) previous = active.slice();
        active.push(+id);
      }
      focus = -1;
      render();
      $('data')
        .querySelector('[data-player="' + id + '"]')
        .focus({ preventScroll: true });
    };
    $('weeks').onclick = (e) => {
      if (e.target.dataset.week == null) return;
      week = +e.target.dataset.week;
      follow = false;
      render();
      $('weeks').children[week].focus({ preventScroll: true });
    };
    const theme = () => {
      this.toggleAttribute('light', document.body.classList.contains('light'));
      render();
    };
    const observer = new MutationObserver(theme);
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    theme();
    // El alto cambia al pintar el SVG. Solo el ancho requiere otra escala.
    let width = 0,
      frame;
    const resize = new ResizeObserver(([entry]) => {
      if (width === entry.contentRect.width) return;
      width = entry.contentRect.width;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(paintChart);
    });
    resize.observe($('graph'));
    let timer;
    const refresh = async () => {
      if (document.hidden || loading || !this.isConnected || (data && this.edition.status === 'closed'))
        return;
      clearTimeout(timer);

      if (demo) {
        if (data) return;
        try {
          const { sampleWeeks } = await import('./weekly-demo.js?v=3.6.1');
          if (!this.isConnected) return;
          data = sampleWeeks(names);
          render();
        } catch {
          $('notice').textContent = 'No se pudo cargar la demo. Comprueba js/weekly-demo.js.';
        }
        return;
      }
      if (Date.now() < start) {
        $('notice').textContent =
          'Pendiente de inicio · Las estadísticas semanales estarán disponibles a partir del ' +
          new Intl.DateTimeFormat('es-ES', { dateStyle: 'long', timeZone: 'Europe/Madrid' }).format(
            start
          ) +
          '.';
        timer = setTimeout(refresh, Math.min(start - Date.now(), 60000));
        return;
      }
      loading = true;
      controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      if (!data) $('notice').textContent = 'Consultando Rankings…';
      try {
        const next = await csv(rankingsURL, (text) => readWeekly(text, names, this.edition), controller.signal);
        if (!this.isConnected) return;
        // Al comenzar quizá solo haya jugado una persona. Dar prioridad a
        // quienes ya tienen datos, sin cambiar la selección en cada recarga.
        if (!data?.[1].some((row) => row.some(Boolean))) {
          const played = names.map((_, i) => i).filter((i) => next[1][i].some(Boolean));
          if (played.length) active = played.slice(0, 3);
        }
        // Si todavía no hay puntuaciones, abrir una métrica con datos.
        if (!data && !next[6].flat().some(Number.isFinite) && metric() === 6 && !general())
          $('metric').value = next[0].flat().some(Number.isFinite) ? '0' : '1';
        data = next;
        $('notice').textContent = '';
        render();
      } catch {
        $('notice').textContent =
          'No se pudo actualizar Rankings. ' +
          (data ? 'Se conserva la última lectura. ' : '') +
          'Se reintentará en un minuto.';
      } finally {
        clearTimeout(timeout);
        loading = false;
        if (this.isConnected && (!data || this.edition.status !== 'closed'))
          timer = setTimeout(refresh, 60000);
      }
    };
    document.addEventListener('visibilitychange', refresh);
    this.cleanup = () => {
      clearTimeout(timer);
      controller?.abort();
      resize.disconnect();
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener('visibilitychange', refresh);
    };
    refresh();
  }
  disconnectedCallback() {
    this.cleanup?.();
  }
}
customElements.define(key, Weekly);
