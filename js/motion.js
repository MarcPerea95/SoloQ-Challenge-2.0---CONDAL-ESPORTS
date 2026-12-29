// Efectos intensos y gestión del movimiento reducido del sistema.
import { $, el, box } from './ui.js';
import { format } from './format.js';
// El sistema puede desactivar los efectos incluso con la página ya abierta.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const compact = matchMedia('(max-width:760px), (pointer:coarse)');
const mouse = matchMedia('(min-width:900px) and (hover:hover) and (pointer:fine)');
export const motionEnabled = () => !reduced.matches;
const running = new Set();
let tokens;
// JavaScript comparte las duraciones del CSS para escritorio y pantallas táctiles.
function readTokens() {
  const css = getComputedStyle(document.documentElement);
  const ms = (name) => parseFloat(css.getPropertyValue('--' + name));
  tokens = {
    enter: ms('enter'),
    shift: ms('shift'),
    tap: ms('tap'),
    sweep: ms('sweep'),
    out: css.getPropertyValue('--ease-out').trim(),
    in: css.getPropertyValue('--ease-in').trim(),
  };
}
compact.addEventListener('change', readTokens);
// Se registran los efectos activos para poder cancelarlos al ocultar la página.
export function play(node, frames, time = 'shift', delay = 0) {
  if (!node?.animate || reduced.matches || document.hidden) return null;
  const effect = node.animate(frames, {
    duration: tokens[time],
    delay,
    easing: time === 'tap' ? tokens.in : tokens.out,
    fill: 'backwards',
  });
  running.add(effect);
  effect.finished.then(
    () => running.delete(effect),
    () => running.delete(effect)
  );
  return effect;
}

// Un segundo toque invierte el cierre pendiente en vez de dejar un panel bloqueado.
const closing = new WeakMap();
export function unfold(node) {
  const old = closing.get(node);
  closing.delete(node);
  old?.cancel();
  play(node, [
    { opacity: 0, transform: 'translateY(-7px) scaleY(.95)' },
    { opacity: 1, transform: 'none' },
  ]);
}
export function fold(node, commit) {
  if (closing.has(node)) {
    unfold(node);
    return;
  }
  const effect = play(
    node,
    [
      { opacity: 1, transform: 'none' },
      { opacity: 0, transform: 'translateY(-6px) scaleY(.97)' },
    ],
    'tap'
  );
  if (!effect) {
    commit();
    return;
  }
  closing.set(node, effect);
  const end = () => {
    if (closing.get(node) !== effect) return;
    closing.delete(node);
    commit();
  };
  effect.finished.then(end, end);
}
// Los detalles conservan su comportamiento nativo de teclado.
function disclosures() {
  document.addEventListener('click', (e) => {
    const heading = e.target.closest('details > summary');
    if (!heading || e.defaultPrevented || e.target.closest('a,button,input,select')) return;
    const panel = heading.parentNode;
    if (!panel.matches('.scoreRule,.scoreBreakdown,.honor details')) return;
    e.preventDefault();
    let body = panel.querySelector(':scope > .disclosureBody');
    if (!body) {
      body = document.createElement('div');
      body.className = 'disclosureBody';
      body.append(...[...panel.children].filter((n) => n !== heading));
      panel.append(body);
    }
    if (panel.open)
      fold(body, () => {
        panel.open = false;
      });
    else {
      panel.open = true;
      unfold(body);
    }
  });
}

// El texto nunca está oculto a la espera de un observador. Solo se anima la primera entrada.
// El observador limita las entradas a elementos que alcanzan la zona visible.
function entrances(count) {
  if (!('IntersectionObserver' in window)) return;
  const selector =
    '.honor,.editionCard,.track i,.pct i,#content .metric,.hero .eloDiff,.statGroup,.playerLine,#board tbody tr[data-player]';
  const seen = new WeakSet();
  const io = new IntersectionObserver(
    (entries) => {
      const counters = [];
      let cards = 0,
        bars = 0;
      for (const entry of entries) {
        const n = entry.target;
        if (!entry.isIntersecting || !n.isConnected) continue;
        io.unobserve(n);
        seen.add(n);
        if (!motionEnabled() || document.hidden) continue;
        if (n.matches('.track i,.pct i')) {
          if (bars++ < (compact.matches ? 4 : 12))
            play(n, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 'sweep');
          continue;
        }
        if (n.matches('.eloDiff')) {
          counters.push(n);
          continue;
        }
        if (cards++ >= (compact.matches ? 3 : 8)) continue;
        const row = n.matches('tr');
        // En la tabla móvil la segunda columna es sticky. No transformamos su fila.
        const first =
          row && compact.matches ? { opacity: 0.55 } : { opacity: 0.42, transform: 'translateY(12px)' };
        play(
          n,
          [first, { opacity: 1, transform: 'none' }],
          'enter',
          (cards - 1) * (compact.matches ? 24 : 38)
        );
        if (n.matches('.honor,.metric')) {
          const value = n.querySelector('.honorMetric b,.metric b');
          if (value) counters.push(value);
        }
      }
      if (counters.length) count(counters.slice(0, compact.matches ? 3 : 8));
    },
    { threshold: 0.08 }
  );
  function visit(root, add) {
    if (root.nodeType !== 1 || root.matches('.pin,.sparkField,.counting,.fixedValue,.rollingValue'))
      return;
    const handle = (n) => {
      if (!add) io.unobserve(n);
      else if (!seen.has(n)) io.observe(n);
    };
    if (root.matches(selector)) handle(root);
    root.querySelectorAll(selector).forEach(handle);
  }
  // Las pestañas reemplazan nodos completos. Liberamos los observados que desaparecen.
  const changes = new MutationObserver((records) => {
    for (const r of records) {
      if (r.target.closest('.rift,.sparkField,.counting')) continue;
      r.removedNodes.forEach((n) => visit(n, false));
      r.addedNodes.forEach((n) => visit(n, true));
    }
  });
  for (const root of document.querySelectorAll('#board,#content,#podium,dialog article')) {
    visit(root, true);
    changes.observe(root, { childList: true, subtree: true });
  }
}

// El puntero actualiza la perspectiva una vez por fotograma y solo con ratón.
function parallax() {
  let frame = 0,
    active = null;
  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    active?.style.removeProperty('--pan-x');
    active?.style.removeProperty('--pan-y');
    active = null;
  }
  mouse.addEventListener('change', reset);
  reduced.addEventListener('change', reset);
  window.addEventListener('blur', reset);
  document.addEventListener(
    'pointerout',
    (e) => {
      if (active && !active.contains(e.relatedTarget)) reset();
    },
    { passive: true }
  );
  document.addEventListener(
    'pointermove',
    (e) => {
      if (!mouse.matches || e.pointerType !== 'mouse' || !motionEnabled() || e.buttons) return;
      const target = e.target.closest('.hero,.hallBanner');
      if (!target) return;
      if (active !== target) {
        reset();
        active = target;
      }
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!motionEnabled() || !target.isConnected) return;
        const r = target.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const offset = (v, max) => Math.max(-max, Math.min(max, (v - 0.5) * 2 * max)) + 'px';
        target.style.setProperty('--pan-x', offset((e.clientX - r.left) / r.width, 9));
        target.style.setProperty('--pan-y', offset((e.clientY - r.top) / r.height, 5));
      });
    },
    { passive: true }
  );
}
// La capa ambiental se monta una sola vez, fuera de las vistas que cambian de pestaña.
function addAtmosphere() {
  const atmosphere = box('atmosphere');
  atmosphere.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 12; i++) {
    const mote = el('i');
    mote.style.left = ((i * 37 + 3) % 100) + '%';
    mote.style.top = ((i * 23 + 9) % 93) + '%';
    mote.style.animationDelay = i * 85 + 'ms';
    atmosphere.append(mote);
  }
  document.body.prepend(atmosphere);
}
export function installMotion() {
  addAtmosphere();
  readTokens();
  disclosures();
  entrances(countUp);
  parallax();
  const stop = () => {
    for (const effect of running) effect.cancel();
  };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });
  // Un único estilo de movimiento, supeditado a la preferencia del dispositivo.
  function sync() {
    document.body.classList.toggle('vivid', motionEnabled());
    if (!motionEnabled()) {
      stop();
      document.querySelectorAll('.sparkField').forEach((n) => n.remove());
      document.querySelectorAll('.revealStage').forEach((n) => n.classList.remove('revealStage'));
    }
  }
  reduced.addEventListener('change', sync);
  sync();
}
// Una ráfaga finita de pequeñas chispas. No hay un bucle activo en segundo plano.
export function sparks(host, originX, originY) {
  if (!host || !motionEnabled() || document.hidden) return;
  const width = host.clientWidth;
  if (!width) return;
  host.querySelector('.sparkField')?.remove();
  const field = box('sparkField');
  field.setAttribute('aria-hidden', 'true');
  field.style.setProperty('--origin-x', originX + '%');
  field.style.setProperty('--origin-y', originY + '%');
  const count = compact.matches ? 6 : 16;
  for (let i = 0; i < count; i++) {
    const spark = el('i');
    const angle = (Math.PI * 2 * i) / count;
    const radius = (0.25 + Math.random() * 0.75) * Math.min(245, width * 0.44);
    spark.style.setProperty('--dx', Math.cos(angle) * radius + 'px');
    spark.style.setProperty('--dy', Math.sin(angle) * radius * 0.66 + 'px');
    spark.style.animationDelay = Math.round(Math.random() * 190) + 'ms';
    field.append(spark);
  }
  host.append(field);
  setTimeout(() => field.remove(), 1300);
}
export function present(content) {
  if (!motionEnabled()) return;
  const panel = $('#podium');
  const targets = [panel, $('#board'), content].filter((n) => n && !n.hidden);
  for (const node of targets) node.classList.add('revealStage');
  if (panel && !panel.hidden) {
    const first = panel.querySelector('.hero');
    sparks(first, 27, first?.querySelector('.laurel') ? 40 : 63);
  }
  const hall = content.querySelector('.hallBanner');
  if (hall) sparks(hall, innerWidth < 700 ? 16 : 10, 45);
  // Quitamos la clase para no repetir efectos al filtrar o actualizar datos.
  for (const node of targets) {
    clearTimeout(node.revealTimer);
    node.revealTimer = setTimeout(() => node.classList.remove('revealStage'), 1400);
  }
}

// Conservamos el texto final para lectores de pantalla y para cambios de modo a mitad de animación.
// Los contadores comparten un reloj y conservan la cifra final.
function countUp(nodes) {
  const items = [];
  for (const node of nodes) {
    node.finishCount?.();
    const text = node.textContent;
    if (!/^[+−-]?[0-9.]+$/.test(text)) continue;
    const value = Number(text.replaceAll('.', '').replace('−', '-'));
    if (!Number.isSafeInteger(value) || !value) continue;
    const layer = el('span', text, 'rollingValue');
    layer.setAttribute('aria-hidden', 'true');
    node.replaceChildren(el('span', text, 'fixedValue'), layer);
    node.classList.add('counting');
    const finish = () => {
      node.textContent = text;
      node.classList.remove('counting');
      delete node.finishCount;
    };
    node.finishCount = finish;
    items.push({ node, value, layer, finish, plus: text.startsWith('+') });
  }
  const start = performance.now(),
    duration = compact.matches ? 380 : 650;
  let previous = -Infinity;
  function frame(now) {
    const t =
      motionEnabled() && !document.hidden ? Math.min(1, Math.max(0, (now - start) / duration)) : 1;
    // Un contador de texto no necesita una escritura por refresco de pantalla.
    if (t < 1 && now - previous < 40) {
      requestAnimationFrame(frame);
      return;
    }
    previous = now;
    let active = false;
    for (const { node, value, layer, finish, plus } of items) {
      if (node.finishCount !== finish || !node.isConnected) continue;
      if (t === 1) {
        finish();
        continue;
      }
      active = true;
      layer.textContent = (plus ? '+' : '') + format(Math.round(value * (1 - (1 - t) ** 3)));
    }
    if (active) requestAnimationFrame(frame);
  }
  if (items.length) requestAnimationFrame(frame);
}
